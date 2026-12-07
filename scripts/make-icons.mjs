// Draws every app icon from the Rah-e-Tazkiyah logo (تزكية inside the double gold arch).
// Run with:  node scripts/make-icons.mjs      (uses the Playwright Chromium already on the machine)
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const font = f => readFileSync(join(root, 'node_modules/@expo-google-fonts', f)).toString('base64');
const AMIRI = font('amiri/700Bold/Amiri_700Bold.ttf');
const JAKARTA = font('plus-jakarta-sans/600SemiBold/PlusJakartaSans_600SemiBold.ttf');

const PAPER = '#F8F6EF', GOLD = '#B99A5C', GOLD_INK = '#86683A', INK3 = '#6E7570';

/**
 * The logo at the welcome screen's proportions (188 × 242), scaled to `w`. Same geometry as Arch.tsx, with
 * heavier lines and bolder, larger letters so it still reads at home-screen size.
 */
function logo(w, { latin = true, mono = false } = {}) {
  const k = w / 188, h = 242 * k;
  const text = latin ? 1.3 : 1.55;
  const path = inset => { const iw = w - inset * 2, r = iw / 2; return `M ${inset} ${h} L ${inset} ${inset + r} A ${r} ${r} 0 0 1 ${inset + iw} ${inset + r} L ${inset + iw} ${h} Z`; };
  const stroke = mono ? '#000' : GOLD;
  const sw = Math.max(1.5, w * 0.03);
  return `
  <div style="position:relative;width:${w}px;height:${h}px">
    <svg width="${w}" height="${h}" style="position:absolute;inset:0;overflow:visible">
      <path d="${path(sw / 2)}" stroke="${stroke}" stroke-width="${sw}" fill="none"/>
      <path d="${path(w * 0.1)}" stroke="${stroke}" stroke-width="${sw * 0.55}" fill="none" opacity="${mono ? 1 : 0.8}"/>
    </svg>
    <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;padding-top:${(latin ? 40 : 52) * k}px">
      <div style="font-family:Amiri;font-size:${46 * k * text}px;line-height:${80 * k * text}px;color:${mono ? '#000' : GOLD_INK}" dir="rtl">تزكية</div>
      ${latin ? `<div style="font-family:Jakarta;font-size:${10.5 * k * 1.45}px;letter-spacing:${3 * k * 1.2}px;color:${mono ? '#000' : INK3};margin-top:${2 * k}px">TAZKIYAH</div>` : ''}
    </div>
  </div>`;
}

/** A square canvas with the logo centred; `fill` is the share of the canvas height the logo takes. */
function page(size, { bg = PAPER, fill = 0.62, latin = true, mono = false, radius = 0 } = {}) {
  const w = (size * fill) * (188 / 242);
  return `<!doctype html><html><head><style>
    @font-face{font-family:Amiri;src:url(data:font/ttf;base64,${AMIRI})}
    @font-face{font-family:Jakarta;src:url(data:font/ttf;base64,${JAKARTA})}
    html,body{margin:0;background:transparent}
    #c{width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;background:${bg};border-radius:${radius}px;overflow:hidden}
  </style></head><body><div id="c">${logo(w, { latin, mono })}</div></body></html>`;
}

const out = [
  // Native app icon (the platforms round the corners themselves).
  ['assets/icon.png', 1024, { fill: 0.68 }],
  // Android adaptive icon: the foreground must sit inside the central 66% safe zone.
  ['assets/android-icon-foreground.png', 1024, { bg: 'transparent', fill: 0.56 }],
  ['assets/android-icon-background.png', 1024, { fill: 0, latin: false }],
  ['assets/android-icon-monochrome.png', 1024, { bg: 'transparent', fill: 0.56, latin: false, mono: true }],
  // Splash: shown on paper (light) or deep forest (dark), so no background of its own.
  ['assets/splash-icon.png', 1024, { bg: 'transparent', fill: 0.9 }],
  ['assets/favicon.png', 48, { fill: 0.9, latin: false, radius: 10 }],
  // Installed web app.
  ['public/icons/icon-192.png', 192, { radius: 40, fill: 0.7 }],
  ['public/icons/icon-512.png', 512, { radius: 108, fill: 0.7 }],
  ['public/icons/icon-maskable-512.png', 512, { fill: 0.56 }],
  ['public/icons/apple-touch-icon.png', 180, { fill: 0.7 }],
];

const browser = await chromium.launch();
const pageObj = await browser.newPage({ deviceScaleFactor: 1 });
for (const [file, size, opts] of out) {
  await pageObj.setViewportSize({ width: size, height: size });
  await pageObj.setContent(opts.fill === 0 ? `<html><body style="margin:0"><div id="c" style="width:${size}px;height:${size}px;background:${PAPER}"></div></body></html>` : page(size, opts));
  await pageObj.evaluate(() => document.fonts.ready);
  const png = await pageObj.locator('#c').screenshot({ omitBackground: true });
  writeFileSync(join(root, file), png);
  console.log('wrote', file);
}
await browser.close();
