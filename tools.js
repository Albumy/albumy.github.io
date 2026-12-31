/* Calculation and import functions shared by the browser and the Node test suite. */
'use strict';
const FieldTools = (() => {
  function capacity({jobs, raw, rawMB, edits, editMB, film, years, copies, reserve}) {
    const sources = raw * rawMB / 1000;
    const delivery = edits * editMB / 1000 + film;
    const job = sources + delivery;
    const annual = job * jobs;
    const archive = annual * years;
    const perCopy = archive / (1 - reserve / 100);
    return {sources, delivery, job, annual, archive, perCopy, total: perCopy * copies};
  }

  function estimate({shoot, edit, admin, rate, expense, overhead, margin, fee}) {
    const hours = shoot + edit + admin;
    const labor = hours * rate;
    const cost = labor + expense + overhead;
    if (margin + fee >= 100) throw new RangeError('Margin and payment fees together must stay below 100%.');
    const price = cost / (1 - (margin + fee) / 100);
    return {hours, labor, cost, price, fees: price * fee / 100, profit: price * margin / 100};
  }

  // Parse a single file format at a time, keeping quoted field delimiters intact.
  function table(text, sep) {
    const rows = [];
    let row = [], value = '', quoted = false;
    const add = () => { row.push(value.trim()); value = ''; };
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted && c === '"' && text[i+1] === '"') { value += '"'; i++; }
      else if (c === '"' && (quoted || !value.trim())) quoted = !quoted;
      else if (!quoted && c === sep) add();
      else if (!quoted && c === '\n') { add(); rows.push(row); row = []; }
      else value += c;
    }
    if (quoted) throw new Error('An opening quote is missing its closing quote.');
    add();
    rows.push(row);
    return rows.filter(r => r.some(Boolean));
  }

  function favorites(input, {suffix = '', keepExtension = false} = {}) {
    if (input.length > 2000000) throw new Error('Split the list into files smaller than 2 MB.');
    const text = input.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim();
    const first = text.split('\n', 1)[0];
    const sep = ['\t',';',','].find(s => first.includes(s)) || ',';
    const rows = table(text, sep);
    const header = (rows[0] || []).map(f => f.toLowerCase().replace(/[\s_-]/g, ''));
    const column = header.findIndex(s => /^(original)?(file(name)?|photo(name)?|image(name)?|filenamewithextension|path)$/.test(s));
    if (column >= 0) rows.shift();
    if (column < 0 && rows.some(row => row.length > 1) &&
        rows.flat().filter(Boolean).some(f => !/\.(jpe?g|png|tiff?|heic|dng|webp|cr[23]|nef|arw|orf|raf|rw2|raw|psd|avif)$/i.test(f))) {
      throw new Error('For a multi-column file, add a Filename header or paste just the filenames, one per line.');
    }
    const names = new Map();
    let skipped = 0, duplicates = 0, ambiguous = 0;
    for (const row of rows) {
      for (const entry of column < 0 ? row : [row[column]]) {
        if (!entry) { skipped++; continue; }
        const file = entry.split(/[\\/]/).pop().trim();
        const ext = file.match(/\.(jpe?g|png|tiff?|heic|dng|webp|cr[23]|nef|arw|orf|raf|rw2|raw|psd|avif)$/i)?.[0] || '';
        let stem = file.slice(0, file.length - ext.length);
        if (suffix && stem.endsWith(suffix)) stem = stem.slice(0, -suffix.length);
        if (!stem.trim() || /[@\u0000-\u001f]/.test(stem)) { skipped++; continue; }
        const name = stem + (keepExtension ? ext : '');
        const key = name.toLowerCase();
        if (names.has(key)) { duplicates++; continue; }
        if (/[\s,;"]/.test(name)) ambiguous++;
        names.set(key, name);
      }
    }
    return {names: [...names.values()], skipped, duplicates, ambiguous};
  }

  return {capacity, estimate, favorites};
})();
if (typeof module !== 'undefined') module.exports = FieldTools;
