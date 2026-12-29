(() => {
  const finder = document.querySelector('.finder');
  if (finder) {
    const terms = finder.querySelector('input');
    const facets = finder.querySelector('.facet');
    const empty = document.querySelector('.none');
    const rows = Array.from(document.querySelectorAll('.entry'), node => ({
      node, group: node.dataset.group, text: (node.textContent + ' ' + node.dataset.tech).toLowerCase()
    }));
    const groups = [...new Set(rows.map(x=>x.group))];
    for (const group of groups) {
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.textContent = group;
      tab.setAttribute('aria-pressed','false');
      facets.append(tab);
    }
    const all = facets.firstElementChild;
    let current = all;
    function filter() {
      const words = terms.value.trim().toLowerCase().split(/\s+/);
      let count = 0;
      for (const row of rows) {
        row.node.hidden = (current !== all && current.textContent !== row.group) || !words.every(t=>row.text.includes(t));
        if (!row.node.hidden) count++;
      }
      finder.querySelector('output').textContent = count+' 项';
      empty.hidden = count !== 0;
    }
    function choose(button) {
      current.setAttribute('aria-pressed','false');
      current = button;
      current.setAttribute('aria-pressed','true');
      filter();
    }
    facets.addEventListener('click', event => {
      if (event.target instanceof HTMLButtonElement) choose(event.target);
    });
    empty.querySelector('button').onclick = () => {terms.value='';choose(all);terms.focus()};
    terms.addEventListener('input',filter);
    window.addEventListener('pageshow', filter);
    finder.hidden = false;
    filter();
  }

  for (const controls of document.querySelectorAll('.capture .chapters')) {
    const video = controls.closest('.capture').querySelector('video');
    if (!video) continue;
    const chapters = Array.from(controls.querySelectorAll('button'));
    controls.hidden = false;
    for (const button of chapters) {
      button.onclick = async () => {
        video.currentTime = Number(button.dataset.time);
        try {await video.play()} catch {video.focus()}
      };
    }
    const update = () => {
      const active = chapters.filter(b=>Number(b.dataset.time)<=video.currentTime).pop();
      chapters.forEach(b=>b.classList.toggle('playing',b===active && !video.ended));
    };
    ['timeupdate','ended','play'].forEach(type=>video.addEventListener(type,update));
  }

  document.querySelectorAll('#demo video').forEach(clip=>{
    clip.addEventListener('play',()=>document.querySelectorAll('#demo video').forEach(other=>{
      if (other!==clip && !other.paused) other.pause();
    }));
  });
  const shots = Array.from(document.querySelectorAll('[data-shot]'));
  if (!shots.length || !window.HTMLDialogElement) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'viewer';
  dialog.setAttribute('aria-label','项目界面大图');
  dialog.innerHTML = '<img alt=""><nav aria-label="切换界面"><button type="button">← 上一张</button><span aria-live="polite"></span><button type="button">下一张 →</button><button type="button" class="close">关闭 ×</button></nav>';
  document.body.append(dialog);
  const img = dialog.querySelector('img');
  const label = dialog.querySelector('span');
  const [prev,next,close] = dialog.querySelectorAll('button');
  next.hidden = prev.hidden = shots.length < 2;
  let index = 0;
  const display = n => {
    index = (n+shots.length)%shots.length;
    const shot = shots[index];
    img.alt = shot.querySelector('img')?.alt || shot.textContent.trim();
    img.src = shot.href;
    label.textContent = shots.length > 1 ? (index+1)+' / '+shots.length : '';
  };
  shots.forEach((shot,n) => {
    shot.setAttribute('aria-haspopup','dialog');
    shot.addEventListener('click',e=>{
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !dialog.showModal) return;
      e.preventDefault();
      display(n);
      dialog.showModal();
    });
  });
  prev.onclick = () => display(index-1);
  next.onclick = () => display(index+1);
  close.onclick = () => dialog.close();
  dialog.addEventListener('click',e=>{if(e.target===dialog) dialog.close()});
  dialog.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft') display(index-1);
    if(e.key==='ArrowRight') display(index+1);
  });
})();
