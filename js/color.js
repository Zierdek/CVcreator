// One accent colour in, every colour a template needs out. All of them are solid, because the
// PDF writer does not draw see-through ones.

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const hex = (c) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
export const isColor = (c) => /^#[0-9a-f]{6}$/i.test(c);

// Part of the way (0 to 1) from one colour to another.
export const mix = (from, to, part) => { const b = rgb(to); return hex(rgb(from).map((v, i) => v + (b[i] - v) * part)); };

const light = (c) => {
  const [r, g, b] = rgb(c).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
/** How well two colours stand apart, from 1 to 21; body text needs 4.5. */
export const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

// Move a colour towards another one, in small steps, until it can be read on the background.
function readable(color, towards, on, need) {
  let part = 0;
  while (part < 1 && contrast(mix(color, towards, part), on) < need) part += 0.04;
  return mix(color, towards, Math.min(1, part));
}

export function palette(accent) {
  const on = contrast('#ffffff', accent) >= contrast('#000000', accent) ? '#ffffff' : '#000000';
  const tint = readable(mix('#ffffff', accent, 0.15), accent, '#ffffff', 1.17); // a light accent needs more of itself
  const wash = readable(mix('#ffffff', accent, 0.1), accent, '#ffffff', 1.15); // white cards still show on it
  return {
    accent,
    ink: readable(accent, '#000000', '#ffffff', 4.5), // the accent as a text colour
    on, // text on the accent
    'on-soft': readable(mix(accent, on, 0.74), on, accent, 4.5),
    'on-ghost': readable(mix(accent, on, 0.5), on, accent, 3.2),
    'on-rule': mix(accent, on, 0.35),
    'on-hover': mix(accent, on, 0.16),
    pale: mix('#ffffff', accent, 0.42), // lines
    tint, // a light column or box
    'tint-ink': readable(accent, '#000000', tint, 4.5),
    'tint-ghost': readable('#a0a0a0', '#000000', tint, 3),
    'tint-hover': mix(tint, accent, 0.12),
    wash, // a barely coloured page
    'wash-ghost': readable('#a0a0a0', '#000000', wash, 2.6),
  };
}
