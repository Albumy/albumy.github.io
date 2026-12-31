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

const {film, schedule, crop} = require('./tools.js');
test('export includes audio and converts bits to bytes', () => {
  const r = film({minutes:10,seconds:0,video:40,audio:320,speed:20,slack:15});
  assert.equal(r.gb,3.024);
  assert.ok(Math.abs(r.total-1391.04)<1e-6);
});
test('a finished file overrides the estimated bitrate', () => {
  const r = film({knownGB:3,speed:20,slack:15});
  assert.equal(r.ideal,1200);
  assert.equal(r.total,1380);
  assert.throws(() => film({minutes:0,seconds:0}));
});
test('skip blank lines and gather once before the first group', () => {
  const r = schedule({groups:'One\n \nTwo\nThree',start:'11:52',gather:5,perGroup:3,available:12});
  assert.equal(r.rows[0].at,'11:57 AM');
  assert.equal(r.rows[1].at,'12:00 PM');
  assert.equal(r.end,'12:06 PM');
  assert.equal(r.left,-2);
});
test('a group list can cross midnight', () => {
  const r = schedule({groups:'One',start:'23:58',gather:0,perGroup:2,available:2});
  assert.equal(r.end,'12:00 AM (+1d)');
  assert.equal(r.left,0);
  assert.throws(() => schedule({groups:'   '}));
});
test('an 8 by 10 trims 500 pixels off each side of a 6000 by 4000 photo', () => {
  const r = crop({width:6000,height:4000,sides:[8,10],flip:false,position:50});
  assert.deepEqual([r.x,r.y,r.w,r.h,r.ppi],[500,0,5000,4000,500]);
});
test('paper follows the orientation of a portrait unless rotated', () => {
  const opts = {width:4000,height:6000,sides:[12,8],flip:false,position:0};
  assert.equal(crop(opts).loss,0);
  const r = crop({...opts,flip:true,position:100});
  assert.equal(r.y+r.h,opts.height);
  assert.equal(r.paperW,12);
});
