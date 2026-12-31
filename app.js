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
      if (!form.checkValidity()) throw new Error('Enter a valid value for each highlighted field.');
      const args = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, Number(v)]));
      if (tool === 'space') {
        const {total, ...items} = FieldTools.capacity(args);
        set('total', size(total));
        for (const [k, v] of Object.entries(items)) set(k, size(v));
        set('status', args.copies === 1 ? 'One copy leaves you without a backup.' :
          number(args.copies) + ' copies, each with ' + number(args.reserve) + '% free. Round up when buying drives.');
      } else {
        const {price, hours, ...items} = FieldTools.estimate(args);
        set('total', usd(price));
        set('hours', number(hours) + ' h');
        for (const [k, v] of Object.entries(items)) set(k, usd(v));
        set('status', 'Costs divided by the share left after fees and margin. Excludes taxes, fixed processing fees and discounts.');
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
      set('status', names.length || input.value ? result.duplicates + ' duplicates removed. ' +
        result.skipped + ' entries skipped.' + (result.ambiguous ? ' Review ' + result.ambiguous +
        ' filenames with spaces or separators individually.' : '') : 'Add filenames to get started.');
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
      set('storage-info', 'Saved in this browser. Save a PDF before starting a new job.');
    } catch { set('storage-info', 'Browser storage unavailable. Save a PDF before closing.'); }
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
  const templates = [
    'Subject: Photographing your wedding at [venue]\n\nHi [names],\n\nThank you for sharing your plans for [date]. Which parts of the day would you most like me to document? If you send your ceremony time and the locations you have in mind, I can suggest a coverage window and put together a quote.\n\nWould [time one] or [time two] work for a quick call?\n\n[studio]',
    'Subject: Final photo timeline for [date]\n\nHi [names],\n\nI have coverage starting at [time and location] and ending at [time]. We’ve set aside [window] for family photos at [meeting spot]. Please send any final group changes and the name of someone who can gather everyone.\n\nIf the weather turns, we’ll meet at [backup location]. Is there anything else I should plan around?\n\n[studio]',
    'Subject: Your wedding gallery is ready\n\nHi [names],\n\nI keep coming back to [specific moment]. You can see the full collection here.\n\n[private gallery link]\n\n[access and download instructions]\n\nPlease save a copy in two places before [gallery deadline]. For your album, mark [number] favorites by [date] and let me know when you’re ready.\n\n[studio]'
  ];
  const message = byId('message');
  byId('template').onchange = event => {
    message.value = templates[event.target.selectedIndex];
    set('feedback', '');
  };
  message.value = templates[0];
  message.oninput = () => set('feedback', '');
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
        !meta.found ? 'No EXIF block found. Some editors strip it on export.' :
        meta.gps ? 'Review location settings before sharing.' : 'Check other metadata separately before sharing.');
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
