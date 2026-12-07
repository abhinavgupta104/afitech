/**
 * Draws the link-preview cards in public/og/ — the image WhatsApp, LinkedIn,
 * Slack and the rest show when someone pastes a link to the site.
 *
 * Each card is a small HTML page, set in the site's own fonts and colours,
 * photographed by headless Chrome at 1200 × 630, the size those services
 * expect, and saved as JPEG: WhatsApp drops previews much over 300 KB. The cards are committed, so the build does not need Chrome; run this
 * again only when a card's wording or photo changes, or a product is added:
 *
 *   CHROME=/usr/bin/google-chrome-stable node scripts/og-cards.mjs
 *
 * CNC part pages need no card: they use the part's own photo.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';

const root = resolve(import.meta.dirname, '..');
const chrome = process.env.CHROME ?? 'google-chrome';
const file = (p) => pathToFileURL(join(root, p)).href;
const font = (name) => file(`src/assets/fonts/${name}-latin.woff2`);

const cards = [
  {
    out: 'default',
    kicker: 'Membrane keypad manufacturer · Pune',
    title: 'Membrane keypads, built to your drawing.',
    sub: 'Tactile and non-tactile keypads, graphic overlays and PCB-backed panels',
    image: 'src/assets/products/hero-alt.png',
  },
  {
    out: 'non-tactile-membrane-keypad',
    kicker: 'Product',
    title: 'Non-tactile membrane keypads',
    sub: 'Flat, sealed, no moving parts. Up to 5 million actuations.',
    image: 'src/assets/products/non-tactile.png',
  },
  {
    out: 'tactile-membrane-keypad',
    kicker: 'Product',
    title: 'Tactile membrane keypads',
    sub: 'A stainless steel dome under every key. A snap you feel through gloves.',
    image: 'src/assets/products/tactile.png',
  },
  {
    out: 'embossed-membrane-keypad',
    kicker: 'Product',
    title: 'Embossed membrane keypads',
    sub: 'Keys raised out of the overlay, found by touch.',
    image: 'src/assets/products/embossed.png',
  },
  {
    out: 'graphic-overlays',
    kicker: 'Product',
    title: 'Graphic overlays',
    sub: 'Sub-surface printed front panels, windows and hardcoat finishes.',
    image: 'src/assets/products/graphic-overlay.png',
  },
  {
    out: 'pcb-backed-keypad',
    kicker: 'Product',
    title: 'PCB-backed keypads',
    sub: 'A membrane front face on a rigid board, with LEDs and components built in.',
    image: 'src/assets/products/pcb-backed.png',
  },
  {
    out: 'cnc-key-sheets',
    kicker: 'Replacement parts',
    title: 'FANUC key sheets and CNC panel overlays',
    sub: 'MDI key sheets, soft keys and overlays for FANUC, Doosan and Hwacheon.',
    image: 'src/assets/cnc/a98l-0001-0298t/01.jpg',
  },
];

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

const page = (c) => `<!doctype html>
<html><head><meta charset="utf-8"><style>
  @font-face { font-family: Barlow; font-weight: 500; src: url(${font('barlow-500')}); }
  @font-face { font-family: "Barlow Condensed"; font-weight: 700; src: url(${font('barlow-condensed-700')}); }
  @font-face { font-family: "IBM Plex Mono"; font-weight: 500; src: url(${font('ibm-plex-mono-500')}); }
  * { box-sizing: border-box; margin: 0; }
  html, body { width: 1200px; height: 630px; overflow: hidden; }
  body {
    background: radial-gradient(110% 130% at 78% -10%, #222 0%, #1C1C1C 45%, #141414 78%);
    color: #fff; font-family: Barlow, sans-serif;
    display: grid; grid-template-columns: 1fr 470px; gap: 56px;
    padding: 64px 64px 60px 80px; position: relative;
  }
  body::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 12px; background: #F08820; }
  .copy { display: flex; flex-direction: column; min-width: 0; }
  .logo { height: 76px; width: auto; align-self: flex-start; }
  .kicker {
    margin-top: auto; font-family: "IBM Plex Mono", monospace; font-weight: 500;
    font-size: 18px; letter-spacing: .12em; text-transform: uppercase; color: #F08820;
  }
  h1 {
    margin-top: 16px; font-family: "Barlow Condensed", sans-serif; font-weight: 700;
    font-size: ${c.title.length > 34 ? 70 : 82}px; line-height: .96; letter-spacing: -.02em; text-wrap: balance;
  }
  .sub { margin-top: 22px; font-size: 27px; line-height: 1.3; color: #BDBDBD; max-width: 30ch; }
  .foot {
    margin-top: 34px; display: flex; gap: 18px; align-items: center;
    font-family: "IBM Plex Mono", monospace; font-size: 19px; letter-spacing: .06em; color: #9A9A9A;
  }
  .dot { width: 12px; height: 12px; border-radius: 50%; background: #00A050; }
  .media { position: relative; align-self: center; height: 470px; background: #F5F5F3; border-radius: 6px; }
  .media img { position: absolute; inset: 34px; width: calc(100% - 68px); height: calc(100% - 68px); object-fit: contain; }
</style></head><body>
  <div class="copy">
    <img class="logo" src="${file('src/assets/brand/logo-light.webp')}" alt="">
    <p class="kicker">${esc(c.kicker)}</p>
    <h1>${esc(c.title)}</h1>
    <p class="sub">${esc(c.sub)}</p>
    <p class="foot"><span class="dot"></span>ISO 9001:2015 · afitechnologies.co.in</p>
  </div>
  <div class="media"><img src="${file(c.image)}" alt=""></div>
</body></html>`;

const outDir = join(root, 'public/og');
mkdirSync(outDir, { recursive: true });
const tmp = mkdtempSync(join(tmpdir(), 'og-'));
try {
  for (const c of cards) {
    const html = join(tmp, `${c.out}.html`);
    const png = join(tmp, `${c.out}.png`);
    writeFileSync(html, page(c));
    execFileSync(chrome, [
      '--headless=new', '--no-sandbox', '--hide-scrollbars', '--force-device-scale-factor=1',
      '--allow-file-access-from-files', '--virtual-time-budget=3000',
      '--window-size=1200,630', `--screenshot=${png}`,
      pathToFileURL(html).href,
    ], { stdio: 'ignore' });
    const out = join(outDir, `${c.out}.jpg`);
    const { size } = await sharp(png).jpeg({ quality: 84, mozjpeg: true }).toFile(out);
    console.log(`public/og/${c.out}.jpg  ${Math.round(size / 1024)} KB`);
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
