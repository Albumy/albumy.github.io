/* Read a bounded subset of EXIF. Offsets are always relative to the current TIFF block. */
'use strict';
function inspectJpeg(buffer) {
  const input = new DataView(buffer);
  const length = input.byteLength;
  if (length < 4 || input.getUint16(0) !== 0xffd8) throw new Error('Choose a JPEG image. RAW, PNG and HEIC files are unsupported.');
  let offset = 2, width, height, found = false, damaged = false;
  const fields = {};
  let gps = false;
  function readTiff(tiff) {
    const size = tiff.byteLength;
    const order = tiff.getUint16(0);
    if (![0x4949, 0x4d4d].includes(order)) throw new Error('Invalid byte order');
    const le = order === 0x4949;
    const u16 = i => tiff.getUint16(i, le);
    const u32 = i => tiff.getUint32(i, le);
    if (u16(2) !== 42) throw new Error('Invalid TIFF');
    function directory(start) {
      const count = u16(start);
      if (start < 8 || start + 2 + count * 12 > size) throw new Error('Invalid directory');
      const entries = new Map();
      for (let n = 0; n < count; n++) {
        const p = start + 2 + n * 12;
        entries.set(u16(p), p + 2);
      }
      return entries;
    }
    function get(dir, tag) {
      const entry = dir.get(tag);
      if (entry === undefined) return;
      const type = u16(entry);
      const count = u32(entry+2);
      const unit = {1:1, 2:1, 3:2, 4:4, 5:8}[type];
      if (!unit || !count || count > 4096) return;
      const pos = count * unit <= 4 ? entry+6 : u32(entry+6);
      if (pos + count * unit > size) { damaged = true; return; }
      if (type === 2) {
        let s = '';
        for (let i = 0; i < Math.min(count, 140); i++) {
          const c = tiff.getUint8(pos+i);
          if (!c) break;
          if (c >= 32 && c < 127) s += String.fromCharCode(c);
        }
        return s.trim();
      }
      if (type === 5) return u32(pos+4) ? u32(pos) / u32(pos+4) : undefined;
      if (type === 3) return u16(pos);
      if (type === 4) return u32(pos);
      return tiff.getUint8(pos);
    }
    const main = directory(u32(4));
    gps = gps || main.has(0x8825);
    const set = (label, value) => {
      if (typeof value === 'string' && value) fields[label] = value;
    };
    set('Camera maker', get(main, 0x010f));
    set('Camera model', get(main, 0x0110));
    const orient = get(main, 0x0112);
    if (Number.isInteger(orient)) set('Orientation', ['','Upright','Mirrored','180°','Flipped','Transposed','90° clockwise','Transverse','90° counterclockwise'][orient]);
    const exifOffset = get(main, 0x8769);
    if (!Number.isInteger(exifOffset)) return;
    const detail = directory(exifOffset);
    set('Lens', get(detail, 0xa434));
    set('Captured', get(detail, 0x9003));
    const numeric = key => {
      const v = get(detail, key);
      return Number.isFinite(v) && v > 0 ? v : undefined;
    };
    const exposure = numeric(0x829a), aperture = numeric(0x829d), mm = numeric(0x920a);
    if (exposure) set('Shutter', exposure < 0.5 ? '1/' + Math.round(1/exposure) + ' s' : +exposure.toFixed(3) + ' s');
    if (aperture) set('Aperture', 'f/' + +aperture.toFixed(2));
    if (mm) set('Focal length', +mm.toFixed(2) + ' mm');
    if (numeric(0x8827)) set('ISO', String(numeric(0x8827)));
  }
  while (offset < length) {
    if (input.getUint8(offset) !== 255) { damaged = true; break; }
    while (offset < length && input.getUint8(offset) === 255) offset++;
    if (offset >= length) { damaged = true; break; }
    const marker = input.getUint8(offset++);
    if (marker === 0xda || marker === 0xd9) break;
    if (marker === 1 || (marker >= 0xd0 && marker <= 0xd8)) continue;
    if (offset + 2 > length) { damaged = true; break; }
    const len = input.getUint16(offset);
    if (len < 2 || offset+len > length) { damaged = true; break; }
    const start = offset+2;
    if ([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(marker) && len >= 8) {
      height = input.getUint16(start+1);
      width = input.getUint16(start+3);
    }
    if (marker === 0xe1 && len >= 8 && input.getUint32(start) === 0x45786966 && input.getUint16(start+4) === 0) {
      found = true;
      try { readTiff(new DataView(buffer, start+6, len-8)); } catch { damaged = true; }
    }
    offset += len;
  }
  if (!width || !height) throw new Error('No readable JPEG frame. Try a complete JPEG export.');
  return {width, height, found, damaged, gps, fields};
}
if (typeof module !== 'undefined') module.exports = inspectJpeg;
