// Reads the bundled TrueType fonts: which glyph a character has, how wide it is,
// and a smaller copy of the file with only the glyphs a document uses.

export class Ttf {
  constructor(buffer) {
    this.buf = buffer;
    this.v = new DataView(buffer);
    this.tables = {};
    for (let i = 0; i < this.v.getUint16(4); i += 1) {
      const o = 12 + i * 16;
      const tag = String.fromCharCode(...new Uint8Array(buffer, o, 4));
      this.tables[tag] = { at: this.v.getUint32(o + 8), len: this.v.getUint32(o + 12) };
    }
    const t = (tag) => this.tables[tag].at;
    this.upm = this.v.getUint16(t('head') + 18);
    this.bbox = [36, 38, 40, 42].map((o) => this.v.getInt16(t('head') + o));
    this.longLoca = this.v.getInt16(t('head') + 50) === 1;
    this.ascent = this.v.getInt16(t('hhea') + 4);
    this.descent = this.v.getInt16(t('hhea') + 6);
    this.hMetrics = this.v.getUint16(t('hhea') + 34);
    this.count = this.v.getUint16(t('maxp') + 4);
    this.italicAngle = this.v.getInt32(t('post') + 4) / 65536;
    this.weight = this.v.getUint16(t('OS/2') + 4);
    this.capHeight = this.v.getInt16(t('OS/2') + 88) || Math.round(this.upm * 0.66);
    this.readCmap();
  }

  readCmap() {
    const { v } = this;
    const base = this.tables.cmap.at;
    this.map = new Map();
    let best = null;
    for (let i = 0; i < v.getUint16(base + 2); i += 1) {
      const at = base + v.getUint32(base + 4 + i * 8 + 4);
      const format = v.getUint16(at);
      if (format === 12 || (format === 4 && !best)) best = { at, format };
      if (format === 12) break;
    }
    const { at, format } = best;
    if (format === 12) {
      for (let i = 0; i < v.getUint32(at + 12); i += 1) {
        const g = at + 16 + i * 12;
        const from = v.getUint32(g);
        for (let c = from; c <= v.getUint32(g + 4); c += 1) this.map.set(c, v.getUint32(g + 8) + c - from);
      }
      return;
    }
    const n = v.getUint16(at + 6) / 2;
    const ends = at + 14;
    const starts = ends + n * 2 + 2;
    const deltas = starts + n * 2;
    const offsets = deltas + n * 2;
    for (let i = 0; i < n; i += 1) {
      const start = v.getUint16(starts + i * 2);
      const end = v.getUint16(ends + i * 2);
      const delta = v.getUint16(deltas + i * 2);
      const off = v.getUint16(offsets + i * 2);
      for (let c = start; c <= end && c !== 0xffff; c += 1) {
        let g = c;
        if (off) g = v.getUint16(offsets + i * 2 + off + (c - start) * 2);
        if (g || !off) g = (g + delta) & 0xffff;
        if (g) this.map.set(c, g);
      }
    }
  }

  glyph(codePoint) {
    return this.map.get(codePoint) || 0;
  }

  // advance width in 1/1000 of the font size
  width(gid) {
    const i = Math.min(gid, this.hMetrics - 1);
    return (this.v.getUint16(this.tables.hmtx.at + i * 4) * 1000) / this.upm;
  }

  outline(gid) {
    const { at } = this.tables.loca;
    const pos = (g) => (this.longLoca ? this.v.getUint32(at + g * 4) : this.v.getUint16(at + g * 2) * 2);
    const from = pos(gid);
    return new Uint8Array(this.buf, this.tables.glyf.at + from, pos(gid + 1) - from);
  }

  // Glyph numbers stay the same; unused glyphs just become empty.
  subset(gids) {
    const keep = new Set([0, ...gids]);
    [...keep].forEach((g) => this.addParts(g, keep));
    const loca = new Uint8Array((this.count + 1) * 4);
    const lv = new DataView(loca.buffer);
    const parts = [];
    let size = 0;
    for (let g = 0; g < this.count; g += 1) {
      lv.setUint32(g * 4, size);
      if (keep.has(g)) {
        const data = this.outline(g);
        parts.push([size, data]);
        size += (data.length + 3) & ~3;
      }
    }
    lv.setUint32(this.count * 4, size);
    const glyf = new Uint8Array(size);
    parts.forEach(([o, data]) => glyf.set(data, o));

    const raw = (tag) => new Uint8Array(this.buf.slice(this.tables[tag].at, this.tables[tag].at + this.tables[tag].len));
    const head = raw('head');
    new DataView(head.buffer).setInt16(50, 1); // long loca
    return build({ cmap: raw('cmap'), glyf, head, hhea: raw('hhea'), hmtx: raw('hmtx'), loca, maxp: raw('maxp') });
  }

  // accented letters are often built from other glyphs
  addParts(gid, keep) {
    const d = this.outline(gid);
    if (d.length < 10) return;
    const v = new DataView(d.buffer, d.byteOffset, d.length);
    if (v.getInt16(0) >= 0) return;
    let o = 10;
    let flags;
    do {
      flags = v.getUint16(o);
      const part = v.getUint16(o + 2);
      if (!keep.has(part)) {
        keep.add(part);
        this.addParts(part, keep);
      }
      o += 4 + (flags & 1 ? 4 : 2) + (flags & 8 ? 2 : flags & 0x40 ? 4 : flags & 0x80 ? 8 : 0);
    } while (flags & 0x20);
  }
}

function build(tables) {
  const tags = Object.keys(tables).sort();
  const n = tags.length;
  let size = 12 + n * 16;
  tags.forEach((t) => { size += (tables[t].length + 3) & ~3; });
  const out = new Uint8Array(size);
  const v = new DataView(out.buffer);
  const pow = Math.floor(Math.log2(n));
  v.setUint32(0, 0x00010000);
  v.setUint16(4, n);
  v.setUint16(6, 16 * 2 ** pow);
  v.setUint16(8, pow);
  v.setUint16(10, n * 16 - 16 * 2 ** pow);
  let at = 12 + n * 16;
  tags.forEach((tag, i) => {
    const data = tables[tag];
    out.set(data, at);
    const padded = (data.length + 3) & ~3;
    let sum = 0;
    for (let k = 0; k < padded; k += 4) sum = (sum + v.getUint32(at + k)) >>> 0;
    const o = 12 + i * 16;
    [...tag].forEach((c, k) => { out[o + k] = c.charCodeAt(0); });
    v.setUint32(o + 4, sum);
    v.setUint32(o + 8, at);
    v.setUint32(o + 12, data.length);
    at += padded;
  });
  return out;
}
