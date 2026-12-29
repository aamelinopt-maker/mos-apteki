/* Native source interactions; shared menu, privacy and proposal contract stay shared. */
(() => {
  'use strict';
  const main = document.querySelector('.partner-original');
  if (!main) return;
  const hero=main.querySelector('.hero__inner');
  const heroContent=hero?.querySelector('.hero__content');
  const heroForm=hero?.querySelector('.hero-form');
  const heroDescription=heroContent?.querySelector('.hero__sub');
  if(hero && heroContent && heroForm && heroDescription){
    const mobileHero=matchMedia('(max-width:767px)');
    const heading=heroContent.querySelector('h1');
    const benefits=heroContent.querySelector('.hero__benefits');
    const stats=heroContent.querySelector('.hero__stats');
    const lead=document.createElement('div');
    lead.className='partner-mobile-lead';
    const trigger=document.createElement('button');
    trigger.type='button';trigger.className='button partner-mobile-proposal';
    trigger.setAttribute('aria-haspopup','dialog');
    trigger.setAttribute('aria-controls','partner-proposal-dialog');
    trigger.innerHTML='Стать партнёром сети <svg class="icon" aria-hidden="true"><use href="#arrow-up"></use></svg>';
    const dialog=document.createElement('dialog');
    dialog.id='partner-proposal-dialog';dialog.className='mobile-sheet partner-proposal-dialog';dialog.dataset.panel='menu';
    dialog.setAttribute('aria-labelledby','partner-proposal-title');
    dialog.innerHTML='<div class="mobile-sheet__heading"><h2 id="partner-proposal-title">Стать партнёром сети</h2><button class="mobile-sheet__close" type="button" aria-label="Закрыть форму"><svg class="icon" aria-hidden="true"><use href="#close"></use></svg></button></div>';
    main.append(dialog);
    function openProposal(){
      if(!mobileHero.matches || dialog.open)return;
      dialog.showModal();document.documentElement.classList.add('partner-proposal-open');
      const form=heroForm.querySelector('form');
      form.getAnimations().forEach(a=>a.finish());
      form.classList.remove('motion-pending');
    }
    trigger.addEventListener('click',openProposal);
    dialog.querySelector('button').addEventListener('click',()=>dialog.close());
    dialog.addEventListener('close',()=>document.documentElement.classList.remove('partner-proposal-open'));
    // Links from the shared contacts sheet open the same form.
    document.addEventListener('click',event=>{
      const link=event.target.closest('a[href="#proposal-form"],[data-mobile-form]');
      if(!mobileHero.matches || !link || link.getAttribute('href')!=='#proposal-form')return;
      event.preventDefault();event.stopImmediatePropagation();
      const sheet=document.getElementById('mobile-sheet');
      if(sheet?.open){sheet.addEventListener('close',openProposal,{once:true});sheet.close();}else openProposal();
    },true);
    let pending=false;
    function fitLead(){
      if(!mobileHero.matches || dialog.open)return;
      const bar=document.querySelector('.mobile-bottom-nav');
      const available=Math.max(0,innerHeight-(bar?.getBoundingClientRect().height||58)-16-(lead.getBoundingClientRect().top+scrollY));
      lead.style.minHeight=available+'px';
      const gap=parseFloat(getComputedStyle(lead).gap)||16;
      let required=trigger.getBoundingClientRect().height;
      const before=[],after=[];
      let full=false;
      for(const block of [heading,heroDescription,stats,benefits]){
        const height=block.getBoundingClientRect().height;
        if(!full && required+height+gap<=available){
          before.push(block);required+=height+gap;
        }else{full=true;after.push(block);}
      }
      // Preserve the text order on both sides of the first-screen button.
      lead.replaceChildren(...before,trigger);
      lead.after(...after);
    }
    function scheduleFit(){if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;fitLead();});}
    function arrangeHero(){
      if(mobileHero.matches){
        heroContent.prepend(lead);lead.append(heading,trigger);
        lead.after(heroDescription,stats,benefits);
        dialog.append(heroForm);fitLead();
      }else{
        if(dialog.open)dialog.close();
        heroContent.prepend(heading);heading.after(heroDescription,benefits,stats);
        lead.remove();hero.append(heroForm);
      }
    }
    mobileHero.addEventListener('change',arrangeHero);
    window.addEventListener('resize',scheduleFit,{passive:true});
    const resize=new ResizeObserver(scheduleFit);
    [heading,benefits,stats,heroDescription,trigger,document.querySelector('.header'),document.querySelector('.mobile-bottom-nav')].filter(Boolean).forEach(e=>resize.observe(e));
    document.fonts.ready.then(scheduleFit);
    arrangeHero();
  }
  const videoLink=main.querySelector('[data-company-video]');
  const videoDialog=main.querySelector('#company-video-dialog');
  if(videoLink && videoDialog) {
    const video=videoDialog.querySelector('video');
    const error=videoDialog.querySelector('.company-video-error');
    let previousOverflow='';
    videoLink.addEventListener('click',event=>{
      event.preventDefault();
      if(videoDialog.open)return;
      error.hidden=true;
      previousOverflow=document.documentElement.style.overflow;
      videoDialog.showModal();
      document.documentElement.style.overflow='hidden';
      video.src=videoLink.href;
      video.play().catch(()=>{});
    });
    videoDialog.querySelector('.dialog-close').addEventListener('click',()=>videoDialog.close());
    videoDialog.addEventListener('click',event=>{
      const box=videoDialog.getBoundingClientRect();
      if(event.target===videoDialog && (event.clientX<box.left || event.clientX>box.right || event.clientY<box.top || event.clientY>box.bottom))videoDialog.close();
    });
    videoDialog.addEventListener('close',()=>{
      video.pause();
      video.removeAttribute('src');
      video.load();
      document.documentElement.style.overflow=previousOverflow;
    });
    video.addEventListener('error',()=>{if(videoDialog.open && video.hasAttribute('src'))error.hidden=false;});
  }
  const tabs = [...main.querySelectorAll('.adformats-tab-btn')];
  const formats = {lightboxes:'lightbox',rollaps:'rollup',posters:'poster',mockups:'display'};
  function selectTab(button) {
    tabs.forEach(tab => {
      const active=tab===button;tab.classList.toggle('active',active);tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;
      const panel=document.getElementById(tab.getAttribute('aria-controls'));panel.setAttribute('aria-hidden',String(!active));panel.classList.toggle('active',active);
    });
    const format=main.querySelector('[name=format]');if(format)format.value=formats[button.dataset.format];
  }
  tabs.forEach((tab,index)=>{
    tab.addEventListener('click',()=>selectTab(tab));
    tab.addEventListener('keydown',event=>{
      let next;if(event.key==='ArrowRight')next=(index+1)%tabs.length;if(event.key==='ArrowLeft')next=(index+tabs.length-1)%tabs.length;if(event.key==='Home')next=0;if(event.key==='End')next=tabs.length-1;
      if(next===undefined)return;event.preventDefault();tabs[next].focus();selectTab(tabs[next]);
    });
  });
  if(tabs[0])selectTab(tabs[0]);
  main.querySelector('#proposal-form')?.addEventListener('reset',()=>queueMicrotask(()=>selectTab(tabs.find(t=>t.classList.contains('active'))||tabs[0])));
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const answers = new Map();
  main.querySelectorAll('.faq-question').forEach(button=>button.addEventListener('click',()=>{
    const answer=document.getElementById(button.getAttribute('aria-controls'));
    const open=button.getAttribute('aria-expanded')!=='true';
    // Capture the current frame before cancelling, so rapid toggles stay smooth.
    const before=getComputedStyle(answer);
    const start={height:answer.hidden?'0px':`${answer.getBoundingClientRect().height}px`,paddingTop:answer.hidden?'0px':before.paddingTop,paddingBottom:answer.hidden?'0px':before.paddingBottom,opacity:answer.hidden?'0':before.opacity};
    answers.get(answer)?.cancel();answers.delete(answer);
    button.setAttribute('aria-expanded',String(open));button.closest('.faq-item').classList.toggle('open',open);
    answer.inert=!open;
    if(reducedMotion.matches||!answer.animate){answer.hidden=!open;return;}
    answer.hidden=false;
    const natural=getComputedStyle(answer);
    const end=open?{height:`${answer.getBoundingClientRect().height}px`,paddingTop:natural.paddingTop,paddingBottom:natural.paddingBottom,opacity:'1'}:{height:'0px',paddingTop:'0px',paddingBottom:'0px',opacity:'0'};
    const animation=answer.animate([start,end],{duration:350,easing:'cubic-bezier(.22,1,.36,1)',fill:'both'});
    answers.set(answer,animation);
    animation.addEventListener('finish',()=>{
      if(answers.get(answer)!==animation)return;
      answer.hidden=!open;answers.delete(answer);animation.cancel();
    },{once:true});
  }));
  reducedMotion.addEventListener('change',()=>{if(reducedMotion.matches)answers.forEach(animation=>animation.finish());});
  const nav=main.querySelector('.anchor-nav');
  if(nav){
    new ResizeObserver(()=>main.style.setProperty('--partner-anchor-height',`${Math.ceil(nav.getBoundingClientRect().height)}px`)).observe(nav);
    const links=[...nav.querySelectorAll('a[href^="#"]')];
    const strip=nav.querySelector('.anchor-nav__inner');
    const mobile=matchMedia('(max-width:767px)');
    function revealCurrentLink(link){
      if(!strip || !link || !mobile.matches)return;
      const view=strip.getBoundingClientRect();
      const item=link.getBoundingClientRect();
      const inset=12;
      const delta=item.left<view.left+inset?item.left-view.left-inset:item.right>view.right-inset?item.right-view.right+inset:0;
      if(Math.abs(delta)<1)return;
      const left=Math.max(0,Math.min(strip.scrollWidth-strip.clientWidth,strip.scrollLeft+delta));
      strip.scrollTo({left,behavior:reducedMotion.matches?'instant':'smooth'});
    }
    window.addEventListener('resize',()=>revealCurrentLink(links.find(a=>a.classList.contains('active'))),{passive:true});
    const observer=new IntersectionObserver(entries=>{
      const current=entries.find(e=>e.isIntersecting);if(!current)return;
      links.forEach(a=>{const active=a.hash==='#'+current.target.id;a.classList.toggle('active',active);if(active){a.setAttribute('aria-current','location');revealCurrentLink(a);}else a.removeAttribute('aria-current');});
    },{rootMargin:'-20% 0px -65% 0px'});
    links.forEach(a=>{const target=document.getElementById(a.hash.slice(1));if(target)observer.observe(target);});
  }
})();
