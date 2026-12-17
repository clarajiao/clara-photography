// node tools/local-atlas.cjs <GIS source directory> — see 更新指南.md.
const fs = require('node:fs');
const path = require('node:path');
const {execFile} = require('node:child_process');
const run = require('node:util').promisify(execFile);
const sharp = require('sharp');
const cache = process.argv[2];
if (!cache) throw new Error('Pass a local directory for the GIS source files.');
fs.mkdirSync(cache, {recursive:true});
const tileX = (lon, z) => (lon + 180) / 360 * 2 ** z;
const tileY = (lat, z) => (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * 2 ** z;
const regions = [
    {id:'bay', lon:-122.047, lat:37.398, width:1.1, height:.78, z:11},
    {id:'nc', lon:-79.216, lat:35.948, width:3.2, height:2.08, z:10}
];

async function fetchFile(name, url) {
    const target = path.join(cache, name);
    if (!fs.existsSync(target)) {
        await run('curl', ['-fsSL', '--retry', '2', '--max-time', '90', url, '-o', target+'.part']);
        fs.renameSync(target+'.part', target);
    }
    return target;
}

// Cache each NHD result page, including stream segments connecting lakes.
async function hydrography({id, lon, lat}, layer) {
    const bay = id === 'bay';
    const w = bay ? .7 : 1.825, h = bay ? .47 : 1.15;
    const params = new URLSearchParams({
        f:'geojson', geometry:[lon-w,lat-h,lon+w,lat+h].map(v => v.toFixed(3)).join(','),
        geometryType:'esriGeometryEnvelope', inSR:4326, outSR:4326,
        spatialRel:'esriSpatialRelIntersects', geometryPrecision:5,
        maxAllowableOffset:bay ? .00025 : .0006,
        outFields:layer===4 ? 'GNIS_NAME,StreamOrde' : 'GNIS_NAME',
        where:layer===4 ? 'StreamOrde >= ' + (bay ? 3 : 4) : 'AREASQKM > ' + (bay ? .11 : .45)
    });
    const url = 'https://hydro.nationalmap.gov/arcgis/rest/services/nhd/MapServer/' + layer + '/query?';
    const features = [];
    for (let page=0; ; page++) {
        if (page) params.set('resultOffset', features.length);
        const name = id + layer + (page ? String.fromCharCode(97+page) : '') + '.json';
        const result = JSON.parse(fs.readFileSync(await fetchFile(name, url+params)));
        if (!result.features) throw new Error('Invalid hydrographic data in ' + name);
        features.push(...result.features);
        if (!result.properties?.exceededTransferLimit || !result.features.length) return features;
    }
}

async function terrain({lon, lat, width, height, z}) {
    const x0 = Math.floor(tileX(lon - width/2, z)), y0 = Math.floor(tileY(lat + height/2, z));
    const x1 = Math.floor(tileX(lon + width/2, z)), y1 = Math.floor(tileY(lat - height/2, z));
    const cols = 256 * (x1 - x0 + 1), rows = 256 * (y1 - y0 + 1);
    const elevation = new Float32Array(cols * rows);
    const tiles = [];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) tiles.push([x,y]);
    async function readTile() {
        while (tiles.length) {
            const [x,y] = tiles.pop();
            const url = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/' + [z,x,y].join('/') + '.png';
            const file = await fetchFile([z,x,y].join('-') + '.png', url);
            const pixels = await sharp(file).removeAlpha().raw().toBuffer();
            for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) {
                const k = (j*256+i)*3;
                elevation[((y-y0)*256+j)*cols + (x-x0)*256+i] = pixels[k]*256 + pixels[k+1] + pixels[k+2]/256 - 32768;
            }
        }
    }
    await Promise.all(Array.from({length:5}, readTile));
    return {x0, y0, cols, rows, elevation};
}

// The census shapefile has one polygon record per county, in longitude/latitude.
// Read only intersecting rings. Drawing the complete set preserves holes and bays.
function countyRings(data, west, south, east, north) {
    const rings = [];
    for (let pos=100; pos<data.length; ) {
        const rec = pos+8;
        pos = rec+data.readInt32BE(pos+4)*2;
        const u32 = offset => data.readUInt32LE(rec+offset);
        const num = offset => data.readDoubleLE(rec+offset);
        if (u32(0)!==5 || num(4)>east || num(12)>north || num(20)<west || num(28)<south) continue;
        const parts = u32(36), count = u32(40);
        for (let p=0; p<parts; p++) {
            const end = p+1<parts ? u32(48+4*p) : count;
            const ring = [];
            for (let i=u32(44+4*p); i<end; i++) {
                const offset = 44+4*parts+i*16;
                ring.push([num(offset),num(offset+8)]);
            }
            rings.push(ring);
        }
    }
    return rings;
}

