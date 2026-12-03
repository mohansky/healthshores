// Generates abstract blog covers (SVG) in the hero's visual language.
// Usage: node scripts/make-covers.mjs . /tmp/covers  then for each SVG:
//   magick -density 96 <name>.svg -quality 85 -strip src/assets/blog/<name>.jpg
// The blog currently uses its original cover photos; the post entries below are kept as an option.
// To use one, render it and save it over src/assets/blog/<slug>.jpg.
// about-journey is cropped to 4:3 instead: add `-gravity center -crop 1200x900+0+0 +repage`
// and save it as src/assets/about-journey.jpg.
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';

const [root, out] = process.argv.slice(2).map((p) => path.resolve(p));
const require = createRequire(path.join(root, 'package.json'));
const d3 = await import(require.resolve('d3-geo'));
const topojson = await import(require.resolve('topojson-client'));
const land110 = require('world-atlas/land-110m.json');
const land = topojson.feature(land110, land110.objects.land);

const W = 1600, H = 900;
const BG = '#012D2F', TEAL = '#287675', TEAL_L = '#3E9A97', LIME = '#B3D236';

function tides({ count = 24, phase = 0, top = 60, gap = 36, fade = true, opacity = [0.18, 0.5] } = {}) {
  let s = '';
  for (let i = 0; i < count; i++) {
    const base = top + i * gap, amp = 10 + i * 1.5, pts = [];
    for (let x = -40; x <= W + 40; x += 16) {
      const y = base + amp * Math.sin(x / 300 + i * 0.32 + phase) + amp * 0.35 * Math.sin(x / 110 + i * 0.9 + phase * 2);
      pts.push(`${x},${y.toFixed(1)}`);
    }
    const o = (opacity[0] + (i / (count - 1)) * (opacity[1] - opacity[0])).toFixed(2);
    s += `<path d="M${pts.join(' L')}" stroke="${TEAL_L}" stroke-opacity="${o}" stroke-width="1.5" fill="none"/>`;
  }
  return fade
    ? `<defs><linearGradient id="f" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".6" stop-color="#fff" stop-opacity="1"/></linearGradient><mask id="m"><rect width="${W}" height="${H}" fill="url(#f)"/></mask></defs><g mask="url(#m)">${s}</g>`
    : s;
}

function globe({ cx, cy, r, rotate, routes = [], dest, routeLift = 0.12 }) {
  const proj = d3.geoOrthographic().rotate(rotate).translate([cx, cy]).scale(r).clipAngle(90).precision(0.5);
  const p = d3.geoPath(proj).digits(1);
  let s = `<defs><radialGradient id="gs" cx=".36" cy=".3" r=".75"><stop offset="0" stop-color="${TEAL}" stop-opacity=".45"/><stop offset="1" stop-color="${TEAL}" stop-opacity=".08"/></radialGradient></defs>`;
  s += `<path d="${p({ type: 'Sphere' })}" fill="${BG}"/><path d="${p({ type: 'Sphere' })}" fill="url(#gs)"/>`;
  s += `<path d="${p(d3.geoGraticule10())}" fill="none" stroke="${TEAL_L}" stroke-opacity=".25" stroke-width="1"/>`;
  s += `<path d="${p(land)}" fill="${TEAL}" fill-opacity=".55" stroke="${TEAL_L}" stroke-opacity=".8" stroke-width="1.2" stroke-linejoin="round"/>`;
  s += `<path d="${p({ type: 'Sphere' })}" fill="none" stroke="${TEAL_L}" stroke-opacity=".7" stroke-width="2"/>`;
  for (const from of routes) {
    const it = d3.geoInterpolate(from, dest), pts = [];
    for (let i = 0; i <= 48; i++) {
      const t = i / 48, q = proj(it(t)); if (!q) continue;
      const k = 1 + routeLift * Math.sin(Math.PI * t);
      pts.push(`${(cx + (q[0] - cx) * k).toFixed(1)},${(cy + (q[1] - cy) * k).toFixed(1)}`);
    }
    s += `<path d="M${pts.join(' L')}" fill="none" stroke="${LIME}" stroke-width="2.5" stroke-dasharray="3 10" stroke-linecap="round" stroke-opacity=".9"/>`;
    const o = proj(from); if (o) s += `<circle cx="${o[0]}" cy="${o[1]}" r="5" fill="${LIME}" fill-opacity=".85"/>`;
  }
  if (dest) s += marker(...proj(dest));
  return s;
}

const marker = (x, y, big = 1) =>
  `<circle cx="${x}" cy="${y}" r="${40 * big}" fill="none" stroke="${LIME}" stroke-opacity=".2" stroke-width="2"/>` +
  `<circle cx="${x}" cy="${y}" r="${22 * big}" fill="none" stroke="${LIME}" stroke-opacity=".5" stroke-width="2"/>` +
  `<circle cx="${x}" cy="${y}" r="${9 * big}" fill="${LIME}"/>`;

