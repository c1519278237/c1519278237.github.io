(() => {
  const root = document.querySelector('#stack .skills');
  if (!root || root.classList.contains('is-ready')) return;
  const panels = [...root.querySelectorAll('article[data-topic]')];
  if (!panels.length) return;
  const list = document.createElement('div');
  list.className = 'skills-tabs';
  list.setAttribute('role', 'tablist');
  list.setAttribute('aria-label', '能力方向');
  const buttons = panels.map((panel, i) => {
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.id = panel.id + '-tab';
    tab.textContent = panel.dataset.topic;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panel.id);
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    panel.tabIndex = 0;
    tab.addEventListener('click', () => select(i));
    list.append(tab);
    return tab;
  });
  root.prepend(list);
  root.classList.add('is-ready');
  let current = 0;
  function position() {
    const tab = buttons[current];
    list.setAttribute('aria-orientation', buttons[1].offsetLeft === buttons[0].offsetLeft ? 'vertical' : 'horizontal');
    list.style.setProperty('--sx', tab.offsetLeft + 'px');
    list.style.setProperty('--sy', tab.offsetTop + 'px');
    list.style.setProperty('--sw', tab.offsetWidth + 'px');
    list.style.setProperty('--sh', tab.offsetHeight + 'px');
  }
  function select(index) {
    current = index;
    buttons.forEach((tab, i) => {
      tab.tabIndex = i === current ? 0 : -1;
      tab.setAttribute('aria-selected', String(i === current));
      panels[i].classList.toggle('is-active', i === current);
      panels[i].setAttribute('aria-hidden', String(i !== current));
      panels[i].inert = i !== current;
    });
    position();
  }
  list.addEventListener('keydown', event => {
    if (event.altKey || event.metaKey || event.ctrlKey) return;
    const step = list.getAttribute('aria-orientation') === 'vertical' ? 1 : 2;
    const moves = {
      ArrowLeft: current - 1, ArrowRight: current + 1,
      ArrowUp: current - step, ArrowDown: current + step,
      Home: 0, End: buttons.length - 1
    };
    if (!Object.hasOwn(moves, event.key)) return;
    event.preventDefault();
    select((moves[event.key] + buttons.length) % buttons.length);
    buttons[current].focus();
  });
  select(0);
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(position);
    observer.observe(list);
    buttons.forEach(button => observer.observe(button));
  } else {
    window.addEventListener('resize', position);
  }
})();
