// npm run photos. Files in Photo Inbox stay outside the published site.
const fs = require('node:fs/promises');
const path = require('node:path');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const sharp = require('sharp');

const project = path.resolve(__dirname, '..');
const images = path.join(project, 'images');
const originals = process.argv.includes('--originals');
const input = originals ? images : path.join(project, 'Photo Inbox');
const output = path.join(images, originals ? 'web' : 'imports');

async function convert(file, target) {
    let source = file;
    if (/\.heic$/i.test(file)) {
        // macOS decodes HEIC. Keep the intermediate TIFF outside the website.
        const temp = await fs.mkdtemp(path.join(require('node:os').tmpdir(), 'clara-'));
        const tiff = path.join(temp, 'photo.tif');
        try {
            await promisify(execFile)('sips', ['-s', 'format', 'tiff', file, '--out', tiff]);
            source = await fs.readFile(tiff);
            // Some versions of the system decoder produce an empty raster on failure.
            const { channels } = await sharp(source).stats();
            if (channels.every(c => c.max === 0) || (channels.length === 4 && channels[3].max === 0)) {
                throw new Error('HEIC 解码结果为空，请在「照片」中导出 JPEG 后重试。');
            }
        } finally {
            await fs.rm(temp, { recursive: true, force: true });
        }
    }
    const limit = originals ? 1280 : 1920;
    // Rotate before discarding EXIF, including location. Do not overwrite an existing export.
    const data = await sharp(source).rotate()
        .resize(limit, limit, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 86 }).toBuffer();
    await fs.writeFile(target, data, { flag: 'wx' });
}

async function main() {
    await fs.mkdir(input, { recursive: true });
    await fs.mkdir(output, { recursive: true });
    let count = 0;
    for (const entry of await fs.readdir(input, { withFileTypes: true })) {
        const name = entry.name;
        if (!entry.isFile() || !/\.(jpe?g|png|heic|webp)$/i.test(name)) continue;
        if (originals && !/^(about|pitts|cover)_/.test(name)) continue;
        const dest = path.join(output, path.parse(name).name + '.webp');
        try {
            if (await fs.stat(dest).catch(err => {
                if (err.code !== 'ENOENT') throw err;
            })) {
                console.log('已有同名文件，已跳过 / Skipped', name);
                continue;
            }
            await convert(path.join(input, name), dest);
            console.log(path.relative(project, dest));
            count++;
        } catch (err) {
            if (err.code === 'EEXIST') console.log('已有同名文件，已跳过 / Skipped', name);
            else { console.error(name, err.message); process.exitCode = 1; }
        }
    }
    console.log('生成网页副本 / Created', count);
}
main().catch(err => { console.error(err); process.exitCode = 1; });
