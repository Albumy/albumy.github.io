'use strict';
const byId = id => document.getElementById(id);
const tool = document.body.dataset.tool;
const set = (id, value) => { byId(id).textContent = value; };
const number = n => n.toLocaleString('en-US', {maximumFractionDigits: 2});
const usd = n => n.toLocaleString('en-US', {style: 'currency', currency: 'USD'});
function size(gb) {
  if (gb >= 1000) return number(gb/1000) + ' TB';
  if (gb > 0 && gb < 1) return number(gb*1000) + ' MB';
  return number(gb) + ' GB';
}
const printButton = document.querySelector('[data-print]');
if (printButton) printButton.addEventListener('click', () => window.print());

function outputActions(el, getFileText, filename) {
  byId('copy').onclick = async () => {
    let copied = false;
    try { await navigator.clipboard.writeText(el.value); copied = true; }
    catch {
      el.select();
      try { copied = document.execCommand('copy'); } catch { /* Leave text selected. */ }
    }
    set('feedback', copied ? 'Copied.' : 'Text selected. Use your device’s Copy command.');
  };
  byId('download').onclick = () => {
    const url = URL.createObjectURL(new Blob([getFileText()], {type:'text/plain;charset=utf-8'}));
    const link = document.createElement('a');
    link.download = filename;
    link.href = url;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  };
}

if (byId('calc')) {
  const form = byId('calc');
  function render() {
    try {
      if (!form.checkValidity()) throw new Error('Check the numbers in the highlighted boxes.');
      const args = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, Number(v)]));
      if (tool === 'space') {
        const {total, ...items} = FieldTools.capacity(args);
        set('total', size(total));
        for (const [k, v] of Object.entries(items)) set(k, size(v));
        set('status', args.copies === 1 ? 'With one copy, you won’t have a backup.' :
          number(args.copies) + ' copies, each with ' + number(args.reserve) + '% free. Round up to the next drive size.');
      } else {
        const {price, hours, ...items} = FieldTools.estimate(args);
        set('total', usd(price));
        set('hours', number(hours) + ' h');
        for (const [k, v] of Object.entries(items)) set(k, usd(v));
        set('status', 'This includes your pay and the percentage fee. Add any flat fees to your costs. Taxes and discounts are separate.');
      }
    } catch (error) {
      set('total', 'Check inputs');
      document.querySelectorAll('dd').forEach(el => el.textContent = '…');
      set('status', error.message);
    }
  }
  form.onsubmit = event => event.preventDefault();
  form.oninput = render;
  form.onreset = () => setTimeout(render, 0);
  render();
}

if (tool === 'picks') {
  const input = byId('list'), output = byId('output'), fileInput = byId('picks-file');
  let names = [], read = 0;
  function convert(error = '') {
    names = [];
    set('feedback', '');
    try {
      if (error) throw new Error(error);
      const result = FieldTools.favorites(input.value, {
        suffix: byId('suffix').value, keepExtension: byId('ext').checked
      });
      names = result.names;
      const notes = [];
      if (result.duplicates) notes.push('Removed ' + result.duplicates + (result.duplicates === 1 ? ' duplicate.' : ' duplicates.'));
      if (result.skipped) notes.push('Skipped ' + result.skipped + (result.skipped === 1 ? ' entry.' : ' entries.'));
      if (result.ambiguous) notes.push('Check names with spaces or punctuation individually.');
      set('status', notes.join(' ') || (names.length ? 'Compare the count with the gallery before you edit.' : 'Your search will show up here once you add the filenames.'));
    } catch (err) { set('status', err.message); }
    set('total', number(names.length));
    output.value = names.join(' ');
    byId('copy').disabled = byId('download').disabled = names.length === 0;
  }
  fileInput.onchange = async () => {
    const file = fileInput.files[0];
    if (!file) return;
    const id = ++read;
    input.value = '';
    if (file.size > 2000000) return convert('Choose a text file smaller than 2 MB.');
    try {
      const text = await file.text();
      if (id !== read) return;
      if (text.includes('\0')) return convert('Use a UTF-8 text export.');
      input.value = text;
      convert();
    } catch { if (id === read) convert('Could not open the list. Paste the filenames instead.'); }
  };
  input.oninput = () => { read++; fileInput.value = ''; convert(); };
  byId('suffix').oninput = byId('ext').onchange = () => convert();
  const replace = (text, suffix) => {
    read++;
    input.value = text;
    fileInput.value = '';
    byId('suffix').value = suffix;
    byId('ext').checked = false;
    convert();
  };
  byId('sample').onclick = () => replace('Filename,Collection\nDSC_1022-Edit.jpg,First look\nDSC_1157-Edit.jpg,Ceremony\nDSC_1022-Edit.jpg,Prints\nDSC_1235-Edit.jpg,Portraits','-Edit');
  byId('clear').onclick = () => replace('', '');
  outputActions(output, () => names.join('\n') + '\n', 'favorites.txt');
  convert();
}

