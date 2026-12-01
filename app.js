'use strict';
(() => {
  const $ = (s, root=document) => root.querySelector(s);
  const $$ = (s, root=document) => [...root.querySelectorAll(s)];
  const samples = JSON.parse($('#sample-data').textContent);
  const currentProduct = () => config?.products?.find(p=>p.id===document.body.dataset.productId);
  let sampleIndex=0, config=null, pixelReady=false, pageTracked=false, selectedIntent='sample', selectedTopic=null, sampleChooser=false;
  let consent=null;
  try {const c=JSON.parse(localStorage.getItem('bravermondays_consent_v1') || localStorage.getItem('firstlead_consent_v1'));if(c && ['granted','denied'].includes(c.value) && Date.now()-c.at<180*86400000)consent=c.value;} catch {}
  const escape = s => String(s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let dialogReturnFocus=null;
  // Start focus on the dialog heading rather than the close button, so no focus ring flashes on "×" when a dialog opens.
  function openDialog(id){if(!document.activeElement.closest('dialog'))dialogReturnFocus=document.activeElement;$$('dialog[open]').forEach(d=>d.close());const d=$(id);if(d&&!d.open){d.showModal();const h=$('h2',d);if(h){h.tabIndex=-1;h.focus({preventScroll:true});}}}
  $$('dialog').forEach(d=>d.addEventListener('close',()=>{if(!$('dialog[open]')&&dialogReturnFocus?.isConnected&&dialogReturnFocus.getClientRects().length)dialogReturnFocus.focus();}));
  $$('.mobile-menu a').forEach(a=>a.addEventListener('click',()=>{a.closest('details').open=false;}));
  $$('.mobile-menu').forEach(menu=>menu.addEventListener('keydown',e=>{if(e.key==='Escape'){menu.open=false;$('summary',menu).focus();}}));
  $$('[data-close]').forEach(b=>b.addEventListener('click',()=>b.closest('dialog').close()));
  $$('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d){const b=d.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)d.close();}}));
  function showSample(){const s=previewSamples[sampleIndex];$('#sample-image').src=s.image;$('#sample-image').alt=s.alt;$('#sample-caption').textContent=s.title;}
  $$('[data-sample]').forEach(b=>b.addEventListener('click',()=>{previewSamples=samples;showSample();openDialog('#sample-dialog');}));
  let previewSamples=samples;
  $$('[data-large-preview]').forEach(b=>b.addEventListener('click',()=>{
    const p=config?.products.find(p=>p.id===b.dataset.largePreview);if(!p)return;
    previewSamples=p.samples;sampleIndex=previewSamples.findIndex(item=>item.image===$('img',b).getAttribute('src'));if(sampleIndex<0)sampleIndex=0;
    const cta=$('[data-email-sample]',$('#sample-dialog'));cta.dataset.emailSample=p.id;showSample();openDialog('#sample-dialog');
  }));
  $('#sample-prev').addEventListener('click',()=>{sampleIndex=(sampleIndex+previewSamples.length-1)%previewSamples.length;showSample();});
  $('#sample-next').addEventListener('click',()=>{sampleIndex=(sampleIndex+1)%previewSamples.length;showSample();});
  $('#sample-dialog').addEventListener('keydown',e=>{if(e.key==='ArrowRight'){$('#sample-next').click();e.preventDefault();}if(e.key==='ArrowLeft'){$('#sample-prev').click();e.preventDefault();}});
  $$('[data-sample-download]').forEach(a=>a.addEventListener('click',()=>track('DownloadSample',{content_name:document.body.dataset.productId+' workbook sample'},true)));

  // Move the samples button just above controls that it would otherwise cover.
  const fab=$('.sample-fab');
  if(fab){
    const label=$('span',fab), icon=$('svg',fab);
    let frame=0, lift=0;
    function positionSamples(){
      frame=0;
      const button=fab.getBoundingClientRect();
      if(!button.height)return;
      const gap=10, restingBottom=button.bottom+lift;
      const viewport=window.visualViewport, top=viewport?.offsetTop??0;
      const lowestBottom=Math.min(restingBottom,top+(viewport?.height??window.innerHeight)-gap);
      const highestBottom=top+gap+button.height;
      const obstacles=$$('button,a[href],summary,input,select,textarea,#cookie-banner,#mobile-purchase')
        .filter(control=>{
          if(control===fab)return false;
          const closedDetails=control.closest('details:not([open])');
          return !closedDetails||control===$('summary',closedDetails);
        })
        .map(control=>control.getBoundingClientRect())
        .filter(rect=>rect.width&&rect.height&&rect.bottom>top&&rect.top<lowestBottom+gap&&rect.left-gap<button.right)
        .sort((a,b)=>b.top-a.top);
      function clearBottom(width){
        let bottom=lowestBottom;
        const left=button.right-width;
        for(const rect of obstacles){
          if(rect.right+gap>left&&rect.top-gap<bottom&&rect.bottom+gap>bottom-button.height)bottom=rect.top-gap;
        }
        return bottom;
      }
      const style=getComputedStyle(fab);
      const horizontalSpace=['paddingLeft','paddingRight','borderLeftWidth','borderRightWidth','columnGap']
        .reduce((total,property)=>total+parseFloat(style[property]),0);
      const fullWidth=label.getBoundingClientRect().width+icon.getBoundingClientRect().width+horizontalSpace;
      const fullBottom=clearBottom(fullWidth);
      const compactBottom=clearBottom(button.height);
      const compact=(fullBottom<highestBottom||lowestBottom-fullBottom>3*button.height)&&compactBottom>fullBottom+button.height;
      const bottom=compact?compactBottom:fullBottom;
      const nextLift=Math.max(0,Math.min(Math.ceil(restingBottom-bottom),Math.floor(restingBottom-highestBottom)));
      fab.classList.toggle('is-compact',compact);
      if(nextLift!==lift){
        lift=nextLift;
        fab.style.setProperty('--sample-fab-lift',`${lift}px`);
      }
    }
    function scheduleSamples(){
      if(!frame)frame=requestAnimationFrame(positionSamples);
    }
    fab.hidden=false;
    window.addEventListener('scroll',scheduleSamples,{capture:true,passive:true});
    window.addEventListener('resize',scheduleSamples);
    window.visualViewport?.addEventListener('resize',scheduleSamples);
    if('ResizeObserver' in window)new ResizeObserver(scheduleSamples).observe(document.body);
    new MutationObserver(scheduleSamples).observe(document.body,{
      subtree:true,childList:true,attributes:true,attributeFilter:['hidden','open'],
    });
    scheduleSamples();
  }
  const compactMedia=matchMedia('(max-width:760px)');
  function compactSections(){ $$('.mobile-details').forEach(d=>d.open=!compactMedia.matches); }
  compactSections();compactMedia.addEventListener('change',compactSections);
  const revealHash=()=>{if(!location.hash)return;const target=document.getElementById(location.hash.slice(1));const d=target?.closest('.mobile-details');if(d)d.open=true;};
  revealHash();window.addEventListener('hashchange',revealHash);
  $$('img').forEach(img=>{const loaded=()=>img.classList.add('image-ready');img.addEventListener('load',loaded);if(img.complete&&img.naturalWidth)loaded();});

  const previews=$$('[data-preview]');
  function activatePreview(i,focus=false){sampleIndex=i;previews.forEach((b,j)=>{b.setAttribute('aria-selected',j===i);b.tabIndex=j===i?0:-1;});const s=samples[i];$('#preview-image').src=s.image;$('#preview-image').alt=s.alt;$('#preview-panel').setAttribute('aria-labelledby',`preview-tab-${i}`);if(focus)previews[i].focus();}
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

  function signupSettings(intent,topic){return config?.emailForms?.[intent==='sample'?'samples':'waitlist']?.[topic];}
  function validSignupAction(value){try{const u=new URL(value);return u.protocol==='https:'&&['app.kit.com','app.convertkit.com'].includes(u.hostname)&&/^\/forms\/\d+\/subscriptions$/.test(u.pathname);}catch{return false;}}
  function configureSignup(){
    const form=$('#demand-form'),settings=signupSettings(selectedIntent,selectedTopic),ready=!!(settings?.enabled&&validSignupAction(settings.action));
    const sample=selectedIntent==='sample',p=config?.products.find(p=>p.id===selectedTopic);
    // The floating button on pages without a single workbook asks the visitor to pick one first.
    const choosing=sample&&sampleChooser,needsChoice=choosing&&!settings,open=ready||needsChoice;
    $('#sample-field').hidden=!choosing;$('#sample-field').disabled=!choosing;
    $('#email-eyebrow').textContent=sample?'FREE SAMPLES':'JOIN THE LAUNCH WAITLIST';
    $('#email-title').textContent=sample?'Get 3 free samples by email.':(p?'Be first to get the full workbook.':'Be first to get the full workbooks.');
    $('#email-workshop').innerHTML=sample?(choosing?'Pick a workbook and try real exercises before you buy.':'Try real exercises from the workbook before you buy.'):`<span class="launch-pricing"><span class="launch-pricing-label">ALL 3 WORKBOOKS · LAUNCH PRICE</span><span class="launch-pricing-main"><strong class="launch-pricing-amount">$35</strong><span class="launch-pricing-saving">Save $22</span></span><span class="launch-pricing-comparison">Bought separately: <s aria-label="57 dollars">$57</s> <span>($19 each)</span></span></span><span class="launch-pricing-note">One workbook: <strong>$19.</strong> Join free; no payment today.</span>`;
    // Show what the visitor gets: the workbook cover and what's in it.
    const item=p||(!sample&&selectedTopic==='bundle'?config?.bundle:null),summary=$('#sample-summary');
    summary.hidden=!item||choosing;
    if(item){$('#sample-summary-img').src=item.image;$('#sample-summary-title').textContent=item.title;$('span',summary).textContent=sample?'3 free samples from the workbook · PDF':p?`${p.workbookPages}-page workbook + ${p.guidePages}-page guide · about 60 minutes`:'All three workbooks and their guides';}
    $('#waitlist-points').hidden=sample;
    $('#interest-field').hidden=sample;$('#signup-interest').disabled=sample;
    $('#signup-interest').value=selectedTopic;
    $('#email-purpose').textContent=sample?'We’ll send your samples and a confirmation email. Sample requests do not add you to launch announcements.':'I’d like occasional Braver Mondays development updates and launch announcements about my selected workbook. Unsubscribe anytime.';
    $('#signup-submit').textContent=sample?'Send my free samples ↗︎':'Join the free waitlist ↗︎';
    $('#signup-step-3').textContent=sample?'Your samples open':'Hear first at launch';
    $('#signup-trust').innerHTML=(sample?['Free','No card needed','Unsubscribe anytime']:['Free to join','Not an order','Unsubscribe anytime']).map(t=>`<li>${t}</li>`).join('');
    $('#signup-email').disabled=!open;$('#signup-name').disabled=!open;$('#signup-submit').disabled=!open;
    $('#signup-status').textContent=open?'':'Email signup is being connected. No address is collected yet.';
    $('#switch-waitlist').hidden=true;
    if(ready)form.action=settings.action;else form.removeAttribute('action');
  }
  function openSignup(intent,topic){selectedIntent=intent;sampleChooser=intent==='sample'&&topic==='choose';selectedTopic=sampleChooser?null:(topic||'all');hideSignupDone();$('#demand-form').reset();configureSignup();openDialog('#email-dialog');}
  // After Kit accepts the email we show our own "Check your inbox" panel instead of sending people to Kit's page.
  const mailApps={'gmail.com':'Gmail','googlemail.com':'Gmail','outlook.com':'Outlook','hotmail.com':'Outlook','live.com':'Outlook','msn.com':'Outlook','yahoo.com':'Yahoo Mail','icloud.com':'iCloud Mail','me.com':'iCloud Mail','mac.com':'iCloud Mail'};
  const mailUrls={'Gmail':'https://mail.google.com/mail/u/0/#inbox','Outlook':'https://outlook.live.com/mail/0/','Yahoo Mail':'https://mail.yahoo.com/','iCloud Mail':'https://www.icloud.com/mail'};
  function showSignupDone(email,name){
    const d=$('#email-dialog'),sample=selectedIntent==='sample',app=mailApps[email.split('@').pop().toLowerCase()],link=$('#success-mail');
    d.classList.add('is-done');$('#signup-success').hidden=false;
    $('#success-title').textContent=name?`Check your inbox, ${name}`:'Check your inbox';
    $('#success-email').textContent=email;
    $('#success-next').textContent=sample?'Tap the confirm button in that email and your free samples open straight away.':'Tap the confirm button in that email to join the waitlist. We’ll let you know when your workbook is ready.';
    $('#success-step-3').textContent=sample?'Your samples open':'You’re on the list';
    link.hidden=!app;if(app){link.href=mailUrls[app];link.textContent=`Open ${app} ↗︎`;}
    d.scrollTop=0;$('#success-title').focus({preventScroll:true});
  }
  function hideSignupDone(){$('#email-dialog').classList.remove('is-done');$('#signup-success').hidden=true;}
  $('#success-retry').addEventListener('click',()=>{hideSignupDone();configureSignup();$('#signup-email').focus();});
  const kitError=j=>/email/i.test((j?.errors?.messages||[]).join(' '))?'Please check your email address and try again.':'Something went wrong. Please try again in a moment.';
  document.addEventListener('click',e=>{const sample=e.target.closest('[data-email-sample]'),wait=e.target.closest('[data-waitlist]');if(sample){e.preventDefault();openSignup('sample',sample.dataset.emailSample);}else if(wait){e.preventDefault();openSignup('waitlist',wait.dataset.waitlist||document.body.dataset.productId);}});
  $('#signup-interest').addEventListener('change',e=>{selectedTopic=e.target.value;configureSignup();});
  $$('#sample-field input').forEach(r=>r.addEventListener('change',()=>{selectedTopic=r.value;configureSignup();}));
  $('#switch-waitlist').addEventListener('click',()=>openSignup('waitlist',selectedTopic));
  $('#demand-form').addEventListener('submit',async e=>{
    const form=e.target,settings=signupSettings(selectedIntent,selectedTopic);
    if(!settings?.enabled||!validSignupAction(settings.action)||!form.reportValidity()){e.preventDefault();$('#signup-status').textContent='Signup is not available yet. Please try again later.';return;}
    form.action=settings.action;$('#sample-field').disabled=true;/* the workbook choice only routes to the right Kit form; it is not sent to Kit */
    track('SignupFormSubmitted',{intent:selectedIntent,workshop:selectedTopic},true);
    if(!window.fetch||!window.FormData)return; // very old browsers: post straight to Kit's own page
    e.preventDefault();
    const btn=$('#signup-submit'),label=btn.textContent,email=$('#signup-email').value.trim(),name=$('#signup-name').value.trim().split(/\s+/)[0]||'';
    btn.disabled=true;btn.textContent='Sending…';$('#signup-status').textContent='';
    let outcome;
    try{
      const j=await (await fetch(settings.action,{method:'POST',body:new FormData(form),headers:{Accept:'application/json'}})).json();
      // "quarantined" means Kit wants a quick "are you human" check, which only works on its own page.
      outcome=j.status==='success'?'ok':j.status==='quarantined'?'kit':j;
    }catch{outcome='kit';} // network problem or Kit changed: fall back to Kit's page so the request still goes through
    btn.disabled=false;btn.textContent=label;
    if(outcome==='kit'){form.submit();return;}
    $('#sample-field').disabled=!(selectedIntent==='sample'&&sampleChooser);
    if(outcome==='ok')showSignupDone(email,name);else $('#signup-status').textContent=kitError(outcome);
  });
  // Coming back from Kit's page with the Back button: make the form usable again.
  window.addEventListener('pageshow',e=>{if(e.persisted&&$('#email-dialog').open)configureSignup();});
  // Home hero: tap a workbook cover or its name to bring it to the front. Until someone does,
  // the covers rotate gently on their own (not for people who prefer reduced motion).
  const coverStack=$('.cover-stack');
  if(coverStack){
    const covers=$$('.cover',coverStack),chips=$$('.cover-chips button'),ids=covers.map(c=>c.dataset.cover);
    let current=0,timer=null;
    const stopAuto=()=>{clearInterval(timer);timer=null;};
    function showCover(i){
      current=i;const c=covers[i];
      covers.forEach((el,j)=>{const pos=(j-i+3)%3;el.classList.toggle('slot-front',pos===0);el.classList.toggle('slot-right',pos===1);el.classList.toggle('slot-left',pos===2);el.setAttribute('aria-pressed',pos===0);});
      chips.forEach(b=>{const on=b.dataset.cover===c.dataset.cover;b.classList.toggle('is-active',on);b.setAttribute('aria-pressed',on);});
      $('#cover-title').textContent=c.dataset.title;$('#cover-line').textContent=c.dataset.line;$('#cover-waitlist').dataset.buy=c.dataset.cover;
    }
    covers.forEach((c,i)=>c.addEventListener('click',()=>{stopAuto();showCover(i);}));
    chips.forEach(b=>b.addEventListener('click',()=>{stopAuto();showCover(ids.indexOf(b.dataset.cover));}));
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      timer=setInterval(()=>showCover((current+1)%covers.length),4500);
      coverStack.closest('figure').addEventListener('pointerenter',stopAuto,{once:true});
    }
  }
  // Samples pages: iPhone Safari opens PDF links in its viewer even with a download attribute.
  // Preload the PDF and point the button at a file-type copy so tapping it saves the file instead.
  // People arrive here from the email button, so start the download straight away (once per visit);
  // the page stays as a fallback with the button, tips and waitlist.
  function autoDownload(a){
    const key='bm_autodl_'+location.pathname;let done=false;
    try{done=sessionStorage.getItem(key)==='1';sessionStorage.setItem(key,'1');}catch{}
    if(done)return;
    a.click();$('#samples-auto').hidden=false;
  }
  $$('a.samples-download[download]').forEach(a=>{
    if(!window.fetch||!window.URL?.createObjectURL)return;
    fetch(a.getAttribute('href')).then(r=>r.ok?r.blob():Promise.reject()).then(b=>{a.href=URL.createObjectURL(new Blob([b],{type:'application/octet-stream'}));autoDownload(a);}).catch(()=>{});
  });
  // Contact form: messages go to us through Web3Forms, so no email address is shown on the site.
  // Links stay hidden until an access key is set in site-config.json.
  const contactReady=()=>!!(config?.contactForm?.accessKey&&config.contactForm.endpoint);
  function setupContact(){const on=contactReady(),email=config?.businessEmail;$$('[data-contact]').forEach(b=>{if(!on&&email){const a=document.createElement('a');a.href='mailto:'+email;a.className=b.className;a.textContent=b.textContent;b.replaceWith(a);}else b.hidden=!on;});$('#success-help').hidden=!(on||email);}
  function openContact(topic,email){
    const f=$('#contact-form');f.reset();$('#contact-start').hidden=false;$('#contact-done').hidden=true;$('#contact-status').textContent='';
    if(topic)$('#contact-topic').value=topic;if(email)$('#contact-email').value=email;
    openDialog('#contact-dialog');
  }
  document.addEventListener('click',e=>{const b=e.target.closest('[data-contact]');if(!b)return;e.preventDefault();openContact(b.dataset.topic,b.dataset.topic==='samples'?$('#success-email').textContent:'');});
  $('#contact-form').addEventListener('submit',async e=>{
    e.preventDefault();const f=e.target;
    if(!contactReady()){$('#contact-status').textContent='The contact form is being connected. Please try again soon.';return;}
    const btn=$('#contact-submit'),label=btn.textContent,d=Object.fromEntries(new FormData(f)),topic=$('#contact-topic').selectedOptions[0].textContent;
    btn.disabled=true;btn.textContent='Sending…';$('#contact-status').textContent='';
    try{
      const j=await (await fetch(config.contactForm.endpoint,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({access_key:config.contactForm.accessKey,subject:`Braver Mondays website: ${topic}`,from_name:'Braver Mondays website',name:d.name||'(not given)',email:d.email,topic,message:d.message,page:location.pathname,botcheck:d.botcheck||''})})).json();
      if(j.success){$('#contact-start').hidden=true;$('#contact-done').hidden=false;$('#contact-done-title').focus({preventScroll:true});}
      else $('#contact-status').textContent='Sorry, that didn’t send. Please try again in a moment.';
    }catch{$('#contact-status').textContent='Sorry, that didn’t send. Please check your connection and try again.';}
    btn.disabled=false;btn.textContent=label;
  });
  function renderTestimonials(){const container=$('#testimonial-quotes');if(!container)return;container.replaceChildren();const approved=(config.testimonials||[]).filter(t=>t.approved&&t.quote&&t.name);const section=$('#testimonials');section.hidden=approved.length<2;if(section.hidden)return;const eyebrow=document.createElement('p'),heading=document.createElement('h2');eyebrow.className='eyebrow';eyebrow.textContent='FROM BETA READERS';heading.textContent='How it helped at work.';container.append(eyebrow,heading);approved.slice(0,3).forEach(t=>{const figure=document.createElement('figure'),quote=document.createElement('blockquote'),caption=document.createElement('figcaption');quote.textContent=t.quote;caption.textContent=t.name+(t.role?' · '+t.role:'');figure.append(quote,caption);container.append(figure);});$('#testimonials').hidden=!container.childElementCount;}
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
  function renderCatalog(filter='All'){
    const grid=$('#catalog-grid');
    if(!grid||!config)return;
    const products=config.products.filter(p=>filter==='All'||p.category===filter);
    $('#catalog-count').textContent=`${products.length} workbook${products.length===1?'':'s'}`;
    grid.innerHTML=products.map(p=>{
      const planned=p.status==='planned';
      const art=planned?(p.id==='workweek'?artWorkload:artFeedback):`<a href="${escape(p.path)}" aria-label="Explore ${escape(p.title)}"><img src="${escape(p.image)}" alt="${escape(p.title)} workbook cover" width="1200" height="849" loading="lazy"></a>`;
      return `<article class="product-tile">
        <div class="product-art ${planned?escape(p.id):''}">${art}</div>
        <p class="tile-status">${escape(p.category)} · ${planned?'Planned topic':'PDF workbook'}</p>
        <h2>${planned?escape(p.title):`<a href="${escape(p.path)}">${escape(p.title)}</a>`}</h2>
        <p>${escape(p.description)}</p>
        ${planned?'<div class="tile-bottom"><span>Not yet available</span></div>':`
          <button type="button" class="button primary" data-buy="${escape(p.id)}" disabled>Get this workbook, $${escape(String(p.price))}</button>
          <p class="tile-format">Two printable PDFs, a workbook plus a guide. About 60 minutes.</p>
          <div class="tile-bottom"><a href="${escape(p.path)}">Explore workbook ↗︎</a></div>`}
      </article>`;
    }).join('');
    configurePurchases(grid);
  }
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
  function configurePurchases(root=document){
    root.querySelectorAll('[data-buy]').forEach(button=>{
      const product=button.dataset.buy==='bundle'?config.bundle:config.products.find(p=>p.id===button.dataset.buy);
      const ready=!!(config.paymentsEnabled&&product?.checkoutEnabled&&product.checkoutUrl);
      button.disabled=!ready;
      if(!ready)button.title='Purchases are not open yet.';
    });
  }
  document.addEventListener('click',event=>{
    const button=event.target.closest('[data-buy]');
    if(!button)return;
    event.preventDefault();
    const product=button.dataset.buy==='bundle'?config?.bundle:config?.products.find(p=>p.id===button.dataset.buy);
    if(!config?.paymentsEnabled||!product?.checkoutEnabled)return;
    const checkout=new URL(product.checkoutUrl);
    if(checkout.origin!=='https://braver-mondays-checkout.braver-mondays-direct-checkout.workers.dev')return;
    window.location.assign(checkout.href);
  });
  fetch('/site-config.json', {cache:'no-store'}).then(r=>{if(!r.ok)throw Error('Configuration unavailable');return r.json();}).then(c=>{config=c;configurePurchases();configureSignup();setupContact();renderCatalog();renderTestimonials();if(config.metaPixelId&&!config.reviewMode){$('#cookie-banner').hidden=!!consent;startMeasurement();}}).catch(()=>{if($('#catalog-grid'))$('#catalog-grid').innerHTML='<p>Workbook details could not load. <a href="/workbooks/difficult-conversations/">Explore the first workbook</a>.</p>';});
  if('IntersectionObserver'in window){if(!matchMedia('(prefers-reduced-motion: reduce)').matches){document.documentElement.classList.add('js-motion');const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('visible');observer.unobserve(e.target);}}),{threshold:.08});$$('.reveal').forEach(el=>observer.observe(el));}const sticky=$('#mobile-purchase'),cta=$('.hero-actions');
    if(sticky&&cta){
      let pastHero=false,offerVisible=false,footerVisible=false;
      const updateSticky=()=>{sticky.hidden=!pastHero||offerVisible||footerVisible;};
      new IntersectionObserver(entries=>{const e=entries[0];pastHero=!e.isIntersecting&&e.boundingClientRect.top<0;updateSticky();},{threshold:0}).observe(cta);
      const offerButton=$('#offer [data-buy]');
      if(offerButton)new IntersectionObserver(entries=>{offerVisible=entries[0].isIntersecting;updateSticky();},{threshold:0}).observe(offerButton);
      new IntersectionObserver(entries=>{footerVisible=entries[0].isIntersecting;updateSticky();},{threshold:0}).observe($('footer'));
    }}
})();
