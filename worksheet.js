'use strict';
// Drafts remain in this page. Keep input values out of storage, URLs and metrics.
(() => {
  const sheet = document.querySelector('[data-worksheet]');
  if (!sheet) return;
  // Keep the fixed offer clear of editable fields and print controls.
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      document.body.classList.toggle('worksheet-in-view', entry.isIntersecting);
    });
    observer.observe(sheet);
  }
  const draft = sheet.querySelector('.sheet-fields');
  const inputs = [...draft.querySelectorAll('textarea')];
  const sample = sheet.querySelector('.sheet-example');
  const status = sheet.querySelector('[role="status"]');
  const toolbar = sheet.querySelector('.sheet-actions');
  const modeButtons = [...sheet.querySelectorAll('[data-mode]')];
  const resize = input => {
    if (!input.clientWidth) return;
    input.style.height='auto';
    input.style.height=Math.max(56,input.scrollHeight+3)+'px';
  };
  const signal = action => document.dispatchEvent(new CustomEvent('bm:worksheet', {
    detail:{action, id:sheet.dataset.worksheet}
  }));
  function view(example) {
    sample.hidden = !example;
    draft.hidden = example;
    status.textContent='';
    modeButtons.forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.mode==='example')===example)));
    if(!example) inputs.forEach(resize);
  }
  modeButtons.forEach(button=>button.addEventListener('click',()=>{
    const example = button.dataset.mode==='example';
    view(example);
    if (example) signal('example');
  }));
  inputs.forEach(input=>input.addEventListener('input',()=>{
    resize(input);
    status.textContent='';
  }));
  window.addEventListener('resize',()=>{if(!draft.hidden) inputs.forEach(resize);});
  window.addEventListener('pageshow',()=>{if(!draft.hidden) inputs.forEach(resize);});
  function entries(){
    return inputs.map((input,i)=>[
      input.labels[0].textContent.trim(),
      draft.hidden ? sample.querySelectorAll('dd')[i].textContent.trim() : input.value.trim()
    ]);
  }
  const title = sheet.querySelector('h2').textContent.trim();
  const plain = () => [title,...entries().map(([label,answer])=>label+'\n'+(answer||'________________________'))].join('\n\n');
  const fallback = sheet.querySelector('.sheet-plain');
  toolbar.querySelector('[data-copy]').addEventListener('click',async()=>{
    const text=plain();
    try {
      await navigator.clipboard.writeText(text);
      status.textContent=draft.hidden?'Example copied.':'Worksheet copied.';
      signal('copy');
    } catch {
      fallback.value=text;
      fallback.hidden=false;
      fallback.focus();
      fallback.select();
      status.textContent='Select Copy on your device to copy the highlighted text.';
    }
  });
  fallback.addEventListener('blur',()=>{fallback.value='';fallback.hidden=true;});
  let printSheet;
  const removePrint=()=>{
    printSheet?.remove();
    printSheet=undefined;
    document.body.classList.remove('printing-sheet');
  };
  window.addEventListener('afterprint', removePrint);
  toolbar.querySelector('[data-print]').addEventListener('click',()=>{
    removePrint();
    // The browser prints ordinary text, including any lines scrolled out of view in an input.
    printSheet=document.createElement('article');
    printSheet.className='sheet-print';
    const add=(tag,value)=>{
      const el=document.createElement(tag);
      el.textContent=value;
      printSheet.append(el);
    };
    add('small','BRAVER MONDAYS   /   '+(draft.hidden?'WORKED EXAMPLE':'WORKSHEET'));
    add('h1',title);
    for (const [label,value] of entries()){
      add('h2',label);
      add('p',value);
    }
    add('small','bravermondays.com'+location.pathname);
    document.body.append(printSheet);
    document.body.classList.add('printing-sheet');
    signal('print');
    try { window.print(); } catch { removePrint(); status.textContent='Use your browser’s Print option instead.'; }
  });
  sheet.querySelector('.sheet-switch').hidden=false;
  toolbar.hidden=false;
  view(false);
})();