if (tool === 'check') {
  const key = 'albumy.fieldkit.delivery.v1';
  const tasks = Array.from(document.querySelectorAll('.phase input'));
  function progress() {
    const count = tasks.filter(el => el.checked).length;
    set('score', count + ' of ' + tasks.length + ' complete');
    document.querySelector('progress').value = count;
    try {
      localStorage.setItem(key, JSON.stringify(tasks.map(el => el.checked)));
      set('storage-info', 'Your checkmarks are saved here. Print a copy or save a PDF before the next wedding.');
    } catch { set('storage-info', 'Your browser can’t save this list. Save a PDF before closing.'); }
  }
  let saved;
  try { saved = JSON.parse(localStorage.getItem(key)); } catch { saved = null; }
  tasks.forEach((el, i) => {
    el.checked = Array.isArray(saved) && saved[i] === true;
    el.onchange = progress;
  });
  byId('reset').onclick = () => {
    if (tasks.some(el => el.checked) && !confirm('Clear the checkmarks for this job?')) return;
    tasks.forEach(el => el.checked = false);
    progress();
  };
  progress();
}

if (tool === 'studio') {
  const drafts = [
    "Subject: Your wedding at [venue]\n\nHey [names],\n\nThanks for reaching out! What time is the ceremony, and do you want me there through the end of the night or just the first part of the reception?\n\nThat’ll help me figure out how many hours you actually need. I’ll send you a quote from there.\n\n[your name]",
    "Subject: Quick check on family photos\n\nHey [names],\n\nI have us meeting at [spot] at [time] for family photos. Is there anyone you’d like me to photograph first so they can head to the reception a little earlier?\n\nAlso, who on each side can help me round everyone up?\n\n[your name]",
    "Subject: Your wedding photos are ready!\n\nHey [names],\n\nI’m excited for you two to see these!\n\n[gallery link]\n\n[how to download the full gallery]\n\nCan you let me know once you’ve saved the photos? The gallery stays up until [date]. If you have any trouble with the download, just reply here.\n\n[your name]"
];
  const message = byId('message');
  const choose = byId('template');
  choose.onchange = () => {
    message.value = drafts[choose.selectedIndex];
    set('feedback', '');
  };
  choose.onchange();
  message.oninput = () => {
    drafts[choose.selectedIndex] = message.value;
    set('feedback', '');
  };
  outputActions(message, () => message.value, 'studio-message.txt');
}

if (tool === 'exif') {
  const photo = byId('photo'), drop = byId('drop'), fields = byId('fields');
  let current = 0;
  function row(key, value) {
    const pair = document.createElement('div');
    for (const [tag, text] of [['dt', key], ['dd', value]]) {
      const node = document.createElement(tag);
      node.textContent = text;
      pair.append(node);
    }
    fields.append(pair);
  }
  async function show(file) {
    const id = ++current;
    fields.replaceChildren();
    set('status', '');
    set('filename', file ? file.name : '');
    set('photo-title', file ? 'Reading file…' : 'Waiting for a JPEG');
    if (!file) return;
    try {
      if (file.size > 50000000) throw new Error('Choose a JPEG up to 50 MB.');
      const data = await file.arrayBuffer();
      if (id !== current) return;
      const meta = inspectJpeg(data);
      set('photo-title', meta.width + ' × ' + meta.height + ' px');
      row('File size', number(file.size/1000) + ' KB');
      for (const entry of Object.entries(meta.fields)) row(...entry);
      row('GPS tag', meta.gps ? 'Present, coordinates hidden' : meta.damaged ? 'Unknown' : 'Not detected in EXIF');
      set('status', meta.damaged ? 'Incomplete metadata. Check the original in your editor.' :
        !meta.found ? 'This JPEG has no EXIF data. Some editors remove it when you export.' :
        meta.gps ? 'Check the location settings in your editor before you share this one.' : 'This only checks EXIF. Other metadata can still include a location.');
    } catch (error) {
      if (id !== current) return;
      set('photo-title', 'Could not read photo');
      set('status', error.message);
    }
  }
  photo.onchange = () => show(photo.files[0]);
  drop.ondragover = event => { event.preventDefault(); drop.classList.add('over'); };
  drop.ondragleave = () => drop.classList.remove('over');
  drop.ondrop = event => {
    event.preventDefault();
    drop.classList.remove('over');
    photo.value = '';
    show(event.dataTransfer.files[0]);
  };
  byId('clear').onclick = () => { photo.value = ''; show(); };
}

