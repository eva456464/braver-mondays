'use strict';
(() => {
  const $ = (s, root=document) => root.querySelector(s);
  const $$ = (s, root=document) => [...root.querySelectorAll(s)];
  const currentProduct = () => config?.products?.find(p=>p.id===document.body.dataset.productId);
  let sampleIndex=0, config=null, pixelReady=false, pageTracked=false, selectedTopic=null, sampleChooser=false;
  let consent=null;
  try {const c=JSON.parse(localStorage.getItem('bravermondays_consent_v1') || localStorage.getItem('firstlead_consent_v1'));if(c && ['granted','denied'].includes(c.value) && Date.now()-c.at<180*86400000)consent=c.value;} catch {}
  const escape = s => String(s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fromThreads = location.pathname==='/threads/' || new URLSearchParams(location.search).get('utm_source')?.toLowerCase()==='threads';
  const checkoutOrigins = new Set(['https://braver-mondays-checkout.braver-mondays-direct-checkout.workers.dev', 'https://checkout.bravermondays.com']);
  function checkoutHref(value){
    try{
      const url=new URL(value);
      if(!checkoutOrigins.has(url.origin)||url.pathname!=='/checkout')return '';
      if(fromThreads)url.searchParams.set('utm_source','threads');
      return url.href;
    }catch{return '';}
  }
  function carryThreadsSource(root=document){
    if(!fromThreads)return;
    root.querySelectorAll('a[href]').forEach(link=>{
      const url=new URL(link.getAttribute('href'), location.href);
      if(url.origin!==location.origin || !url.pathname.endsWith('/') || link.getAttribute('href').startsWith('#'))return;
      if(url.searchParams.has('utm_source'))return;
      url.searchParams.set('utm_source','threads');
      link.href=url.href;
    });
  }
  if(fromThreads){
    $$('a[data-buy][href]').forEach(link=>{const href=checkoutHref(link.href);if(href)link.href=href;});
    carryThreadsSource();
  }
  let openingLink;
  let openingTimer;
  function clearOpeningLink(){
    clearTimeout(openingTimer);
    openingLink?.removeAttribute('data-opening-checkout');
    openingLink?.removeAttribute('aria-busy');
    openingLink=null;
  }
  document.addEventListener('click',event=>{
    if(event.defaultPrevented || event.button!==0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)return;
    const link=event.target.closest('a.button[href]');
    if(!link || link.hasAttribute('download') || (link.target && link.target!=='_self') || !checkoutHref(link.href))return;
    clearOpeningLink();
    openingLink=link;
    link.setAttribute('aria-busy','true');
    link.setAttribute('data-opening-checkout','');
    // Native navigation stays available, including Back and a retry if navigation is interrupted.
    openingTimer=setTimeout(clearOpeningLink,8000);
  });
  window.addEventListener('pageshow',clearOpeningLink);

  const sampleData=$('#sample-data');
  const sampleDialog=$('#sample-dialog');
  if(!sampleDialog)return;
  const samples=sampleData ? JSON.parse(sampleData.textContent) : [];
  let dialogReturnFocus=null;
  // Start focus on the dialog heading rather than the close button, so no focus ring flashes on "×" when a dialog opens.
  function openDialog(id,trigger=document.activeElement){if(!trigger.closest('dialog'))dialogReturnFocus=trigger;$$('dialog[open]').forEach(d=>d.close());const d=$(id);if(d&&!d.open){d.showModal();const h=$('h2',d);if(h){h.tabIndex=-1;h.focus({preventScroll:true});}}}
  $$('dialog').forEach(d=>d.addEventListener('close',()=>{if(!$('dialog[open]')&&dialogReturnFocus?.isConnected&&dialogReturnFocus.getClientRects().length)dialogReturnFocus.focus();}));
  $$('.mobile-menu a').forEach(a=>a.addEventListener('click',()=>{a.closest('details').open=false;}));
  $$('.mobile-menu').forEach(menu=>menu.addEventListener('keydown',e=>{if(e.key==='Escape'){menu.open=false;$('summary',menu).focus();}}));
  $$('[data-close]').forEach(b=>b.addEventListener('click',()=>{
    if(b.dataset.returnTo)dialogReturnFocus=document.getElementById(b.dataset.returnTo);
    b.closest('dialog').close();
  }));
  $$('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d){const b=d.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)d.close();}}));
  const zoomButton=$('#sheet-zoom'), sheetViewport=$('#sheet-viewport');
  function setSheetZoom(enlarged){
    sheetViewport.classList.toggle('enlarged',enlarged);
    sheetViewport.scrollTop=0;
    sheetViewport.scrollLeft=0;
    zoomButton.textContent=enlarged?'Fit page':'Zoom in';
  }
  zoomButton?.addEventListener('click',()=>setSheetZoom(!sheetViewport.classList.contains('enlarged')));
  function showSample(){
    const s=previewSamples[sampleIndex];
    $('#sample-image').src=s.image;
    $('#sample-image').alt=s.alt;
    $('#sample-caption').textContent=s.title;
    if(zoomButton)setSheetZoom(false);
  }
  $$('[data-sample]').forEach(b=>b.addEventListener('click',()=>{previewSamples=samples;
    const selected=$('[data-preview][aria-selected="true"]');
    sampleIndex=selected ? Number(selected.dataset.preview) : 0;
    showSample();openDialog('#sample-dialog');}));
  let previewSamples=samples;
  $$('[data-large-preview]').forEach(link=>link.addEventListener('click',event=>{
    if(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !sampleDialog.showModal)return;
    event.preventDefault();
    const topic=link.dataset.largePreview;
    previewSamples=config?.products.find(p=>p.id===topic)?.samples || JSON.parse(link.dataset.samples);
    sampleIndex=Math.max(0,previewSamples.findIndex(sample=>sample.image===link.getAttribute('href')));
    const emailButton=$('[data-email-sample]',sampleDialog);
    if(emailButton)emailButton.dataset.emailSample=topic;
    showSample();
    openDialog('#sample-dialog',link);
  }));
  $('#sample-prev').addEventListener('click',()=>{sampleIndex=(sampleIndex+previewSamples.length-1)%previewSamples.length;showSample();});
  $('#sample-next').addEventListener('click',()=>{sampleIndex=(sampleIndex+1)%previewSamples.length;showSample();});
  $('#sample-dialog').addEventListener('keydown',e=>{if(e.key==='ArrowRight'){$('#sample-next').click();e.preventDefault();}if(e.key==='ArrowLeft'){$('#sample-prev').click();e.preventDefault();}});
  // The Threads landing page uses the viewer independently of the signup form.
  if(!sampleData)return;
  $$('[data-sample-download]').forEach(a=>a.addEventListener('click',()=>track('DownloadSample',{content_name:document.body.dataset.productId+' workbook sample'},true)));

  const compactMedia=matchMedia('(max-width:760px)');
  function compactSections(){ $$('.mobile-details').forEach(d=>d.open=!compactMedia.matches); }
  compactSections();compactMedia.addEventListener('change',compactSections);
  function revealSection(hash){
    const section=document.getElementById(hash.slice(1))?.closest('.mobile-details');
    if(section)section.open=true;
  }
  $$('a[href^="#"]').forEach(link=>link.addEventListener('click',()=>revealSection(link.hash)));
  revealSection(location.hash);
  window.addEventListener('hashchange',()=>revealSection(location.hash));
  $$('img:not(.product-art img)').forEach(img=>{const loaded=()=>img.classList.add('image-ready');img.addEventListener('load',loaded);if(img.complete&&img.naturalWidth)loaded();});

  const previews=$$('[data-preview]');
  function activatePreview(i,focus=false){previews.forEach((b,j)=>{b.setAttribute('aria-selected',j===i);b.tabIndex=j===i?0:-1;});const s=samples[i];const image=$('#preview-image');const mobile=$('source',image.parentElement);if(mobile)mobile.srcset=s.image.replace(/\.webp$/, '-small.webp');image.src=s.image;$('#preview-image').alt=s.alt;$('#preview-panel').setAttribute('aria-labelledby',`preview-tab-${i}`);if(focus)previews[i].focus();}
  previews.forEach((b,i)=>b.addEventListener('click',()=>activatePreview(i)));
  const parts=$$('[data-part]');
  const explanations=['Name what you want to work on together. Make the purpose clear before discussing the detail.','Describe an event you can verify. Leave guesses about motives out of the opening.','Explain the effect on the work so the other person can understand why it matters.','Ask a genuine question. Leave space for information that could change your understanding.'];
  function activatePart(i,focus=false){parts.forEach((b,j)=>{b.setAttribute('aria-selected',j===i);b.tabIndex=j===i?0:-1;});$$('[data-sentence]').forEach((s,j)=>s.classList.toggle('active',i===j));$('#part-number').textContent=`0${i+1}`;$('#part-explanation').textContent=explanations[i];$('#opening-explanation').setAttribute('aria-labelledby',`part-tab-${i}`);if(focus)parts[i].focus();}
  parts.forEach((b,i)=>b.addEventListener('click',()=>activatePart(i)));
  function keyboardTabs(items,activate){items.forEach((b,i)=>b.addEventListener('keydown',e=>{let n=null;if(e.key==='ArrowRight')n=(i+1)%items.length;if(e.key==='ArrowLeft')n=(i+items.length-1)%items.length;if(e.key==='Home')n=0;if(e.key==='End')n=items.length-1;if(n!==null){e.preventDefault();activate(n,true);}}));}
  keyboardTabs(previews,activatePreview);keyboardTabs(parts,activatePart);
  const valueTabs=$$('[data-value-tab]'), valuePanels=$$('[data-value-panel]');
  function activateValue(i,focus=false){
    valueTabs.forEach((b,j)=>{b.setAttribute('aria-selected',j===i);b.tabIndex=j===i?0:-1;});
    valuePanels.forEach((p,j)=>{p.hidden=j!==i;p.classList.toggle('is-selected',j===i);});
    if(focus)valueTabs[i].focus();
  }
  if(valueTabs.length){$('.value-tabs').hidden=false;activateValue(0);valueTabs.forEach((b,i)=>b.addEventListener('click',()=>activateValue(i)));keyboardTabs(valueTabs,activateValue);}
  const moments=$$('[data-moment]');
  const momentStories=[
    {thought:'“How do I bring this up without sounding harsh?”',opening:'“The brief arrived a day after we agreed, so I moved the review.”',question:'“What affected the timing from your side?”',next:'Agree a realistic hand-off and when to flag a delay.'},
    {thought:'“How do I set expectations when we used to be peers?”',opening:'“With my new role, I’d like us to be clear about decisions and check-ins.”',question:'“What would help us work well with this change?”',next:'Clarify responsibilities and choose a time to check how it’s working.'},
    {thought:'“How do I push back without letting people down?”',opening:'“With the new request, we have three priorities and capacity for two.”',question:'“Which should come first, and what can move?”',next:'Agree the priority, the trade-off and who needs an update.'}
  ];
  function activateMoment(i,focus=false){if(!moments.length)return;moments.forEach((b,j)=>{b.setAttribute('aria-selected',j===i);b.tabIndex=j===i?0:-1;});const story=momentStories[i];['thought','opening','question','next'].forEach(key=>$('#moment-'+key).textContent=story[key]);const panel=$('#moment-panel');panel.setAttribute('aria-labelledby','moment-tab-'+i);panel.classList.remove('changing');requestAnimationFrame(()=>panel.classList.add('changing'));if(focus)moments[i].focus();}
  moments.forEach((b,i)=>b.addEventListener('click',()=>activateMoment(i)));
  keyboardTabs(moments,activateMoment);

  const sampleChoices=new Map($$('#sample-field input').map(input=>[input.value,input]));
  const signupButton = $('#signup-submit');
  const signupLabel = signupButton.textContent;
  let pendingSignup = null;
  function signupSettings(topic){
    if(config)return config.emailForms?.samples?.[topic];
    const action=sampleChoices.get(topic)?.dataset.formAction;
    if(action)return {enabled:true,action};
  }
  function validSignupAction(value){try{const u=new URL(value);return u.protocol==='https:'&&['app.kit.com','app.convertkit.com'].includes(u.hostname)&&/^\/forms\/\d+\/subscriptions$/.test(u.pathname);}catch{return false;}}
  function configureSignup(){
    const form=$('#demand-form'),settings=signupSettings(selectedTopic),ready=!!(settings?.enabled&&validSignupAction(settings.action));
    const choice=sampleChoices.get(selectedTopic)?.closest('label'),summary=$('#sample-summary');
    // The floating button on pages without a single workbook asks the visitor to pick one first.
    const open=ready||(sampleChooser&&!settings);
    $('#sample-field').hidden=!sampleChooser;$('#sample-field').disabled=!sampleChooser || !!pendingSignup;
    $('#email-workshop').textContent=sampleChooser?'Pick a workbook and try real exercises before you buy.':'Try real exercises from the workbook before you buy.';
    summary.hidden=!choice||sampleChooser;
    if(choice&&!sampleChooser){
      $('#sample-summary-img').src=$('img',choice).src;
      $('#sample-summary-title').textContent=config?.products.find(p=>p.id===selectedTopic)?.title || choice.textContent.trim();
    }
    $('#signup-email').disabled=!open;$('#signup-name').disabled=!open;
    $('#signup-email').readOnly = $('#signup-name').readOnly = !!pendingSignup;
    signupButton.disabled = !open || !!pendingSignup;
    signupButton.textContent = pendingSignup ? 'Sending…' : signupLabel;
    $('#signup-status').textContent=open?'':'Email signup is being connected. No address is collected yet.';
    if(ready)form.action=settings.action;else form.removeAttribute('action');
  }
  function openSignup(topic){
    pendingSignup = null;
    sampleChooser=topic==='choose';selectedTopic=sampleChooser?null:topic;
    hideSignupDone();$('#demand-form').reset();configureSignup();openDialog('#email-dialog');
  }
  // After Kit accepts the email we show our own "Check your inbox" panel instead of sending people to Kit's page.
  const mailApps={'gmail.com':'Gmail','googlemail.com':'Gmail','outlook.com':'Outlook','hotmail.com':'Outlook','live.com':'Outlook','msn.com':'Outlook','yahoo.com':'Yahoo Mail','icloud.com':'iCloud Mail','me.com':'iCloud Mail','mac.com':'iCloud Mail'};
  const mailUrls={'Gmail':'https://mail.google.com/mail/u/0/#inbox','Outlook':'https://outlook.live.com/mail/0/','Yahoo Mail':'https://mail.yahoo.com/','iCloud Mail':'https://www.icloud.com/mail'};
  function showSignupDone(email,name){
    const d=$('#email-dialog'),app=mailApps[email.split('@').pop().toLowerCase()],link=$('#success-mail');
    d.classList.add('is-done');$('#signup-success').hidden=false;
    $('#success-title').textContent=name?`Check your inbox, ${name}`:'Check your inbox';
    $('#success-email').textContent=email;
    $('#success-next').textContent='Tap the confirm button in that email and your free samples open straight away.';
    link.hidden=!app;if(app){link.href=mailUrls[app];link.textContent=`Open ${app} ↗︎`;}
    d.scrollTop=0;$('#success-title').focus({preventScroll:true});
  }
  function hideSignupDone(){$('#email-dialog').classList.remove('is-done');$('#signup-success').hidden=true;}
  $('#success-retry').addEventListener('click',()=>{hideSignupDone();configureSignup();$('#signup-email').focus();});
  const kitError=j=>/email/i.test((j?.errors?.messages||[]).join(' '))?'Please check your email address and try again.':'Something went wrong. Please try again in a moment.';
  document.addEventListener('click',e=>{
    const sample=e.target.closest('[data-email-sample]');
    if(sample){e.preventDefault();openSignup(sample.dataset.emailSample);}
  });
  $$('#sample-field input').forEach(r=>r.addEventListener('change',()=>{selectedTopic=r.value;configureSignup();}));
  $('#demand-form').addEventListener('submit',async e=>{
    if (pendingSignup) { e.preventDefault(); return; }
    const form=e.target,settings=signupSettings(selectedTopic);
    if(!settings?.enabled||!validSignupAction(settings.action)||!form.reportValidity()){e.preventDefault();$('#signup-status').textContent='Signup is not available yet. Please try again later.';return;}
    form.action=settings.action;$('#sample-field').disabled=true;/* the workbook choice only routes to the right Kit form; it is not sent to Kit */
    track('SignupFormSubmitted',{intent:'sample',workshop:selectedTopic},true);
    if(!window.fetch||!window.FormData)return; // very old browsers: post straight to Kit's own page
    e.preventDefault();
    const email=$('#signup-email').value.trim(),name=$('#signup-name').value.trim().split(/\s+/)[0]||'';
    const request = new FormData(form);
    pendingSignup = request;
    configureSignup();
    let outcome;
    try{
      const j=await (await fetch(settings.action,{method:'POST',body:request,headers:{Accept:'application/json'}})).json();
      // "quarantined" means Kit wants a quick "are you human" check, which only works on its own page.
      outcome=j.status==='success'?'ok':j.status==='quarantined'?'kit':j;
    }catch{outcome='kit';} // network problem or Kit changed: fall back to Kit's page so the request still goes through
    if (pendingSignup !== request || !$('#email-dialog').open) return;
    pendingSignup = null;
    configureSignup();
    if(outcome==='kit'){ $('#sample-field').disabled=true; form.submit(); return; }
    if(outcome==='ok')showSignupDone(email,name);else $('#signup-status').textContent=kitError(outcome);
  });
  // Coming back from Kit's page with the Back button: make the form usable again.
  window.addEventListener('pageshow',e=>{if(e.persisted&&$('#email-dialog').open)configureSignup();});
  // Samples pages: iPhone Safari opens PDF links in its viewer even with a download attribute.
  // Preload the PDF and point the button at a file-type copy so tapping it saves the file instead.
  // People arrive here from the email button, so start the download straight away (once per visit);
  // the page stays as a fallback with the button, tips and waitlist.
  $$('a.samples-download[download]').forEach(link => {
    const key = 'bm_autodl_' + location.pathname;
    let handled = false;
    try { handled = sessionStorage.getItem(key) === '1'; } catch {}
    function markHandled() {
      handled = true;
      try { sessionStorage.setItem(key, '1'); } catch {}
    }
    link.addEventListener('click', markHandled);
    $('.samples-open')?.addEventListener('click', markHandled);
    if (!window.fetch || !window.URL?.createObjectURL) return;
    fetch(link.href).then(response => {
      if (!response.ok) throw Error('Sample unavailable');
      return response.blob();
    }).then(pdf => {
      link.href = URL.createObjectURL(new Blob([pdf], {type: 'application/octet-stream'}));
      if (!handled) {
        link.click();
        $('#samples-auto').hidden = false;
      }
    }).catch(() => { /* The original PDF link can still be used directly. */ });
  });
  function renderTestimonials(){const container=$('#testimonial-quotes');if(!container)return;container.replaceChildren();const approved=(config.testimonials||[]).filter(t=>t.approved&&t.quote&&t.name);const section=$('#testimonials');section.hidden=!approved.length;if(section.hidden)return;const eyebrow=document.createElement('p'),heading=document.createElement('h2');eyebrow.className='eyebrow';eyebrow.textContent='FROM WORKBOOK BUYERS';heading.textContent='How it helped at work.';container.append(eyebrow,heading);approved.slice(0,3).forEach(t=>{const figure=document.createElement('figure'),quote=document.createElement('blockquote'),caption=document.createElement('figcaption');quote.textContent=t.quote;caption.textContent=t.name+(t.role?' · '+t.role:'');figure.append(quote,caption);container.append(figure);});$('#testimonials').hidden=!container.childElementCount;}
  // Purchase is intentionally never emitted from a button or a client-controlled return URL.
  // Verified payment completion belongs to the checkout provider / server integration.
  function track(name,data={},custom=false){if(consent==='granted'&&pixelReady&&typeof window.fbq==='function')window.fbq(custom?'trackCustom':'track',name,data);}
  function startMeasurement(){if(!config?.metaPixelId||config.reviewMode||consent!=='granted'||!/^\d{5,25}$/.test(config.metaPixelId))return;if(!pixelReady){const n=window.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments);};n.push=n;n.loaded=true;n.version='2.0';n.queue=[];window._fbq=n;window.fbq('consent','grant');window.fbq('init',config.metaPixelId);const s=document.createElement('script');s.async=true;s.src='https://connect.facebook.net/en_US/fbevents.js';document.head.append(s);pixelReady=true;}else window.fbq('consent','grant');if(!pageTracked){track('PageView');if(document.body.dataset.page==='product'){const p=currentProduct();track('ViewContent',{content_ids:[p.id],content_type:'product',content_name:p.title,value:p.price,currency:p.currency});}pageTracked=true;}}
  function saveConsent(value){consent=value;try{localStorage.setItem('bravermondays_consent_v1',JSON.stringify({value,at:Date.now()}));}catch{}$('#cookie-banner').hidden=true;if($('#cookie-dialog').open)$('#cookie-dialog').close();if(value==='granted')startMeasurement();else if(pixelReady)window.fbq('consent','revoke');}
  $$('[data-consent]').forEach(b=>b.addEventListener('click',()=>saveConsent(b.dataset.consent)));
  $$('[data-cookie-settings]').forEach(b=>b.addEventListener('click',()=>{const enabled=config?.metaPixelId&&!config.reviewMode;$('#cookie-explanation').textContent=enabled?'Optional advertising measurement helps us understand visits and workbook interest. It stays off unless you allow it. Your choice is saved on this device.':'Optional advertising tracking is currently off. Your choice is saved on this device.';openDialog('#cookie-dialog');}));
  const angle=new URLSearchParams(location.search).get('angle');
  const angles={'missed-deadline':'A missed deadline needs a conversation. Find words that address the impact and leave room to understand what happened.','former-peer':'Leading people who used to be your peers? Prepare a conversation that makes expectations clear and leaves room for their view.','workload':'Another priority, the same team. Prepare to explain the capacity gap and ask for a decision you can work with.'};
  if(angles[angle]&&$('#campaign-intro')){$('#campaign-intro').textContent=angles[angle];activateMoment({'missed-deadline':0,'former-peer':1,'workload':2}[angle]);}
  const artWorkload='<svg viewBox="0 0 240 150" fill="none" aria-hidden="true"><rect x="35" y="23" width="170" height="108" rx="8" fill="#f7f4ec" stroke="#176f65" stroke-width="2"/><path d="M35 49h170M68 14v22M172 14v22" stroke="#176f65" stroke-width="3" stroke-linecap="round"/><path d="M56 72h34M104 72h34M152 72h30M56 95h34M104 95h34" stroke="#176f65" stroke-width="9" stroke-linecap="round"/><path d="m158 98 7 7 15-17" stroke="#b9523b" stroke-width="3" stroke-linecap="round"/></svg>';
  const artFeedback='<svg viewBox="0 0 240 150" fill="none" aria-hidden="true"><path d="M22 25h130v65H73L51 109V90H22V25Z" fill="#f7f4ec" stroke="#176f65" stroke-width="2"/><path d="M172 55h46v67h-27l-20 17v-17h-53v-16" stroke="#b9523b" stroke-width="2" fill="none"/><path d="M45 47h84M45 64h61" stroke="#176f65" stroke-width="5" stroke-linecap="round"/></svg>';
  function renderCatalog(filter=$('[data-filter].active')?.dataset.filter || 'All'){
    const grid=$('#catalog-grid');
    if(!grid)return;
    if(!config){
      let count=0;
      for(const card of grid.children){
        card.hidden=filter!=='All' && card.dataset.category!==filter;
        if(!card.hidden)count++;
      }
      $('#catalog-count').textContent=count===1?'1 workbook':count+' workbooks';
      return;
    }
    const products=config.products.filter(p=>filter==='All'||p.category===filter);
    $('#catalog-count').textContent=`${products.length} workbook${products.length===1?'':'s'}`;
    const template=document.createElement('template');
    template.innerHTML=products.map(p=>{
      const planned=p.status==='planned';
      const art=planned?(p.id==='workweek'?artWorkload:artFeedback):`<a href="${escape(p.path)}" aria-label="Explore ${escape(p.title)}"><img src="${escape(p.image)}"${p.thumbnail ? ` srcset="${escape(p.thumbnail)} 640w, ${escape(p.image)} 1200w" sizes="(max-width: 760px) min(76vw, 320px), 360px"` : ''} alt="${escape(p.title)} workbook cover" width="1200" height="849" loading="lazy"></a>`;
      return `<article class="product-tile" data-category="${escape(p.category)}">
        <div class="product-art ${planned?escape(p.id):''}">${art}</div>
        <p class="tile-status">${escape(p.category)} · ${planned?'Planned topic':'PDF workbook'}</p>
        <h2>${planned?escape(p.title):`<a href="${escape(p.path)}">${escape(p.title)}</a>`}</h2>
        <p>${escape(p.description)}</p>
        ${planned?'<div class="tile-bottom"><span>Not yet available</span></div>':`<a class="button primary" data-buy="${escape(p.id)}">Get this workbook, $${escape(String(p.price))}</a>
          <p class="tile-format">Two printable PDFs, a workbook plus a guide. About 60 minutes.</p>
          <div class="tile-bottom"><a href="${escape(p.path)}">Explore workbook ↗︎</a></div>`}
      </article>`;
    }).join('');
    configurePurchases(template.content);
    carryThreadsSource(template.content);
    const cards=Array.from(template.content.children);
    if(cards.length!==grid.children.length || cards.some((card,i)=>!card.isEqualNode(grid.children[i]))){
      grid.replaceChildren(template.content);
    }
  }
  const filters=$('.filter-group');
  if(filters)filters.hidden=false;
  $$('[data-filter]').forEach(b=>b.addEventListener('click',()=>{$$('[data-filter]').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',x===b);});renderCatalog(b.dataset.filter);}));
  const choices=$$('[data-hours]');
  function updateCapacity(){const saved=choices.filter(x=>x.checked).reduce((n,x)=>n+Number(x.dataset.hours),0);const remaining=25-saved,gap=remaining-15;$('#capacity-demand').textContent=remaining+' h';$('#capacity-gap').textContent=gap?gap+' hours still need a decision':'The plan fits the 15 hours available';$('#capacity-result').classList.toggle('balanced',gap===0);$('#capacity-fill').style.width=(remaining/25*100)+'%';$('#capacity-note').textContent=gap?'Choose agreed changes below. Protect the 4.5-hour contingency already set aside.':'Scope, timing and ownership now fit. Confirm every agreement; if the peer cannot help, the 3-hour gap returns.';}
  choices.forEach(x=>x.addEventListener('change',updateCapacity));
  if(choices.length)updateCapacity();
  const decisions=$$('[data-decision]');
  const decisionContent=[
    {title:'Omar decides within the brief.',words:'“Choose a layout that makes the three milestone statuses, main risk and action owners easy to scan.”',reason:'The required content stays clear. The leader’s favourite layout does not have to be the only acceptable one.'},
    {title:'Omar recommends. Maya approves.',words:'“Bring me the proposed date, its impact and your recommendation before changing the agreed plan.”',reason:'Owning the draft does not mean owning every decision it describes. Name the approver and how to reach them.'},
    {title:'The commitment stays with Maya.',words:'“Do not make a new customer promise. Flag the request to me and continue the parts of the update within your brief.”',reason:'Retained responsibility needs a clear owner. Omar still owns the draft; Maya owns the customer commitment.'}
  ];
  function activateDecision(i,focus=false){decisions.forEach((b,j)=>{b.setAttribute('aria-selected',j===i);b.tabIndex=j===i?0:-1;});const d=decisionContent[i];['title','words','reason'].forEach(k=>$('#decision-'+k).textContent=d[k]);$('#decision-number').textContent='0'+(i+1);$('#decision-panel').setAttribute('aria-labelledby','decision-tab-'+i);if(focus)decisions[i].focus();}
  decisions.forEach((b,i)=>b.addEventListener('click',()=>activateDecision(i)));
  keyboardTabs(decisions,activateDecision);
  function configurePurchase(link){
    const product=link.dataset.buy==='bundle'?config.bundle:config.products.find(p=>p.id===link.dataset.buy);
    const href=config.paymentsEnabled&&product?.checkoutEnabled?checkoutHref(product.checkoutUrl):'';
    if(href){link.href=href;link.removeAttribute('aria-disabled');link.removeAttribute('title');}
    else{link.removeAttribute('href');link.setAttribute('aria-disabled','true');link.title='Purchases are not open yet.';}
  }
  function configurePurchases(root=document){
    root.querySelectorAll('[data-buy]').forEach(configurePurchase);
  }
  fetch('/site-config.json', {cache:'no-store'}).then(r=>{if(!r.ok)throw Error('Configuration unavailable');return r.json();}).then(c=>{config=c;configurePurchases();configureSignup();renderCatalog();renderTestimonials();if(config.metaPixelId&&!config.reviewMode){$('#cookie-banner').hidden=!!consent;startMeasurement();}}).catch(()=>{ /* The published purchase links work independently of the settings request. */ });
  if('IntersectionObserver' in window&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    document.documentElement.classList.add('js-motion');
    const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
      if(entry.isIntersecting){
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    }),{threshold:.08});
    $$('.reveal').forEach(el=>observer.observe(el));
  }
})();
