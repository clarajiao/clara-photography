module.exports = async function chooseLanguage(page, lang) {
    const toggle = page.locator('.language-toggle');
    // Keyboard focus reveals the sticky header even after scrolling down.
    await toggle.focus();
    await toggle.click();
    await page.locator('.language-menu button[lang="' + lang + '"]').click();
};
