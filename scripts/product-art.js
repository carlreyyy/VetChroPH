// Draws the sample product pictures for the demo data (assets/products/*.svg and *.png).
// Usage: node scripts/product-art.js   (needs Google Chrome; set CHROME_PATH if it is not in the default Windows location)
// Brief and brand colours: assets/products/brief.md. The brands are made up, so the packaging is too.
const fs = require('fs'), path = require('path');
const puppeteer = require('puppeteer-core');
const OUT = path.join(__dirname, '..', 'assets', 'products');
const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PX = 640; // rendered size of the square PNG (sharp at 2x on the 280 px detail view)

const BRAND = {
  lusog: { name: 'LUSOG VET', main: '#2E8B57', dark: '#226B43', bg: '#E4F3EA' },
  vita: { name: 'VITABUNTOT', main: '#EE8A23', dark: '#C96E12', bg: '#FFF0DE' },
  bantay: { name: 'BANTAY HEALTH', main: '#1F4E8C', dark: '#163A69', bg: '#E3ECF7' },
  kalinga: { name: 'KALINGA PET', main: '#D9573F', dark: '#B5432E', bg: '#FCEBE4' },
};
const FONT = "font-family=\"'Segoe UI', Arial, sans-serif\"";
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const lines = (arr, x, y, size, fill, gap = 1.15, weight = 800) =>
  arr.map((t, i) => `<text x="${x}" y="${y + i * size * gap}" text-anchor="middle" ${FONT} font-weight="${weight}" font-size="${size}" fill="${fill}">${esc(t)}</text>`).join('');
const paw = (cx, cy, r, fill) => `<g fill="${fill}"><ellipse cx="${cx}" cy="${cy + r * 0.35}" rx="${r * 0.62}" ry="${r * 0.5}"/>` +
  [[-0.62, -0.3], [-0.22, -0.68], [0.22, -0.68], [0.62, -0.3]].map(([dx, dy]) => `<ellipse cx="${cx + dx * r}" cy="${cy + dy * r}" rx="${r * 0.2}" ry="${r * 0.26}"/>`).join('') + '</g>';