const value = id => Number(byId(id).value);
function toggleFields(id, show) {
  const node = byId(id);
  node.hidden = !show;
  node.querySelectorAll('input').forEach(el => el.disabled = !show);
}
function missing(id) {
  return !byId(id).checkValidity();
}
function onForm(form, callback) {
  form.onsubmit = e => e.preventDefault();
  form.oninput = () => callback();
  form.onreset = () => setTimeout(() => callback(true), 0);
  callback();
}

if (tool === 'film') {
  const duration = seconds => {
    const n = Math.ceil(seconds);
    if (n < 60) return n + ' sec';
    if (n >= 3600) {
      const m = Math.ceil(seconds/60);
      return Math.floor(m/60) + ' h' + (m%60 ? ' ' + m%60 + ' min' : '');
    }
    return Math.floor(n/60) + ' min' + (n%60 ? ' ' + n%60 + ' sec' : '');
  };
  onForm(byId('film-form'), () => {
    const known = byId('known').checked;
    toggleFields('file-size',known);
    toggleFields('estimate-size',!known);
    try {
      if (missing('film-form')) throw new Error('Check the highlighted boxes. Enter a speed above zero and use 0 to 59 for extra seconds.');
      const result = FieldTools.film({
        knownGB: known ? value('knownGB') : null, minutes:value('minutes'), seconds:value('seconds'),
        speed:value('speed'), video:value('video'), audio:value('audio'), slack:value('slack')
      });
      set('total',duration(result.total));
      set('fileGB',size(result.gb));
      set('ideal',duration(result.ideal));
      set('extra',duration(result.extra));
      set('status',known ? 'This starts when you begin uploading the finished file.' : 'This uses your average bitrate. If your editor shows a file size, try that too.');
    } catch (e) {
      set('total','Check the numbers');
      ['fileGB','ideal','extra'].forEach(key=>set(key,'…'));
      set('status',e.message);
    }
  });
}

if (tool === 'family') {
  const groupBox = byId('groups'), textarea = byId('copytext'), schedule = byId('times');
  const example = groupBox.defaultValue;
  outputActions(textarea, () => textarea.value, 'family-photos.txt');
  function update() {
    schedule.replaceChildren();
    set('feedback','');
    try {
      if (['start','perGroup','gather','window'].some(missing)) throw new Error('Check the start time and minutes in each box.');
      const plan = FieldTools.schedule({groups:groupBox.value,start:byId('start').value,
        perGroup:value('perGroup'),gather:value('gather'),available:value('window')});
      set('total',plan.end);
      set('minutesNeeded',plan.needed+' min');
      set('count',plan.rows.length);
      const left = Math.abs(plan.left);
      const mins = left+(left===1?' minute':' minutes');
      set('status',plan.left === 0 ? 'That fills the time you have. Leave a little room in case someone’s missing.' :
        plan.left < 0 ? 'You’re ' + mins + ' over. Move a group to the reception or ask for more time.' :
        'You have ' + mins + ' to spare.');
      const note = 'Meet at '+plan.start+'. Finish around '+plan.end+'.';
      set('start-note',note);
      const lines = ['Family photos',note,''];
      for (const row of plan.rows) {
        const li = document.createElement('li');
        const at = document.createElement('time'), text = document.createElement('span');
        at.textContent = row.at;
        text.textContent = row.label;
        li.append(at,text);
        schedule.append(li);
        lines.push(row.at+'   '+row.label);
      }
      textarea.value = lines.join('\n');
    } catch (error) {
      set('total','…'); set('minutesNeeded','…'); set('count','…');
      set('status',error.message); set('start-note',error.message);
      textarea.value = '';
    }
    byId('copy').disabled = byId('download').disabled = printButton.disabled = !textarea.value;
  }
  const replace = text => {
    if (groupBox.value.trim() && groupBox.value !== example && !confirm('Replace the current family list?')) return;
    groupBox.value = text; update(); groupBox.focus();
  };
  byId('clear').onclick = () => replace('');
  byId('sample').onclick = () => replace(example);
  document.querySelectorAll('.panel input,.panel textarea').forEach(input=>input.oninput=update);
  update();
}

