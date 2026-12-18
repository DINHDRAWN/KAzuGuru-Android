/**
 * Renders the Android launcher icons and splash screens from the main project's
 * design/icons/icon.svg, at the sizes of the files Capacitor created: `npm run icons`.
 * Uses the main project's Playwright browser, so it needs `npm install` there.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const main = resolve(process.env.KAZUGURU_DIR ?? '../kazuguru-v8/kazuguru');
const require = createRequire(join(main, 'package.json'));
// A CommonJS package: imported from a path, its exports sit under default.
const playwright = (await import(pathToFileURL(require.resolve('@playwright/test')).href)) as {
  chromium?: typeof import('@playwright/test').chromium;
  default?: { chromium: typeof import('@playwright/test').chromium };
};
const chromium = playwright.chromium ?? playwright.default!.chromium;

const RES = 'android/app/src/main/res';
const svg = readFileSync(join(main, 'design/icons/icon.svg'), 'utf8');
const background = /<rect[^>]*fill="(#[0-9a-fA-F]{3,6})"/.exec(svg)?.[1] ?? '#000000';

/** Width and height of a PNG. */
function size(file: string): [number, number] {
  const b = readFileSync(file);
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
}

const browser = await chromium.launch();
const page = await browser.newPage();
async function render(width: number, height: number, iconSize: number, round: boolean, fill = background): Promise<Buffer> {
  await page.setViewportSize({ width, height });
  await page.setContent(
    `<html><body style="margin:0;width:${width}px;height:${height}px;display:flex;align-items:center;justify-content:center;background:${fill}">` +
      `<div style="width:${iconSize}px;height:${iconSize}px;${round ? 'border-radius:50%;overflow:hidden;' : ''}">${svg.replace('<svg', `<svg width="${iconSize}" height="${iconSize}"`)}</div></body></html>`,
  );
  return page.screenshot({ type: 'png' });
}

for (const dir of readdirSync(RES)) {
  for (const name of ['ic_launcher.png', 'ic_launcher_round.png', 'ic_launcher_foreground.png', 'splash.png']) {
    const file = join(RES, dir, name);
    let w: number;
    let h: number;
    try {
      [w, h] = size(file);
    } catch {
      continue;
    }
    // Launcher icons fill their square; the adaptive foreground keeps the K in the inner 66 of 108;
    // the splash shows the icon in the middle.
    const icon = name === 'splash.png' ? Math.round(Math.min(w, h) * 0.3) : name === 'ic_launcher_foreground.png' ? Math.round(w * 0.75) : w;
    // The splash is black like the app (DESIGN.md: background), so starting does not flash white.
    writeFileSync(file, await render(w, h, icon, name === 'ic_launcher_round.png', name === 'splash.png' ? '#000000' : background));
    console.log(`${dir}/${name} ${w}x${h}`);
  }
}
writeFileSync(
  join(RES, 'values/ic_launcher_background.xml'),
  `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">${background.toUpperCase()}</color>\n</resources>\n`,
);
await browser.close();
