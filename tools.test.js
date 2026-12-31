'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {capacity, estimate, favorites} = require('./tools.js');
const inspectJpeg = require('./exif.js');

test('free space is a fraction of final capacity', () => {
  const result = capacity({raw:1000,rawMB:25,edits:500,editMB:4,film:13,jobs:20,years:2,copies:3,reserve:20});
  assert.equal(result.job,40);
  assert.equal(result.perCopy,2000);
  assert.equal(result.total,6000);
});
test('cost, fees and profit add up to the price', () => {
  const q = estimate({shoot:8,edit:15,admin:2,expense:500,overhead:80,rate:100,margin:20,fee:3});
  assert.equal(q.price,4000);
  assert.equal(q.cost + q.fees + q.profit, q.price);
  assert.throws(() => estimate({margin:99,fee:1}), RangeError);
});
test('quoted CSV, path removal and duplicate IDs', () => {
  const rows = '\uFEFFNotes,File Name\r\n"one,\ntwo","D:\\folder\\IMG_005-Edit.jpg"\r\nok,/job/img_005.CR3\r\nx,IMG_020.JPEG';
  assert.deepEqual(favorites(rows,{suffix:'-Edit'}),{names:['IMG_005','IMG_020'],duplicates:1,skipped:0,ambiguous:0});
});
test('UTF-8 TSV with extension preservation', () => {
  const result = favorites('Original Filename\tNote\nFête 01.jpg\tprint\nFête 02.jpg\tprint',{keepExtension:true});
  assert.deepEqual(result.names,['Fête 01.jpg','Fête 02.jpg']);
  assert.equal(result.ambiguous,2);
});
test('reports invalid CSV and skips email addresses', () => {
  assert.throws(() => favorites('"one.jpg'));
  assert.throws(() => favorites('Person,Address\ntest,here'));
  assert.equal(favorites('me@example.invalid').skipped,1);
  assert.equal(favorites('').names.length,0);
});
test('conversion retains order and numbers with leading zeroes', () => {
  assert.deepEqual(favorites('001.png,002.png').names,['001','002']);
  assert.deepEqual(favorites('018\n003\n018').names,['018','003']);
});

// Small header-only fixtures. The reader stops before compressed pixel data.
function jpeg(tiff = []) {
  const n = tiff.length + 8;
  const app = tiff.length ? [255,225,n>>8,n&255,69,120,105,102,0,0,...tiff] : [];
  return Uint8Array.from([255,216,...app,255,192,0,11,8,1,0,2,0,1,1,17,0,255,217]).buffer;
}
test('JPEG without EXIF', () => {
  const m = inspectJpeg(jpeg());
  assert.equal(m.width,512);
  assert.equal(m.height,256);
  assert.equal(m.found,false);
});
test('little endian orientation and GPS pointer without coordinates', () => {
  const m = inspectJpeg(jpeg([73,73,42,0,8,0,0,0,2,0,
    18,1,3,0,1,0,0,0,6,0,0,0,
    37,136,4,0,1,0,0,0,38,0,0,0,0,0,0,0]));
  assert.equal(m.gps,true);
  assert.deepEqual(m.fields, {Orientation:'90° clockwise'});
});
test('big endian EXIF subdirectory with a rational and an ISO value', () => {
  const m = inspectJpeg(jpeg([77,77,0,42,0,0,0,8,0,1,
    135,105,0,4,0,0,0,1,0,0,0,26,0,0,0,0,0,2,
    130,157,0,5,0,0,0,1,0,0,0,56,
    136,39,0,3,0,0,0,1,1,144,0,0,0,0,0,0,
    0,0,0,28,0,0,0,10]));
  assert.deepEqual(m.fields, {Aperture:'f/2.8', ISO:'400'});
});
test('truncated TIFF and invalid JPEG fail safely', () => {
  assert.equal(inspectJpeg(jpeg([73,73,42,0,255,255,255,255])).damaged,true);
  assert.throws(() => inspectJpeg(new ArrayBuffer(0)));
  assert.throws(() => inspectJpeg(Uint8Array.from([255,216,255,225,255,255]).buffer));
});