const INDIA = [77.6, 12.97];
const ORIGINS = [[3.39, 6.52], [36.82, -1.29], [38.75, 9.03], [39.27, -6.8], [46.68, 24.71], [58.41, 23.59], [44.36, 33.31]];

const covers = {
  // The full picture: every route converging on India
  'welcome-to-healthshores': tides({ phase: 0.4 }) + globe({ cx: 1000, cy: 470, r: 400, rotate: [-52, -8], routes: ORIGINS, dest: INDIA }),
  // India at the centre of the view
  'india-medical-tourism': tides({ phase: 1.3 }) + globe({ cx: 800, cy: 520, r: 520, rotate: [-78, -16], routes: ORIGINS.slice(4), dest: INDIA, routeLift: 0.08 }),
  // One long journey across open water, start to destination
  'india-medical-visa-guide': (() => {
    const d = 'M140,700 C520,760 820,180 1360,300';
    return tides({ phase: 2.1, opacity: [0.2, 0.6] }) +
      `<path d="${d}" fill="none" stroke="${LIME}" stroke-width="3" stroke-dasharray="3 12" stroke-linecap="round"/>` +
      `<circle cx="140" cy="700" r="8" fill="${LIME}" fill-opacity=".85"/>` + marker(1360, 300, 1.2);
  })(),
  // Contours: a level, honest comparison rather than a fake chart
  'medical-cost-comparison': (() => {
    let s = tides({ phase: 0.9, opacity: [0.12, 0.35] });
    const cx = 1080, cy = 470;
    for (let i = 3; i <= 14; i++) {
      const pts = [];
      for (let a = 0; a <= 360; a += 4) {
        const t = (a * Math.PI) / 180, rr = i * 34 + 12 * Math.sin(3 * t + i * 0.25) + 7 * Math.sin(5 * t - i * 0.4);
        pts.push(`${(cx + rr * 1.25 * Math.cos(t)).toFixed(1)},${(cy + rr * Math.sin(t)).toFixed(1)}`);
      }
      s += `<path d="M${pts.join(' L')}Z" fill="none" stroke="${i === 8 ? LIME : TEAL_L}" stroke-opacity="${i === 8 ? 0.9 : 0.2 + i * 0.03}" stroke-width="${i === 8 ? 2.5 : 1.5}"/>`;
    }
    return s;
  })(),
  // Many options, one chosen
  'choosing-hospital-abroad': (() => {
    let s = tides({ phase: 2.8, opacity: [0.1, 0.3] });
    const cols = 13, rows = 7, x0 = 560, y0 = 170, g = 76;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = x0 + c * g, y = y0 + r * g;
      if (x > W - 40) continue;
      s += `<circle cx="${x}" cy="${y}" r="7" fill="${TEAL_L}" fill-opacity="${(0.25 + 0.5 * (c / cols)).toFixed(2)}"/>`;
    }
    return s + marker(x0 + 8 * g, y0 + 3 * g, 1.1);
  })(),
  // Six steps along one path, from first message to follow-up
  'medical-tourism-guide': (() => {
    const pts = [[260, 690], [500, 610], [720, 640], [930, 500], [1130, 420], [1350, 280]];
    let d = `M${pts[0]}`;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], mx = (x0 + x1) / 2;
      d += ` C${mx},${y0} ${mx},${y1} ${x1},${y1}`;
    }
    let s = tides({ phase: 1.7, opacity: [0.18, 0.5] });
    s += `<path d="${d}" fill="none" stroke="${LIME}" stroke-width="3" stroke-dasharray="3 12" stroke-linecap="round" stroke-opacity=".9"/>`;
    pts.slice(0, -1).forEach(([x, y]) => (s += `<circle cx="${x}" cy="${y}" r="16" fill="${BG}" stroke="${LIME}" stroke-width="2.5"/><circle cx="${x}" cy="${y}" r="5" fill="${LIME}"/>`));
    return s + marker(...pts.at(-1), 1.1);
  })(),
  // About panel (shown at 4:3, so composed in the centre): the journey on the globe,
  // circled by one dashed orbit with a marker for each of the six steps
  'about-journey': (() => {
    const cx = 800, cy = 450, R = 400;
    let s = tides({ phase: 0.2, opacity: [0.15, 0.4], fade: false });
    s += globe({ cx, cy, r: 300, rotate: [-52, -8], routes: ORIGINS, dest: INDIA, routeLift: 0.1 });
    s += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${LIME}" stroke-opacity=".7" stroke-width="2.5" stroke-dasharray="3 12" stroke-linecap="round"/>`;
    for (let i = 0; i < 6; i++) {
      const t = (-90 + i * 60) * Math.PI / 180, x = cx + R * Math.cos(t), y = cy + R * Math.sin(t);
      s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="14" fill="${BG}" stroke="${LIME}" stroke-width="2.5"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" fill="${LIME}"/>`;
    }
    return s;
  })(),
};

mkdirSync(out, { recursive: true });
for (const [name, art] of Object.entries(covers)) {
  writeFileSync(path.join(out, `${name}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="${BG}"/>${art}</svg>`);
}
console.log(Object.keys(covers).join('\n'));
