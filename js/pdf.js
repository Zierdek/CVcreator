/*
 * Writes the finished pages as a PDF: real text with embedded fonts, no picture of the page.
 * Every letter is placed where the browser put it, so the file matches the preview.
 *
 * Decoration is read from the page as well, so a template needs no code here. Drawn are:
 * background-color, border (solid), border-radius, and icons made of <path>, <circle> and <rect>.
 * Not drawn: gradients, shadows, see-through colours, ::before and ::after, z-index, transforms.
 * Letters inside a .deco element (a monogram) are a picture: they come last in the file and are
 * not read out as text.
 */

import { Ttf } from './ttf.js';

const PT = 0.75; // CSS pixel to point
const W = 595.276;
const H = 841.89;
const num = (n) => String(Math.round(n * 1000) / 1000);
const hex4 = (n) => n.toString(16).padStart(4, '0');
// PDF text string: UTF-16 with a byte order mark
const pdfText = (s) => `<feff${[...Array(s.length)].map((_, i) => hex4(s.charCodeAt(i))).join('')}>`;

/* ---------- fonts ---------- */

// The @font-face rules in css/fonts.css say which file belongs to which family and style.
let faces = null;
function fontFaces() {
  if (faces) return faces;
  faces = [];
  for (const sheet of document.styleSheets) {
    let rules;
    try { rules = sheet.cssRules; } catch { continue; }
    for (const r of rules) {
      if (!(r instanceof CSSFontFaceRule)) continue;
      const get = (p) => r.style.getPropertyValue(p);
      const url = /url\(["']?([^"')]+)/.exec(get('src'));
      faces.push({
        family: get('font-family').replace(/["']/g, '').trim(),
        bold: /^(bold|[6-9]00)/.test(get('font-weight')),
        italic: get('font-style') === 'italic',
        digits: get('unicode-range') !== '',
        url: new URL(url[1], sheet.href).href,
      });
    }
  }
  return faces;
}
const loaded = new Map();
function loadFont(face) {
  if (!loaded.has(face.url)) {
    loaded.set(face.url, fetch(face.url).then((r) => {
      if (!r.ok) throw new Error(`Font ${r.status}`);
      return r.arrayBuffer();
    }).then((b) => new Ttf(b)).catch((e) => { loaded.delete(face.url); throw e; }));
  }
  return loaded.get(face.url);
}

/* ---------- reading the pages ---------- */

function styleOf(el, cache) {
  if (cache.has(el)) return cache.get(el);
  const cs = getComputedStyle(el);
  const bold = Number(cs.fontWeight) >= 600;
  const italic = cs.fontStyle === 'italic';
  const families = cs.fontFamily.split(',').map((f) => f.replace(/["']/g, '').trim());
  const rgb = (cs.color.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map((c) => num(c / 255)).join(' ');
  const s = {
    faces: families.map((f) => fontFaces().find((x) => x.family === f && x.bold === bold && x.italic === italic)).filter(Boolean),
    size: parseFloat(cs.fontSize),
    color: rgb,
    upper: cs.textTransform === 'uppercase',
    // distance from the top of a letter's box to its baseline
    base: baseline(cs),
  };
  cache.set(el, s);
  return s;
}

const baselines = new Map();
function baseline(cs) {
  const key = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  if (!baselines.has(key)) {
    const box = document.createElement('div');
    box.style.cssText = `position:absolute;left:-9999px;top:0;white-space:nowrap;line-height:normal;text-rendering:geometricPrecision;`;
    Object.assign(box.style, { fontStyle: cs.fontStyle, fontWeight: cs.fontWeight, fontSize: cs.fontSize, fontFamily: cs.fontFamily });
    const mark = document.createElement('span');
    mark.style.cssText = 'display:inline-block;width:1px;height:0';
    box.append('x', mark);
    document.body.append(box);
    const r = document.createRange();
    r.selectNodeContents(box.firstChild);
    baselines.set(key, mark.getBoundingClientRect().bottom - r.getBoundingClientRect().top);
    box.remove();
  }
  return baselines.get(key);
}

// Text of one page as runs: same line, same font, consecutive letters.
function readRuns(sheet) {
  const origin = sheet.getBoundingClientRect();
  const walker = document.createTreeWalker(sheet, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  const cache = new Map();
  const runs = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement;
    const style = styleOf(parent, cache);
    const clip = parent.closest('.clip');
    const window_ = clip && clip.getBoundingClientRect();
    const picture = !!parent.closest('.deco');
    const block = parent.closest('[data-tag]');
    let run = null;
    let i = 0;
    for (const ch of node.data) {
      range.setStart(node, i);
      i += ch.length;
      range.setEnd(node, i);
      const rects = range.getClientRects();
      const r = rects[rects.length - 1];
      if (!r || !r.width) continue;
      const mid = r.top + r.height / 2;
      if (window_ && (mid < window_.top || mid > window_.bottom)) { run = null; continue; }
      const x = r.left - origin.left;
      const y = r.top - origin.top + style.base;
      if (!run || Math.abs(run.y - y) > 1) {
        run = { block, picture, style, y, chars: [] };
        runs.push(run);
      }
      const shown = style.upper ? ch.toLocaleUpperCase('pl') : ch;
      run.chars.push({ ch: [...shown].length === 1 ? shown : ch, x, end: x + r.width });
    }
  }
  return [...runs.filter((r) => !r.picture), ...runs.filter((r) => r.picture)];
}

/* ---------- shapes ---------- */

// Colour operands of a CSS colour, or null when there is nothing to paint.
const paint = (css) => {
  const c = css.match(/[\d.]+/g);
  return !c || c[3] === '0' ? null : c.slice(0, 3).map((v) => num(v / 255)).join(' ');
};

// Outline of a box with rounded corners. r: [horizontal, vertical] radius of each corner,
// clockwise from the top left. `at` turns a point of the page into PDF coordinates.
const ROUND = 0.5523; // how far curve handles reach to look like a quarter of an ellipse
function boxPath(x, y, w, h, r, at) {
  const fit = Math.min(1, ...[[w, r[0][0] + r[1][0]], [w, r[3][0] + r[2][0]], [h, r[0][1] + r[3][1]], [h, r[1][1] + r[2][1]]]
    .map(([side, sum]) => (sum > 0 ? side / sum : 1)));
  const [tl, tr, br, bl] = r.map(([a, b]) => [Math.max(0, a * fit), Math.max(0, b * fit)]);
  if (![...tl, ...tr, ...br, ...bl].some(Boolean)) return `${at(x, y)} m ${at(x + w, y)} l ${at(x + w, y + h)} l ${at(x, y + h)} l h`;
  const k = 1 - ROUND;
  const curve = (...p) => `${at(p[0], p[1])} ${at(p[2], p[3])} ${at(p[4], p[5])} c`;
  return [
    `${at(x + tl[0], y)} m ${at(x + w - tr[0], y)} l`,
    curve(x + w - tr[0] * k, y, x + w, y + tr[1] * k, x + w, y + tr[1]),
    `${at(x + w, y + h - br[1])} l`,
    curve(x + w, y + h - br[1] * k, x + w - br[0] * k, y + h, x + w - br[0], y + h),
    `${at(x + bl[0], y + h)} l`,
    curve(x + bl[0] * k, y + h, x, y + h - bl[1] * k, x, y + h - bl[1]),
    `${at(x, y + tl[1])} l`,
    curve(x, y + tl[1] * k, x + tl[0] * k, y, x + tl[0], y),
    'h',
  ].join(' ');
}

const SIDES = ['Top', 'Right', 'Bottom', 'Left'];
const CORNERS = ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'];
const borderOf = (cs) => SIDES.map((s) => (cs[`border${s}Style`] === 'none' ? 0 : parseFloat(cs[`border${s}Width`]) || 0));
const radiiOf = (cs, r) => CORNERS.map((c) => {
  const [a, b = a] = cs[`border${c}Radius`].split(' ');
  return [[a, r.width], [b, r.height]].map(([v, side]) => (v.endsWith('%') ? (parseFloat(v) / 100) * side : parseFloat(v)));
});
// the same corners on the inner side of a border
const inner = (r, [t, right, b, l], k = 1) => [[l, t], [right, t], [right, b], [l, b]].map(([dx, dy], i) => [r[i][0] - dx * k, r[i][1] - dy * k]);

// Background and border of one element.
function boxOps(cs, r, x, y, at) {
  const radii = radiiOf(cs, r);
  let ops = '';
  const fill = paint(cs.backgroundColor);
  if (fill) ops += `${fill} rg ${boxPath(x, y, r.width, r.height, radii, at)} f\n`;
  const [t, right, b, l] = borderOf(cs);
  if (!t && !right && !b && !l) return ops;
  const colors = SIDES.map((s) => paint(cs[`border${s}Color`]));
  if (t === right && t === b && t === l && colors.every((c) => c === colors[0])) {
    if (colors[0]) {
      ops += `${colors[0]} RG ${num(t * PT)} w ${boxPath(x + t / 2, y + t / 2, r.width - t, r.height - t, inner(radii, [t, t, t, t], 0.5), at)} S\n`;
    }
    return ops;
  }
  const square = [[0, 0], [0, 0], [0, 0], [0, 0]];
  [[x, y, r.width, t], [x + r.width - right, y, right, r.height], [x, y + r.height - b, r.width, b], [x, y, l, r.height]].forEach((s, i) => {
    if (colors[i] && s[2] && s[3]) ops += `${colors[i]} rg ${boxPath(...s, square, at)} f\n`;
  });
  return ops;
}

// An icon: <path> with the commands M L H V C S Z (either case), <circle> and <rect>.
function iconOps(svg, left, top, at) {
  const box = svg.viewBox.baseVal;
  const scale = svg.getBoundingClientRect().width / box.width;
  const to = (x, y) => at(left + (x - box.x) * scale, top + (y - box.y) * scale);
  let ops = '';
  for (const el of svg.children) {
    const cs = getComputedStyle(el);
    const get = (name) => parseFloat(el.getAttribute(name)) || 0;
    let path;
    if (el.tagName === 'circle') {
      const r = get('r');
      path = boxPath(get('cx') - r, get('cy') - r, 2 * r, 2 * r, Array(4).fill([r, r]), to);
    } else if (el.tagName === 'rect') {
      path = boxPath(get('x'), get('y'), get('width'), get('height'), Array(4).fill([get('rx'), get('rx')]), to);
    } else {
      path = iconPath(el.getAttribute('d'), to);
    }
    const fill = cs.fill === 'none' ? null : paint(cs.fill);
    const stroke = cs.stroke === 'none' ? null : paint(cs.stroke);
    if (fill) ops += `${fill} rg ${path} f\n`;
    if (stroke) ops += `${stroke} RG ${num(parseFloat(cs.strokeWidth) * scale * PT)} w ${cs.strokeLinecap === 'round' ? 1 : 0} J ${cs.strokeLinejoin === 'round' ? 1 : 0} j ${path} S\n`;
  }
  return ops;
}
function iconPath(d, to) {
  let x = 0; let y = 0; let x0 = 0; let y0 = 0;
  let handle = null; // where the last curve came from, for S
  const out = [];
  for (const [, cmd, rest] of d.matchAll(/([a-z])([^a-z]*)/gi)) {
    const n = (rest.match(/-?(?:\d+\.?\d*|\.\d+)/g) || []).map(Number);
    const up = cmd.toUpperCase();
    const rel = cmd !== up;
    const size = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Z: 0 }[up];
    if (size === undefined) throw new Error(`Icon path command ${cmd}`);
    if (!size) { out.push('h'); x = x0; y = y0; }
    for (let i = 0; size && i < n.length; i += size) {
      const a = n.slice(i, i + size);
      const px = (k) => a[k] + (rel ? x : 0);
      const py = (k) => a[k] + (rel ? y : 0);
      const curve = up === 'C' || up === 'S';
      if (curve) {
        const first = up === 'C' ? [px(0), py(1)] : handle ? [2 * x - handle[0], 2 * y - handle[1]] : [x, y];
        handle = [px(size - 4), py(size - 3)];
        out.push(`${to(...first)} ${to(...handle)} ${to(px(size - 2), py(size - 1))} c`);
      } else {
        handle = null;
      }
      const next = up === 'H' ? [px(0), y] : up === 'V' ? [x, py(0)] : [px(size - 2), py(size - 1)];
      [x, y] = next;
      if (up === 'M' && !i) { x0 = x; y0 = y; out.push(`${to(x, y)} m`); } else if (!curve) out.push(`${to(x, y)} l`);
    }
  }
  return out.join(' ');
}

/* ---------- the file ---------- */

class Pdf {
  constructor() {
    this.objects = [];
  }

  reserve() {
    this.objects.push(null);
    return this.objects.length;
  }

  set(id, body) {
    this.objects[id - 1] = [body];
  }

  add(body) {
    const id = this.reserve();
    this.set(id, body);
    return id;
  }

  async stream(dict, data, compress = true) {
    const id = this.reserve();
    let bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data;
    let filter = '';
    if (compress && typeof CompressionStream === 'function') {
      const packed = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate'));
      bytes = new Uint8Array(await new Response(packed).arrayBuffer());
      filter = '/Filter /FlateDecode ';
    }
    this.objects[id - 1] = [`<< ${dict} ${filter}/Length ${bytes.length} >>\nstream\n`, bytes, '\nendstream'];
    return id;
  }

  save(root, info) {
    const enc = new TextEncoder();
    const parts = [];
    let size = 0;
    const put = (x) => {
      const b = typeof x === 'string' ? enc.encode(x) : x;
      parts.push(b);
      size += b.length;
    };
    put('%PDF-1.7\n');
    put(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));
    const at = this.objects.map((o, i) => {
      const pos = size;
      put(`${i + 1} 0 obj\n`);
      o.forEach(put);
      put('\nendobj\n');
      return pos;
    });
    const xref = size;
    put(`xref\n0 ${at.length + 1}\n0000000000 65535 f \n`);
    at.forEach((p) => put(`${String(p).padStart(10, '0')} 00000 n \n`));
    put(`trailer\n<< /Size ${at.length + 1} /Root ${root} 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
    return new Blob(parts, { type: 'application/pdf' });
  }
}

async function addFont(pdf, font, index) {
  const { ttf, used } = font;
  const name = `CV${String.fromCharCode(65 + index)}AAA+${font.face.family.replace(/\s/g, '')}${font.face.bold ? '-Bold' : ''}${font.face.italic ? 'Italic' : ''}`;
  const k = 1000 / ttf.upm;
  const gids = [...used.keys()].sort((a, b) => a - b);
  const file = ttf.subset(gids);
  const fileId = await pdf.stream(`/Length1 ${file.length}`, file);
  const flags = 4 | (font.face.italic ? 64 : 0);
  const descriptor = pdf.add(`<< /Type /FontDescriptor /FontName /${name} /Flags ${flags} /FontBBox [${ttf.bbox.map((n) => Math.round(n * k)).join(' ')}] ` +
    `/ItalicAngle ${num(ttf.italicAngle)} /Ascent ${Math.round(ttf.ascent * k)} /Descent ${Math.round(ttf.descent * k)} ` +
    `/CapHeight ${Math.round(ttf.capHeight * k)} /StemV ${font.face.bold ? 130 : 80} /FontFile2 ${fileId} 0 R >>`);
  const cid = pdf.add(`<< /Type /Font /Subtype /CIDFontType2 /BaseFont /${name} /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> ` +
    `/FontDescriptor ${descriptor} 0 R /CIDToGIDMap /Identity /DW 1000 /W [${gids.map((g) => `${g} [${num(ttf.width(g))}]`).join(' ')}] >>`);
  const utf16 = (ch) => [...Array(ch.length)].map((_, i) => hex4(ch.charCodeAt(i))).join('');
  let cmap = '/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n' +
    '/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n' +
    '1 begincodespacerange\n<0000> <ffff>\nendcodespacerange\n';
  for (let i = 0; i < gids.length; i += 100) {
    const part = gids.slice(i, i + 100);
    cmap += `${part.length} beginbfchar\n${part.map((g) => `<${hex4(g)}> <${utf16(used.get(g))}>`).join('\n')}\nendbfchar\n`;
  }
  cmap += 'endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend';
  const toUnicode = await pdf.stream('', cmap);
  pdf.set(font.id, `<< /Type /Font /Subtype /Type0 /BaseFont /${name} /Encoding /Identity-H /DescendantFonts [${cid} 0 R] /ToUnicode ${toUnicode} 0 R >>`);
}

// The photo exactly as it is cropped on the page, at print resolution. box: its size without a border.
async function photoJpeg(img, box) {
  await img.decode();
  const scale = Math.min(3.6, Math.max(1, img.naturalWidth / box.width));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(box.width * scale);
  canvas.height = Math.round(box.height * scale);
  const s = Math.max(canvas.width / img.naturalWidth, canvas.height / img.naturalHeight);
  const w = img.naturalWidth * s;
  const h = img.naturalHeight * s;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, (canvas.width - w) * 0.5, (canvas.height - h) * 0.3, w, h);
  const blob = await new Promise((r) => { canvas.toBlob(r, 'image/jpeg', 0.92); });
  return { bytes: new Uint8Array(await blob.arrayBuffer()), w: canvas.width, h: canvas.height };
}

/** sheets: page elements that are in the document at their real size. */
export async function makePdf(sheets, { title }) {
  const pdf = new Pdf();
  const fonts = new Map();
  const missing = new Set();
  const useFont = async (face) => {
    if (!fonts.has(face.url)) fonts.set(face.url, { face, ttf: await loadFont(face), used: new Map(), id: pdf.reserve(), key: `F${fonts.size + 1}` });
    return fonts.get(face.url);
  };

  const pagesId = pdf.reserve();
  const treeId = pdf.reserve();
  const docId = pdf.reserve();
  const structure = []; // top-level structure elements, in reading order
  const parents = []; // per page: structure element of each marked piece
  const pages = [];

  for (let p = 0; p < sheets.length; p += 1) {
    const sheet = sheets[p];
    const origin = sheet.getBoundingClientRect();
    const pageId = pdf.reserve();
    const pieces = [];
    const marks = [];
    const images = [];
    let ops = '';
    let open = null;
    let list = null;

    const begin = (block, tag) => {
      if (open === block) return;
      if (open) ops += 'EMC\n';
      open = block;
      const mcid = marks.length;
      const el = pdf.reserve();
      const isItem = tag === 'LI';
      ops += `/${isItem ? 'LBody' : tag} << /MCID ${mcid} >> BDC\n`;
      marks.push(el);
      if (isItem) {
        const ul = block.parentElement;
        if (!list || list.ul !== ul) {
          list = { ul, id: pdf.reserve(), items: [] };
          structure.push(list);
        }
        const li = pdf.reserve();
        pdf.set(li, `<< /Type /StructElem /S /LI /P ${list.id} 0 R /K [${el} 0 R] >>`);
        pdf.set(el, `<< /Type /StructElem /S /LBody /P ${li} 0 R /Pg ${pageId} 0 R /K [${mcid}] >>`);
        list.items.push(li);
      } else {
        list = null;
        const alt = tag === 'Figure' ? ` /Alt ${pdfText('Zdjęcie')}` : '';
        pdf.set(el, `<< /Type /StructElem /S /${tag} /P ${docId} 0 R /Pg ${pageId} 0 R /K [${mcid}]${alt} >>`);
        structure.push({ id: el });
      }
    };

    // Shapes and photos first, in page order; all text goes on top of them.
    const at = (x, y) => `${num(x * PT)} ${num(H - y * PT)}`;
    const artifact = () => {
      if (open === 'artifact') return;
      if (open) ops += 'EMC\n';
      ops += '/Artifact BMC\n'; // screen readers skip it
      open = 'artifact';
    };
    const decorate = (more) => {
      if (!more) return;
      artifact();
      ops += more;
    };
    for (const el of sheet.querySelectorAll('*')) {
      if (el.ownerSVGElement) continue;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      const x = r.left - origin.left;
      const y = r.top - origin.top;
      if (el.tagName === 'svg') { decorate(iconOps(el, x, y, at)); continue; }
      decorate(boxOps(cs, r, x, y, at));
      if (el.tagName !== 'IMG') continue;
      const [t, right, b, l] = borderOf(cs);
      const box = { left: x + l, top: y + t, width: r.width - l - right, height: r.height - t - b };
      const radii = inner(radiiOf(cs, r), [t, right, b, l]);
      const jpg = await photoJpeg(el, box);
      const id = await pdf.stream(`/Type /XObject /Subtype /Image /Width ${jpg.w} /Height ${jpg.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode`, jpg.bytes, false);
      begin(el, 'Figure');
      const clip = radii.some(([a]) => a > 0) ? `${boxPath(box.left, box.top, box.width, box.height, radii, at)} W n ` : '';
      ops += `q ${clip}${num(box.width * PT)} 0 0 ${num(box.height * PT)} ${num(box.left * PT)} ${num(H - (box.top + box.height) * PT)} cm /I${images.length} Do Q\n`;
      images.push(id);
    }

    for (const run of readRuns(sheet)) {
      const { style } = run;
      if (run.picture) artifact();
      else begin(run.block || sheet, run.block ? run.block.dataset.tag : 'P');
      // split where the font changes (equal-width figures in dates)
      const parts = [];
      for (const c of run.chars) {
        const cp = c.ch.codePointAt(0);
        let hit = null;
        for (const face of style.faces) {
          if (face.digits && !(cp >= 0x30 && cp <= 0x39)) continue;
          const font = await useFont(face);
          const gid = font.ttf.glyph(cp);
          if (gid) { hit = { font, gid }; break; }
        }
        if (!hit) {
          if (c.ch.trim()) missing.add(c.ch);
          continue;
        }
        if (!hit.font.used.has(hit.gid)) hit.font.used.set(hit.gid, c.ch === '\u00a0' ? ' ' : c.ch);
        const last = parts[parts.length - 1];
        if (last && last.font === hit.font) last.glyphs.push({ gid: hit.gid, x: c.x });
        else parts.push({ font: hit.font, glyphs: [{ gid: hit.gid, x: c.x }] });
      }
      for (const part of parts) {
        const { ttf, key } = part.font;
        const x0 = part.glyphs[0].x;
        let pen = x0;
        let tj = '<';
        part.glyphs.forEach((g, i) => {
          if (i) {
            const adjust = Math.round(((pen - g.x) / style.size) * 1000);
            if (adjust) {
              tj += `>${adjust}<`;
              pen -= (adjust * style.size) / 1000;
            }
          }
          tj += hex4(g.gid);
          pen += (ttf.width(g.gid) * style.size) / 1000;
        });
        ops += `BT ${style.color} rg /${key} ${num(style.size * PT)} Tf 1 0 0 1 ${num(x0 * PT)} ${num(H - run.y * PT)} Tm [${tj}>] TJ ET\n`;
      }
    }
    if (open) ops += 'EMC\n';

    for (const a of sheet.querySelectorAll('[data-href]')) {
      for (const r of a.getClientRects()) {
        const box = [r.left - origin.left, 0, r.right - origin.left, 0].map((n) => n * PT);
        box[1] = H - (r.bottom - origin.top) * PT;
        box[3] = H - (r.top - origin.top) * PT;
        const uri = new URL(a.dataset.href).href.replace(/[()\\]/g, '\\$&');
        pieces.push(pdf.add(`<< /Type /Annot /Subtype /Link /Rect [${box.map(num).join(' ')}] /Border [0 0 0] /F 4 /A << /S /URI /URI (${uri}) >> >>`));
      }
    }
    const content = await pdf.stream('', ops);
    parents.push(marks);
    pages.push({ pageId, content, images, annots: pieces });
  }

  let i = 0;
  for (const font of fonts.values()) {
    if (font.used.size) await addFont(pdf, font, i);
    else pdf.set(font.id, 'null');
    i += 1;
  }
  const fontDict = [...fonts.values()].filter((f) => f.used.size).map((f) => `/${f.key} ${f.id} 0 R`).join(' ');
  pages.forEach(({ pageId, content, images, annots }, n) => pdf.set(pageId,
    `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${W} ${H}] /Contents ${content} 0 R /StructParents ${n} /Tabs /S ` +
    `/Resources << /Font << ${fontDict} >> /XObject << ${images.map((id, k) => `/I${k} ${id} 0 R`).join(' ')} >> >>` +
    `${annots.length ? ` /Annots [${annots.map((a) => `${a} 0 R`).join(' ')}]` : ''} >>`));
  pdf.set(pagesId, `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((x) => `${x.pageId} 0 R`).join(' ')}] >>`);

  structure.filter((s) => s.items).forEach((s) => pdf.set(s.id, `<< /Type /StructElem /S /L /P ${docId} 0 R /K [${s.items.map((x) => `${x} 0 R`).join(' ')}] >>`));
  pdf.set(docId, `<< /Type /StructElem /S /Document /P ${treeId} 0 R /K [${structure.map((s) => `${s.id} 0 R`).join(' ')}] >>`);
  const nums = parents.map((marks, n) => `${n} [${marks.map((m) => `${m} 0 R`).join(' ')}]`).join(' ');
  pdf.set(treeId, `<< /Type /StructTreeRoot /K [${docId} 0 R] /ParentTree << /Nums [${nums}] >> /ParentTreeNextKey ${parents.length} >>`);
  const info = pdf.add(`<< /Title ${pdfText(title)} /Producer (Kreator CV) >>`);
  const root = pdf.add(`<< /Type /Catalog /Pages ${pagesId} 0 R /Lang (pl-PL) /MarkInfo << /Marked true >> /StructTreeRoot ${treeId} 0 R ` +
    '/ViewerPreferences << /DisplayDocTitle true >> >>');
  return { blob: pdf.save(root, info), missing: [...missing] };
}
