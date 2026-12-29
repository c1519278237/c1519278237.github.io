(() => {
  const root = document.querySelector('.showcase');
  if (!root) return;
  const track = root.querySelector('.projects');
  const slides = Array.from(track.children);
  if (!slides.length) return;
  const controls = root.querySelector('.deck-controls');
  const rail = root.querySelector('.film');
  const count = controls.querySelector('output');
  const small = matchMedia('(max-width:760px)');
  const motion = matchMedia('(prefers-reduced-motion:reduce)');
  const home = !!root.closest('#projects');
  const wrap = n => (n % slides.length + slides.length) % slides.length;
  const pad = n => String(n).padStart(2,'0');
  let index = 0;
  const thumbs = slides.map((slide,i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label','切换到'+slide.getAttribute('aria-label'));
    const img = slide.querySelector('img').cloneNode();
    img.alt = '';
    img.loading = 'lazy';
    const name = document.createElement('span');
    name.textContent = slide.dataset.label;
    b.append(img,name);
    b.addEventListener('click',()=>select(i));
    rail.append(b);
    return b;
  });
  controls.hidden = rail.hidden = slides.length < 2;

  function select(n, animate=true) {
    const dir = Math.sign(n-index);
    index = wrap(n);
    const double = home && !small.matches && slides.length>1;
    for (const [i,slide] of slides.entries()) {
      const primary = i===index;
      const secondary = double && i===wrap(index+1);
      slide.hidden = !primary && !secondary;
      slide.style.order = secondary?'1':'0';
      thumbs[i].setAttribute('aria-pressed',String(primary));
      thumbs[i].classList.toggle('also',secondary);
      if (!slide.hidden && animate && dir && !motion.matches && slide.animate) {
        slide.getAnimations().filter(a=>a.id==='switch').forEach(a=>a.cancel());
        slide.animate([
          {opacity:.18,transform:'translateX('+(dir*42)+'px)'},
          {opacity:1,transform:'translateX(0)'}
        ],{id:'switch',duration:400,easing:'cubic-bezier(.18,.8,.25,1)'});
        const image=slide.querySelector('.cover img');
        image.animate([{opacity:.65,translate:(dir*18)+'px 0'},{opacity:1,translate:'0 0'}],{duration:430,easing:'ease-out'});
      }
    }
    count.textContent = pad(index+1)+' / '+pad(slides.length);
    count.setAttribute('aria-label','第 '+(index+1)+' 项，共 '+slides.length+' 项，'+slides[index].dataset.label);
    const tab = thumbs[index];
    const delta = tab.getBoundingClientRect().left - rail.getBoundingClientRect().left;
    if (delta < 0 || delta + tab.offsetWidth > rail.clientWidth)
      rail.scrollBy({left:delta + (tab.offsetWidth-rail.clientWidth)/2,behavior:motion.matches?'instant':'smooth'});
  }

  controls.querySelector('.deck-back').onclick=()=>select(index-1);
  controls.querySelector('.deck-next').onclick=()=>select(index+1);
  root.addEventListener('keydown', e=>{
    if(e.altKey || e.ctrlKey || e.metaKey || !['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
    e.preventDefault();
    const focusSlide = track.contains(e.target);
    const focusFilm = rail.contains(e.target);
    select(e.key==='Home'?0:e.key==='End'?slides.length-1:index+(e.key==='ArrowRight'?1:-1));
    if(focusFilm) thumbs[index].focus({preventScroll:true});
    if(focusSlide) slides[index].querySelector('h3 a').focus({preventScroll:true});
  });

  let drag, block=false;
  track.addEventListener('pointerdown',e=>{
    block=false;
    const cover=e.target.closest('.cover');
    if(!cover || !e.isPrimary || e.button!==0) return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,cover};
    cover.setPointerCapture(e.pointerId);
  });
  track.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId) return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(Math.abs(dx)<8 || Math.abs(dx)<Math.abs(dy))return;
    block=true;
    if(!motion.matches)drag.cover.style.translate=Math.max(-50,Math.min(50,dx*.36))+'px 0';
  });
  const end=e=>{
    if(drag?.id!==e.pointerId) return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    drag.cover.style.translate='';
    drag=null;
    if(e.type==='pointerup' && Math.abs(dx)>38 && Math.abs(dx)>Math.abs(dy)*1.25) {
      block=true;
      select(index-Math.sign(dx));
    }
  };
  ['pointerup','pointercancel','lostpointercapture'].forEach(name=>track.addEventListener(name,end));
  track.addEventListener('click',e=>{if(block&&e.detail){e.preventDefault();block=false}},true);
  small.addEventListener('change',()=>select(index,false));
  select(0,false);
})();
