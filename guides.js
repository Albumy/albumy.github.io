'use strict';
const choice = document.getElementById('priority');
if (choice) {
  const select = () => {
    document.querySelectorAll('[data-answer]').forEach(el => {
      el.hidden = el.dataset.answer !== choice.value;
    });
  };
  choice.addEventListener('change', select);
  select();
}
for (const block of document.querySelectorAll('.try')) {
  const checks = Array.from(block.querySelectorAll('input[type=checkbox]'));
  const status = block.querySelector('.checked');
  const sync = () => {
    const n = checks.filter(input => input.checked).length;
    status.textContent = n ? n + ' of ' + checks.length + ' checked' : '';
  };
  block.addEventListener('change', sync);
  block.querySelector('[data-print]').addEventListener('click', () => window.print());
  sync();
}
for (const block of document.querySelectorAll('.sample')) {
  const p = block.querySelector('.words');
  const status = block.querySelector('[role=status]');
  block.querySelector('[data-copy]').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(p.innerText);
      status.textContent = 'Copied. Fill in the brackets before sending.';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(p);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = 'Text selected. Use Copy on your device.';
    }
  });
}
