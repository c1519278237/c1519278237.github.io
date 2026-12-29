const mast = document.querySelector('.mast');
if (mast) {
  const sections = Array.from(document.querySelectorAll('main .block[id]'), el => {
    const href = ({projects:'/projects/',articles:'/blog/'})[el.id] || '/#' + el.id;
    return {el,link:mast.querySelector('nav a[href="'+href+'"]')};
  });
  let scheduled = false, active;
  const syncHeader = () => {
    scheduled = false;
    mast.classList.toggle('scrolled',scrollY > 9);
    if (!sections.length) return;
    const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 5;
    let current;
    for (const {el,link} of sections) {
      if (atEnd || el.getBoundingClientRect().top <= Math.min(210,innerHeight*.27)) current = link;
    }
    if (active === current) return;
    active?.removeAttribute('aria-current');
    active = current;
    active?.setAttribute('aria-current','location');
  };
  const refresh = () => {
    if (!scheduled) {scheduled = true;requestAnimationFrame(syncHeader)}
  };
  addEventListener('pageshow',refresh);
  addEventListener('resize',refresh);
  addEventListener('scroll',refresh,{passive:true});
  syncHeader();
}
const menu = document.querySelector('.menu');
const nav = document.querySelector('#navigation');
if (menu && nav) {
  menu.hidden = false;
  const setMenu = isOpen => {
    menu.setAttribute('aria-expanded', String(isOpen));
    nav.classList.toggle('open', isOpen);
  };
  menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      setMenu(false);
      menu.focus();
    }
  });
}
const query = document.querySelector('#query');
if (query) {
  query.parentElement.hidden = false;
  const status = document.querySelector('#search-state');
  let pending, index, timer;
  const items = Array.from(document.querySelectorAll('.row'), row => ({
    row, url: row.querySelector('a').pathname, text: row.textContent.toLowerCase()
  }));
  const search = () => {
    const terms = query.value.toLowerCase().trim().split(/\s+/);
    for (const {row, text, url} of items) {
      const haystack = text + ' ' + (index?.get(url) || '');
      row.hidden = !terms.every(term => haystack.includes(term));
    }
    const total = items.filter(x => !x.row.hidden).length;
    document.querySelector('#empty').hidden = total > 0 || Boolean(pending);
    status.textContent = !terms[0] ? '' : pending ? '正在检索全文…' :
      (index ? '全文搜索' : '全文索引暂不可用，已搜索标题、分类和摘要') + ' · ' + total + ' 篇';
  };
  const load = async () => {
    if (pending || index) return;
    const request = pending = new AbortController();
    const timeout = setTimeout(() => request.abort(), 5000);
    search();
    try {
      const response = await fetch('/search.json', {signal:request.signal});
      if (!response.ok) throw Error('index');
      index = new Map((await response.json()).map(x => [x.url, x.text.toLowerCase()]));
    } catch { /* The HTML already has searchable titles and descriptions. */ }
    finally {
      clearTimeout(timeout);
      pending = null;
      search();
    }
  };
  query.addEventListener('focus', load);
  query.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(search, 90);
  });
  window.addEventListener('pageshow', () => query.value && load());
  search();
}
const pause = document.querySelector('.pause');
pause?.addEventListener('click', () => {
  const paused = pause.getAttribute('aria-pressed') === 'false';
  pause.setAttribute('aria-pressed', String(paused));
  pause.setAttribute('aria-label', paused ? '播放动画' : '暂停动画');
  pause.previousElementSibling.textContent = paused ? '已暂停' : '拖动旋转';
  window.dispatchEvent(new CustomEvent('field-pause', {detail:paused}));
});
