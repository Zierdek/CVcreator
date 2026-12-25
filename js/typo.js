// Polish typography, applied when text is drawn; the form keeps what was typed there.

const NBSP = '\u00a0';
const UNITS =
  '(?:tys|mln|mld|zł|gr|PLN|EUR|USD|%|proc|osób|osoby|os|lat|lata|roku|r|m|km|kg|g|t|m²|ha|szt|godz|h|min|dni|pkt|l)';

/*
 * Every rule swaps characters one for one, so positions in the text (and with them the
 * cursor while typing in the preview) do not move.
 */
export function typo(input) {
  let t = String(input ?? '');
  if (!t) return t;

  // quotes: „ ” (also when pasted as " " or “ ”)
  t = t.replace(/["“”„]/g, (q, i) => {
    if (q === '„') return q;
    const before = i === 0 ? ' ' : t[i - 1];
    return /[\s([{–—\-/]/.test(before) && /\S/.test(t[i + 1] || '') ? '„' : '”';
  });
  t = t.replace(/(\p{L})'(?=\p{L})/gu, '$1’');

  // dashes: " - " between words, and ranges of years or dates
  t = t.replace(/(\s)-(?=\s)/g, '$1–');
  t = t.replace(/((?:^|[^\d.])(?:\d{2}\.)?(?:19|20)\d{2})-(?=(?:\d{2}\.)?(?:19|20)\d{2}(?!\d))/g, '$1–');

  // no single-letter word at the end of a line
  t = t.replace(/(^|[\s(„–])([wzioauWZIOAU]) (?=\S)/g, `$1$2${NBSP}`);
  t = t.replace(/(\u00a0)([wzioauWZIOAU]) (?=\S)/g, `$1$2${NBSP}`);

  // things that belong together: 120 tys. zł, 10 000, +48 600 100 200, 2022 r., sp. z o.o., ds. zakupów
  t = t.replace(/(\d) (?=\d{3}(?!\d))/g, `$1${NBSP}`);
  t = t.replace(new RegExp(`(\\d) (?=${UNITS}(?![\\p{L}\\d]))`, 'gu'), `$1${NBSP}`);
  t = t.replace(/((?:^|[\s(\u00a0])\d{1,3}) (?=\p{Ll})/gu, `$1${NBSP}`); // a short number stays with what it counts
  t = t.replace(/\b(tys|mln|mld)\. (?=zł|PLN|EUR|USD|osób|szt)/g, `$1.${NBSP}`);
  t = t.replace(/(^|[\s(\u00a0])(ds|ul|al|pl|os|nr|kat|św|im|ok|dr|mgr|inż|prof|tel|ur|pow|woj|gm|np|tzw|m\.in)(\.?) (?=\S)/giu,
    (all, a, w, dot) => (dot || /^(nr|dr|mgr)$/i.test(w) ? `${a}${w}${dot}${NBSP}` : all));
  t = t.replace(/\bsp\. ?z[ \u00a0]o\.[ ]?o\./gi, (m) => m.replace(/ /g, NBSP));
  // the dash stays with the word before it
  t = t.replace(/ (?=– )/g, NBSP);
  return t;
}

// Back from the preview to plain text.
export const untypo = (s) => String(s ?? '').replace(/\u00a0/g, ' ').replace(/[\r\n\u200b]+/g, ' ');

// "e-commerce", "e-mail": a short first part must not be left alone at the end of a line.
export const NO_BREAK = /(^|[^\p{L}\d-])(\p{L}{1,2}-\p{L}+)/gu;
