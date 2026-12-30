'use strict';
(() => {
  const site = 'https://bravermondays.com';
  const checkout = 'https://checkout.bravermondays.com';
  const ga = 'G-2B1QJ9970S';
  // This worksheet can be found on Google or through internal links as well as Threads.
  function threadsReferral(){
    const source = new URLSearchParams(location.search).get('utm_source');
    if(source)return source.toLowerCase()==='threads';
    try{return /(^|\.)threads\.(net|com)$/.test(new URL(document.referrer).hostname);}catch{return false;}
  }
  const bridge = location.pathname === '/measurement/';
  const products = new Map([
    ['workweek',['Plan a More Manageable Workweek',19]],
    ['delegation',['Delegate Without Taking It All Back',19]],
    ['difficult-conversations',['Prepare Your Next Difficult Conversation',19]],
    ['bundle',['All three workbooks',35]]
  ]);
  const item = (id,price=products.get(id)[1]) => ({
    item_id:id, item_name:products.get(id)[0], price, quantity:1
  });
  const ecommerce = (id,value=products.get(id)[1]) => ({
    currency:'USD', value, items:[item(id,value)]
  });
  const preference = () => {
    try { return document.cookie.match(/(?:^|;\s*)bm_analytics_v1=(granted|denied)(?:;|$)/)?.[1]; }
    catch { return undefined; }
  };
  const allowed = () => location.origin === site && preference() === 'granted';
  let started = false, loaded = false;
  function tag(){ (window.dataLayer ||= []).push(arguments); }
  function start(){
    if (!allowed() || started) return;
    started = true;
    window['ga-disable-'+ga] = false;
    window.gtag = tag;
    const adOff = {ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'};
    // The entire tag is blocked until opt-in. Configure the initial state once.
    tag('consent',loaded?'update':'default',{analytics_storage:'granted',...adOff});
    if(!loaded)tag('js',new Date());
    let referrer = '';
    try { referrer = new URL(document.referrer).origin + '/'; } catch {}
    // Never forward URL parameters from Kit, recovery links or payment providers.
    const path = document.body.dataset.page==='404' || !/^\/(?:[a-z-]+\/)*$/.test(location.pathname)
      ? '/404.html' : location.pathname;
    const config = {send_page_view:!bridge, allow_google_signals:false, allow_ad_personalization_signals:false,
      cookie_flags:'SameSite=Lax;Secure',cookie_expires:15552000,
      page_location: site+(bridge?'/checkout/confirmed/':path),
      page_referrer: bridge?site+'/':referrer};
    if(!bridge){
      const query=new URLSearchParams(location.search);
      for(const key of ['source','medium','campaign','content']){
        const val=query.get('utm_'+key);
        if(val && /^[a-z0-9_-]{1,70}$/i.test(val))config[key==='campaign'?'campaign_name':'campaign_'+key]=val;
      }
      if(path==='/threads/' && threadsReferral()){config.campaign_source='threads';config.campaign_medium ||= 'social';}
    }
    tag('config',ga,config);
    if(loaded)return;
    loaded=true;
    const script=document.createElement('script');
    script.async=true;
    script.src='https://www.googletagmanager.com/gtag/js?id='+ga;
    script.referrerPolicy='no-referrer';
    document.head.append(script);
  }
  function emit(name,params={}){
    if(!allowed())return;
    start();
    tag('event',name,{...params,send_to:ga});
  }
  function download(id,file,kind,method){
    if(!products.has(id) || !/^[a-z-]+\.(pdf|zip)$/.test(file))return;
    emit('file_download',{file_name:file, file_extension:file.split('.').pop(),workbook:id,
      download_type:kind,download_method:method,items:[item(id)]});
  }
  // Isolated storefront frame. It never receives a receipt URL, email or payment token.
  if(bridge){
    if(window.parent===window || !allowed())return;
    const seen=new Set();
    window.addEventListener('message', e=>{
      if(e.source!==window.parent || e.origin!==checkout || !allowed())return;
      const {type,id,cents,txn,file}=e.data||{};
      if(!products.has(id))return;
      if(type==='paid_file')return download(id,file,'paid','click');
      if(type!=='confirmed' || !/^[a-f0-9]{32}$/.test(txn) || !Number.isSafeInteger(cents) ||
         cents<=0 || cents>1000000 || seen.has(txn))return;
      const key='bm_purchase_'+txn;
      try { if(localStorage.getItem(key))return; } catch {}
      seen.add(txn);
      emit('purchase',{transaction_id:txn,workbook:id,...ecommerce(id,cents/100),event_callback:()=>{
        if(!allowed())return;
        try{localStorage.setItem(key,String(Date.now()));}catch{}
      }});
    });
    window.parent.postMessage({type:'bm_ready'},checkout);
    return;
  }

  const banner = document.getElementById('cookie-banner');
  const dialog = document.getElementById('cookie-dialog');
  if(!banner || !dialog)return;
  function disable(){
    window['ga-disable-'+ga]=true;
    if(started)tag('consent','update',{analytics_storage:'denied'});
    started=false;
    try{
      for(const c of document.cookie.split(';')){
        const k=c.trim().split('=')[0];
        if(k==='_ga'||k==='_ga_'+ga.slice(2)){
          for(const domain of ['','; Domain=bravermondays.com'])
            document.cookie=k+'=; Max-Age=0; Path=/; Secure; SameSite=Lax'+domain;
        }
      }
      for(const key of Object.keys(localStorage))if(key.startsWith('bm_purchase_'))localStorage.removeItem(key);
    }catch{}
  }
  function save(choice){
    try {document.cookie='bm_analytics_v1='+choice+'; Max-Age=15552000; Path=/; Domain=bravermondays.com; Secure; SameSite=Lax';}catch{}
    banner.hidden=true;
    if(dialog.open)dialog.close();
    if(choice==='granted')start();else disable();
  }
  document.querySelectorAll('[data-consent]').forEach(b=>b.addEventListener('click',()=>save(b.dataset.consent)));
  document.querySelectorAll('[data-cookie-settings]').forEach(b=>b.addEventListener('click',()=>{
    document.getElementById('analytics-state').textContent=allowed()?'Analytics is on.':'Analytics is off.';
    dialog.showModal();
  }));
  dialog.querySelector('[data-dismiss-analytics]').addEventListener('click',()=>dialog.close());
  banner.hidden=!!preference();
  start();
  window.addEventListener('pageshow',()=>{
    if(started&&!allowed())disable();
    else if(allowed())start();
  });

  // Record a worksheet action only. The visitor's answers never enter analytics.
  document.addEventListener('bm:worksheet',e=>{
    const {id,action}=e.detail||{};
    if(products.has(id)&&['example','copy','print'].includes(action))emit('worksheet_'+action,{workbook:id});
  });
  document.addEventListener('bm:sample-request',e=>{
    if(products.has(e.detail))emit('sample_request',{workbook:e.detail,items:[item(e.detail)]});
  });
  // One listener also covers dynamically rendered products, the sticky bar and blob downloads.
  function follow(e){
    if(!allowed() || e.defaultPrevented || (e.type==='auxclick'?e.button!==1:e.button!==0))return;
    const link=e.target.closest('a[href]');
    if(!link)return;
    const url=new URL(link.href,location.href);
    if(url.origin===checkout && url.pathname==='/checkout'){
      const id=url.searchParams.get('product');
      if(!products.has(id))return;
      const data={...ecommerce(id),workbook:id,link_placement:link.closest('.purchase-bar')?'sticky':'page'};
      emit('checkout_click',{workbook:id,link_placement:data.link_placement});
      emit('begin_checkout',data);
      return;
    }
    if(url.origin===site && url.pathname==='/guides/downloads/first-one-on-one.pdf'){
      emit('file_download',{file_name:'first-one-on-one.pdf',file_extension:'pdf',
        workbook:'first-one-on-one',download_type:'resource',download_method:'click'});
      return;
    }
    if(link.matches('.samples-open,.samples-download')){
      const original=document.querySelector('.samples-open');
      if(!original)return;
      const name=new URL(original.href).pathname.split('/').pop();
      download(document.body.dataset.productId,name,'sample',
        link.matches('.samples-open')?'open':e.isTrusted?'click':'automatic');
    }
  }
  document.addEventListener('click',follow);
  document.addEventListener('auxclick',follow);
})();