if (tool === 'print') {
  const picker = byId('image'), canvas = byId('preview'), ctx = canvas.getContext('2d');
  const offset = byId('offset');
  let photo = null, cycle = 0;
  function clearImage() {
    cycle++;
    picker.value = '';
    if (photo) photo.close();
    photo = null;
    byId('width').readOnly = byId('height').readOnly = false;
    set('image-note','');
  }

  function draw(width,height,r) {
    const f = Math.min(816/width,506/height);
    const w = width*f, h = height*f, x = (840-w)/2, y = (530-h)/2;
    const left = x+r.x*f, top = y+r.y*f;
    ctx.save();
    ctx.fillStyle = '#6c826d';
    ctx.fillRect(x,y,w,h);
    if (photo) ctx.drawImage(photo,x,y,w,h);
    else {
      ctx.strokeStyle = '#93a890';
      ctx.lineWidth = 1;
      for (let i=1; i<12; i++) {
        ctx.beginPath();
        ctx.moveTo(x+w*i/12,y); ctx.lineTo(x+w*i/12,y+h);
        ctx.moveTo(x,y+h*i/12); ctx.lineTo(x+w,y+h*i/12);
        ctx.stroke();
      }
    }
    ctx.fillStyle = 'rgba(5,13,10,.72)';
    ctx.beginPath();
    ctx.rect(x,y,w,h);
    ctx.rect(left,top,r.w*f,r.h*f);
    ctx.fill('evenodd');
    ctx.strokeStyle = '#def699';
    ctx.lineWidth = 4;
    ctx.strokeRect(left,top,r.w*f,r.h*f);
    ctx.restore();
  }
  function render(reset) {
    if (reset) clearImage();
    const custom = byId('paper').value === 'custom';
    toggleFields('custom',custom);
    const width = value('width'), height = value('height');
    ctx.clearRect(0,0,canvas.width,canvas.height);
    if (missing('print-form')) {
      set('total','Check the dimensions');
      set('status','Use positive numbers for the print size and whole numbers for the pixels.');
      set('direction','');
      ['kept','ppi','loss'].forEach(id=>set(id,'…'));
      return;
    }
    const sides = custom ? [value('sideA'),value('sideB')] : byId('paper').value.split(',').map(Number);
    const r = FieldTools.crop({width,height,sides,flip:byId('flip').checked,position:value('offset')});
    const fit = r.loss < 1e-8, horizontal = width-r.w > .000001;
    const amount = horizontal ? width-r.w : height-r.h;
    const trim = horizontal ? r.x : r.y;
    offset.disabled = byId('center').disabled = fit;
    set('direction',fit ? 'The paper and photo have the same shape.' :
      horizontal ? 'Slide left or right to choose what stays in the print.' : 'Slide left for the top of the photo or right for the bottom.');
    set('total',fit ? 'The whole photo fits' : number(r.paperW)+' × '+number(r.paperH)+' in');
    set('kept',number(Math.round(r.w))+' × '+number(Math.round(r.h))+' px');
    set('ppi',number(Math.round(r.ppi*10)/10)+' ppi');
    set('loss',number(r.loss)+'%');
    set('status',fit ? 'Nothing needs to come off the edges.' :
      'This cuts about '+number(Math.round(trim))+' px from the '+(horizontal?'left':'top')+' and '+
      number(Math.round(amount-trim))+' px from the '+(horizontal?'right.':'bottom.'));
    draw(width,height,r);
  }
  byId('center').onclick = () => { offset.value = 50; render(); };
  picker.onchange = async () => {
    const file = picker.files[0];
    clearImage();
    const ticket = cycle;
    render();
    if (!file) return;
    if (file.size > 50000000 || file.type !== 'image/jpeg') {
      set('image-note','Choose a JPEG up to 50 MB or enter its dimensions below.');
      return;
    }
    try {
      set('image-note','Opening the photo here…');
      const bitmap = await createImageBitmap(file,{imageOrientation:'from-image'});
      if (ticket !== cycle) { bitmap.close(); return; }
      photo = bitmap;
      byId('width').value=bitmap.width;
      byId('height').value=bitmap.height;
      byId('width').readOnly=byId('height').readOnly=true;
      set('image-note','Showing your photo. Reset to clear it and type in another size.');
      render();
    } catch {
      if (ticket === cycle) set('image-note','Couldn’t open that JPEG. You can still type in the dimensions.');
    }
  };
  onForm(byId('print-form'),render);
}
