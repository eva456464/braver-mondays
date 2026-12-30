'use strict';
(() => {
  const offer = document.querySelector('.bundle-action');
  const last = document.querySelector('.bundle-end .button');
  const onScroll = () => {
    const lead = offer.getBoundingClientRect().bottom > 0;
    const box = last.getBoundingClientRect();
    document.body.classList.toggle('lead-visible', lead);
    document.body.classList.toggle('end-visible', box.top < innerHeight && box.bottom > 0);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, {passive: true});
  window.addEventListener('resize', onScroll);
  window.addEventListener('pageshow', onScroll);
  if ('ResizeObserver' in window) new ResizeObserver(onScroll).observe(document.querySelector('main'));
  const weeks = document.querySelectorAll('.days-list details');
  for (const item of weeks) item.addEventListener('toggle', () => {
    if (item.open) for (const other of weeks) if (other !== item) other.open = false;
  });
})();
