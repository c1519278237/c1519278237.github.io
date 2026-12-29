(() => {
  const modal = document.querySelector('.diagram-view');
  if (!modal?.showModal) return;
  const diagrams = Array.from(document.querySelectorAll('.arch-image'));
  const pane = modal.querySelector('.map-pane'), img = pane.querySelector('img');
  const tabs = Array.from(modal.querySelectorAll('[data-map]'));
  const tool = key => modal.querySelector('[data-tool="' + key + '"]');
  let selected = 0, zoom = 1, drag;
  function resize(next, reset = false) {
    const cw = pane.clientWidth, ch = pane.clientHeight;
    const x = (pane.scrollLeft + cw/2) / pane.scrollWidth;
    const y = (pane.scrollTop + ch/2) / pane.scrollHeight;
    zoom = Math.max(1, Math.min(6,next));
    img.style.width = (zoom*100) + '%';
    pane.scrollLeft = reset ? 0 : x*pane.scrollWidth-cw/2;
    pane.scrollTop = reset ? 0 : y*pane.scrollHeight-ch/2;
    tool('minus').disabled = zoom <= 1;
    tool('plus').disabled = zoom >= 6;
  }
  function select(i) {
    selected = i;
    tabs.forEach((b,n) => b.setAttribute('aria-pressed',String(i===n)));
    const original = diagrams[i].querySelector('img');
    img.src = original.src;
    img.alt = original.alt;
    resize(Math.max(1,940 / Math.max(1,pane.clientWidth)),true);
  }
  diagrams.forEach((a,i) => {
    a.setAttribute('aria-haspopup','dialog');
    a.addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      modal.showModal();
      select(i);
      pane.focus({preventScroll:true});
    });
  });
  tabs.forEach((b,i) => b.onclick = () => select(i));
  tool('minus').onclick = () => resize(zoom/1.35);
  tool('plus').onclick = () => resize(zoom*1.35);
  tool('fit').onclick = () => resize(1,true);
  tool('close').onclick = () => modal.close();
  modal.onkeydown = e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      select(1-selected);
    }
    if (e.key === '+') resize(zoom*1.35);
    if (e.key === '-') resize(zoom/1.35);
  };
  pane.onpointerdown = e => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || e.target !== img) return;
    pane.setPointerCapture(e.pointerId);
    pane.classList.add('dragging');
    drag = {x:e.clientX+pane.scrollLeft,y:e.clientY+pane.scrollTop};
  };
  pane.onpointermove = e => {
    if (!drag) return;
    pane.scrollLeft = drag.x - e.clientX;
    pane.scrollTop = drag.y - e.clientY;
  };
  pane.onlostpointercapture = () => {
    drag = null;
    pane.classList.remove('dragging');
  };
})();
