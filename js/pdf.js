/*
 * Writes the finished pages as a PDF: real text with embedded fonts, no picture of the page.
 * Every letter is placed where the browser put it, so the file matches the preview.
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
        run = { block, style, y, chars: [] };
        runs.push(run);
      }
      const shown = style.upper ? ch.toLocaleUpperCase('pl') : ch;
      run.chars.push({ ch: [...shown].length === 1 ? shown : ch, x, end: x + r.width });
    }
  }
  return runs;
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

// The photo exactly as it is cropped on the page, at print resolution.
async function photoJpeg(img) {
  await img.decode();
  const box = img.getBoundingClientRect();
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

    for (const img of sheet.querySelectorAll('img')) {
      const r = img.getBoundingClientRect();
      const jpg = await photoJpeg(img);
      const id = await pdf.stream(`/Type /XObject /Subtype /Image /Width ${jpg.w} /Height ${jpg.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode`, jpg.bytes, false);
      begin(img, 'Figure');
      ops += `q ${num(r.width * PT)} 0 0 ${num(r.height * PT)} ${num((r.left - origin.left) * PT)} ${num(H - (r.bottom - origin.top) * PT)} cm /I${images.length} Do Q\n`;
      images.push(id);
    }

    for (const run of readRuns(sheet)) {
      const { style } = run;
      begin(run.block || sheet, run.block ? run.block.dataset.tag : 'P');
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