const shadow = (rx = 170) => `<ellipse cx="300" cy="512" rx="${rx}" ry="20" fill="#0B1F3A" opacity=".10"/>`;
const frame = (b, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">` +
  `<defs><radialGradient id="g" cx="50%" cy="38%" r="65%"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>` +
  `<rect width="600" height="600" fill="${b.bg}"/><rect width="600" height="600" fill="url(#g)"/><g transform="translate(300 330) scale(1.2) translate(-300 -352)">${body}</g></svg>`;
const shine = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${w / 2}" fill="#fff" opacity=".22"/>`;

/** Wet-food can. */
const can = (b, title, sub) => frame(b, shadow(150) +
  `<ellipse cx="300" cy="498" rx="128" ry="26" fill="#9AA6B4"/>` +
  `<rect x="172" y="212" width="256" height="286" fill="#C9D2DC"/>` +
  `<rect x="172" y="250" width="256" height="214" fill="${b.main}"/>` +
  `<rect x="172" y="250" width="256" height="14" fill="${b.dark}"/><rect x="172" y="450" width="256" height="14" fill="${b.dark}"/>` +
  `<ellipse cx="300" cy="212" rx="128" ry="26" fill="#DCE2E9" stroke="#AEB9C5" stroke-width="3"/><ellipse cx="300" cy="212" rx="106" ry="19" fill="#EEF2F6"/>` +
  `<ellipse cx="300" cy="212" rx="34" ry="7" fill="none" stroke="#AEB9C5" stroke-width="3"/>` +
  lines([b.name], 300, 290, 22, '#fff') + paw(300, 322, 18, '#fff') + lines(title, 300, 370, 30, '#fff') + lines([sub], 300, 436, 16, '#fff', 1, 600) +
  shine(186, 222, 16, 268) + `<rect x="398" y="212" width="30" height="286" fill="#000" opacity=".07"/>`);

/** Stand-up food pouch. */
const pouch = (b, title, weight, pet) => frame(b, shadow(160) +
  `<path d="M186 166 L414 166 Q436 330 430 496 Q300 516 170 496 Q164 330 186 166 Z" fill="${b.main}"/>` +
  `<path d="M186 140 L414 140 L414 176 L186 176 Z" fill="${b.dark}"/>` +
  `<path d="M186 140 ${Array.from({ length: 19 }, (_, i) => `L${186 + (i + 0.5) * 12} ${i % 2 ? 140 : 132}`).join(' ')} L414 140 Z" fill="${b.dark}"/>` +
  lines([b.name], 300, 222, 22, '#fff') +
  `<rect x="208" y="244" width="184" height="176" rx="18" fill="#FFF8EE"/>` + pet(300, 300) +
  lines(title, 300, 368, 26, b.dark) +
  `<circle cx="392" cy="452" r="36" fill="#fff"/>` + lines([weight], 392, 460, 20, b.dark) +
  Array.from({ length: 7 }, (_, i) => `<ellipse cx="${214 + i * 22}" cy="${466 - (i % 2) * 6}" rx="10" ry="7" fill="#C98A4B"/>`).join('') +
  shine(196, 190, 14, 280));
const dog = (cx, cy) => `<g><ellipse cx="${cx - 30}" cy="${cy - 8}" rx="14" ry="24" fill="#8A5A36" transform="rotate(-18 ${cx - 30} ${cy - 8})"/><ellipse cx="${cx + 30}" cy="${cy - 8}" rx="14" ry="24" fill="#8A5A36" transform="rotate(18 ${cx + 30} ${cy - 8})"/>` +
  `<circle cx="${cx}" cy="${cy}" r="30" fill="#D9A066"/><ellipse cx="${cx}" cy="${cy + 12}" rx="15" ry="11" fill="#F3D3AE"/><circle cx="${cx - 11}" cy="${cy - 5}" r="4" fill="#2B2B2B"/><circle cx="${cx + 11}" cy="${cy - 5}" r="4" fill="#2B2B2B"/><ellipse cx="${cx}" cy="${cy + 7}" rx="6" ry="4" fill="#2B2B2B"/></g>`;
const cat = (cx, cy) => `<g><path d="M${cx - 28} ${cy - 10} L${cx - 24} ${cy - 42} L${cx - 6} ${cy - 24} Z M${cx + 28} ${cy - 10} L${cx + 24} ${cy - 42} L${cx + 6} ${cy - 24} Z" fill="#7C8796"/>` +
  `<circle cx="${cx}" cy="${cy}" r="30" fill="#9AA5B3"/><circle cx="${cx - 11}" cy="${cy - 4}" r="4" fill="#2B2B2B"/><circle cx="${cx + 11}" cy="${cy - 4}" r="4" fill="#2B2B2B"/><path d="M${cx - 5} ${cy + 7} L${cx + 5} ${cy + 7} L${cx} ${cy + 12} Z" fill="#E59AA0"/>` +
  `<path d="M${cx - 12} ${cy + 12} H${cx - 34} M${cx - 12} ${cy + 16} L${cx - 32} ${cy + 22} M${cx + 12} ${cy + 12} H${cx + 34} M${cx + 12} ${cy + 16} L${cx + 32} ${cy + 22}" stroke="#5B6573" stroke-width="2"/></g>`;

/** Supplement jar with chews. */
const jar = (b, title) => frame(b, shadow(150) +
  `<rect x="186" y="226" width="228" height="282" rx="38" fill="#fff" stroke="#E2E7ED" stroke-width="3"/>` +
  `<rect x="202" y="174" width="196" height="62" rx="12" fill="${b.main}"/>` +
  Array.from({ length: 11 }, (_, i) => `<rect x="${214 + i * 16}" y="182" width="6" height="46" rx="3" fill="${b.dark}" opacity=".45"/>`).join('') +
  `<rect x="186" y="282" width="228" height="168" fill="${b.main}"/>` +
  lines([b.name], 300, 318, 22, '#fff') + lines(title, 300, 362, 30, '#fff') +
  `<g><path d="M252 412 q12 -16 24 0 q-12 16 -24 0" fill="#fff" opacity=".9"/><path d="M288 412 q12 -16 24 0 q-12 16 -24 0" fill="#FFD9A8"/><path d="M324 412 q12 -16 24 0 q-12 16 -24 0" fill="#fff" opacity=".9"/></g>` +
  shine(200, 240, 14, 250));

/** Pump bottle of oil. */
const pump = (b, title) => frame(b, shadow(120) +
  `<rect x="292" y="150" width="16" height="70" fill="#5B6573"/>` +
  `<rect x="262" y="138" width="76" height="30" rx="8" fill="#3E4652"/><rect x="330" y="144" width="66" height="14" rx="6" fill="#3E4652"/>` +
  `<rect x="268" y="212" width="64" height="40" rx="8" fill="#3E4652"/>` +
  `<path d="M224 300 Q224 250 300 246 Q376 250 376 300 L376 488 Q376 508 356 508 L244 508 Q224 508 224 488 Z" fill="#B8641C"/>` +
  `<rect x="224" y="318" width="152" height="140" rx="6" fill="#fff"/>` +
  lines(['VITABUNTOT'], 300, 348, 18, b.main) + lines(title, 300, 384, 24, b.dark) +
  `<path d="M300 432 q-14 -16 0 -30 q14 14 0 30" fill="${b.main}"/>` + shine(236, 262, 12, 230));

/** White tablet bottle. */
const bottle = (b, title, sub) => frame(b, shadow(120) +
  `<rect x="232" y="186" width="136" height="64" rx="10" fill="${b.main}"/>` +
  Array.from({ length: 8 }, (_, i) => `<rect x="${244 + i * 16}" y="194" width="6" height="48" rx="3" fill="${b.dark}" opacity=".45"/>`).join('') +
  `<rect x="216" y="244" width="168" height="264" rx="26" fill="#fff" stroke="#E2E7ED" stroke-width="3"/>` +
  `<rect x="216" y="300" width="168" height="150" fill="${b.bg}"/><rect x="216" y="300" width="168" height="34" fill="${b.main}"/>` +
  lines(['VITABUNTOT'], 300, 324, 17, '#fff') + lines(title, 300, 372, 30, b.dark) + lines([sub], 300, 428, 18, b.dark, 1, 600) +
  shine(228, 258, 12, 236));

/** Medicine box, optionally with a blister strip or pipettes in front. */
const box = (b, title, strength, extra = '', rx = true, accent = b.main) => frame(b, shadow(190) +
  `<polygon points="176,214 394,214 432,184 214,184" fill="#F4F6F9"/><polygon points="394,214 432,184 432,470 394,500" fill="#C9D2DC"/>` +
  `<rect x="176" y="214" width="218" height="286" fill="#fff"/>` +
  `<rect x="176" y="214" width="218" height="66" fill="${b.main}"/>` + lines([b.name], 285, 256, 20, '#fff') +
  `<rect x="176" y="470" width="218" height="30" fill="${accent}"/>` +
  lines(title, 285, 330, title.some(t => t.length > 11) ? 26 : 30, b.dark) + lines([strength], 285, 396, 19, '#5B6573', 1, 700) +
  (rx ? `<g><rect x="196" y="426" width="44" height="30" rx="6" fill="#fff" stroke="${b.dark}" stroke-width="3"/>` + lines(['Rx'], 218, 448, 18, b.dark) + '</g>' : '') +
  extra);
const blister = (x, y, rot, pill = '#fff') => `<g transform="rotate(${rot} ${x + 80} ${y + 55})"><rect x="${x}" y="${y}" width="160" height="110" rx="12" fill="#D6DDE5" stroke="#B7C1CC" stroke-width="3"/>` +
  [0, 1].map(r => [0, 1, 2].map(c => `<circle cx="${x + 32 + c * 48}" cy="${y + 32 + r * 46}" r="16" fill="${pill}" stroke="#B7C1CC" stroke-width="2"/>`).join('')).join('') + '</g>';
const pipette = (x, y, rot, col) => `<g transform="rotate(${rot} ${x} ${y})"><rect x="${x - 15}" y="${y - 70}" width="30" height="90" rx="10" fill="${col}" opacity=".85"/><rect x="${x - 6}" y="${y + 18}" width="12" height="44" rx="5" fill="${col}"/><rect x="${x - 18}" y="${y - 84}" width="36" height="20" rx="6" fill="#3E4652"/></g>`;

const ART = {
  'kidney-care-diet': can(BRAND.lusog, ['Kidney', 'Care Diet'], 'Wet food · dogs & cats'),
  'puppy-kibble': pouch(BRAND.kalinga, ['Puppy', 'Starter'], '1 kg', dog),
  'adult-cat-food': pouch({ ...BRAND.kalinga, main: '#2A8C82', dark: '#1F6A62', bg: '#E1F2EF' }, ['Adult', 'Cat Food'], '400 g', cat),
  'multivitamin-chews': jar(BRAND.vita, ['Multivitamin', 'Chews']),
  'omega-oil': pump(BRAND.vita, ['Omega Oil', 'Skin & Coat']),
  'calcium-tablets': bottle(BRAND.vita, ['Calcium'], '+ Vitamin D3'),
  'dewormer-tablets': box(BRAND.bantay, ['Dewormer', 'Tablets'], 'Dogs & cats', blister(348, 412, -10, '#F6F1E7'), false, '#4F82B8'),
  'amoxicillin-250': box(BRAND.bantay, ['Amoxicillin'], '250 mg tablets', blister(350, 414, -8), true, '#4F82B8'),
  'metronidazole-250': box(BRAND.bantay, ['Metronida-', 'zole'], '250 mg tablets', blister(350, 414, -8, '#FFF7D6'), true, '#2A9D8F'),
  'flea-tick-drops': box(BRAND.bantay, ['Flea & Tick', 'Drops'], 'Monthly spot-on', pipette(388, 440, 18, '#E0A526') + pipette(436, 452, 30, '#E0A526'), false, '#E0A526'),
};

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true });
  const page = await browser.newPage();
  await page.setViewport({ width: PX, height: PX, deviceScaleFactor: 1 });
  for (const [name, svg] of Object.entries(ART)) {
    fs.writeFileSync(path.join(OUT, name + '.svg'), svg);
    await page.setContent(`<html><body style="margin:0">${svg.replace('width="600" height="600"', `width="${PX}" height="${PX}"`)}</body></html>`);
    await page.screenshot({ path: path.join(OUT, name + '.png'), clip: { x: 0, y: 0, width: PX, height: PX } });
    console.log('drew', name);
  }
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
