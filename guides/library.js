'use strict';
(() => {
  const controls=document.querySelector('.library-tabs');
  const resources=[...document.querySelectorAll('.resource-list li')];
  if (!controls || !resources.length) return;
  const filters=[...controls.querySelectorAll('button')];
  const announcement=document.querySelector('.library-announce');
  for (const filter of filters) {
    filter.addEventListener('click',()=>{
      const choice=filter.textContent.trim();
      for (const other of filters) other.setAttribute('aria-pressed',String(other===filter));
      let count=0;
      for (const resource of resources) {
        resource.hidden=choice!=='All' && resource.dataset.topic!==choice;
        if (!resource.hidden) count++;
      }
      announcement.textContent=count+' resources shown'+(choice==='All'?'.':' for '+choice.toLowerCase()+'.');
    });
  }
  controls.hidden=false;
})();
