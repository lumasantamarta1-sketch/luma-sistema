// Ejemplo de playwright-recording: graba una conversación real en el navegador.
const {chromium} = require('playwright');
const path = require('path');
const fs = require('fs');
(async () => {
  const dir = path.join(__dirname, 'grabaciones');
  fs.rmSync(dir, {recursive: true, force: true});
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: {width: 1080, height: 1920},
    recordVideo: {dir, size: {width: 1080, height: 1920}},
  });
  const page = await context.newPage();
  await page.goto('file://' + path.join(__dirname, 'demo-lumi.html'));
  await page.addStyleTag({content: 'html{zoom:2} body{height:50vh}'});
  await page.waitForTimeout(1200);
  const escribir = async (txt) => {
    await page.click('#t');
    await page.keyboard.type(txt, {delay: 55});
    await page.waitForTimeout(250);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(2200);
  };
  await escribir('Hola, ¿cuánto vale el alisado?');
  await escribir('Sí, para mañana');
  await escribir('La de las 10');
  await page.waitForTimeout(1200);
  const video = page.video();
  await context.close();
  await browser.close();
  console.log(await video.path());
})();