async function render(area) {
    const {id, lon, lat, width, height, z} = area;
    const west = lon-width/2, north = lat+height/2;
    const W = id === 'bay' ? 2070 : 2560;
    const H = Math.round(W*height/(width*Math.cos(lat*Math.PI/180)));
    const {x0,y0,cols,rows,elevation} = await terrain(area);
    const countyData = fs.readFileSync(path.join(cache,'cb_2024_us_county_500k.shp'));
    const rings = countyRings(countyData, west, north-height, west+width, north);
    const d = points => 'M'+points.map(([x,y]) =>
        ((x-west)/width*W).toFixed(1)+','+((north-y)/height*H).toFixed(1)).join('L');
    const counties = rings.map(r => d(r)+'Z').join('');
    const raster = content => sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'">'+content+'</svg>'));
    const mask = await raster('<path fill="white" fill-rule="evenodd" d="'+counties+'"/>')
        .ensureAlpha().extractChannel('alpha').raw().toBuffer();
    const output = name => path.join(__dirname, '../images/atlas-'+id+'-'+name+'.webp');
    const pixels = Buffer.alloc(W*H*3);
    const ocean = [101,30,27], paper = [249,223,181];
    const at = (x,y) => Math.max(0,elevation[Math.min(rows-1,Math.max(0,y))*cols+Math.min(cols-1,Math.max(0,x))]);
    for (let j=0; j<H; j++) {
        const y = Math.floor((tileY(north-(j+.5)/H*height,z)-y0)*256);
        for (let i=0; i<W; i++) {
            const x = Math.floor((tileX(west+(i+.5)/W*width,z)-x0)*256);
            const k = j*W+i;
            const slope = (at(x-1,y)-at(x+1,y))*.7+at(x,y-1)-at(x,y+1);
            const shade = Math.tanh(slope/(id==='nc' ? 24:60))*35;
            const a = mask[k]/255;
            for (let c=0; c<3; c++) {
                const value = paper[c] + shade*(1+c*.24) - Math.min(24,at(x,y)*.024);
                pixels[3*k+c] = Math.round(a*Math.min(255,value) + (1-a)*ocean[c]);
            }
        }
    }
    await sharp(pixels,{raw:{width:W,height:H,channels:3}}).blur(.65)
        .webp({quality:84}).toFile(output('land'));
    await raster('<path fill="none" stroke="#924c35" stroke-width="1.6" d="'+counties+'"/>')
        .webp({lossless:true}).toFile(output('borders'));
    let water = '';
    for (const source of [4,10]) {
        for (const {geometry,properties} of await hydrography(area,source)) {
            if (!geometry) continue;
            const {type,coordinates} = geometry;
            const lake = source===10;
            const paths = lake ? (type==='Polygon' ? coordinates : coordinates.flat())
                : (type==='LineString' ? [coordinates] : coordinates);
            const order = properties.StreamOrde;
            const weight = .85+Math.max(0,order-(id==='nc'?4:3))*.66;
            const style = lake ? 'fill="#648e98" fill-rule="evenodd"' :
                'fill="none" stroke="#477c8c" stroke-width="'+weight+'" stroke-linecap="round"';
            water += '<path '+style+' d="'+paths.map(d).join('')+'"/>';
        }
    }
    await raster(water).webp({lossless:true}).toFile(output('water'));
    return {lon,lat,width,height,W,H};
}
(async () => {
    const shp = 'cb_2024_us_county_500k.shp';
    if (!fs.existsSync(path.join(cache,shp))) {
        const zip = await fetchFile('county.zip', 'https://www2.census.gov/geo/tiger/GENZ2024/shp/cb_2024_us_county_500k.zip');
        await run('unzip', ['-n',zip,shp,'-d',cache]);
    }
    const data = {};
    for (const area of regions) data[area.id] = await render(area);
    fs.writeFileSync(path.join(__dirname,'../data/local-atlas.js'),
        '// Generated by tools/local-atlas.cjs. See 更新指南.md for data sources.\nconst localAtlas = '+JSON.stringify(data,null,4)+';\n');
})().catch(error => { console.error(error); process.exitCode=1; });
