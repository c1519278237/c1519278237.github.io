(() => {
  const demo = document.querySelector('.rag-demo');
  if (!demo) return;
  const slider = demo.querySelector('input');
  const button = demo.querySelector('button');
  const value = demo.querySelector('b');
  const list = demo.querySelector('.rag-list');
  const status = demo.querySelector('.rag-status');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const grams = ['周日', '日电', '电话'];
  let allowed = true;
  const records = [
    { title: '家庭日程', text: '周日晚上打电话' },
    { title: '我的笔记', text: '给姐姐打电话', cosine: 0.68 }
  ];
  for (const item of records) {
    const row = document.createElement('div');
    row.className = 'rag-row';
    row.setAttribute('role', 'listitem');
    row.innerHTML = '<span class="rag-rank"></span><div><b></b><div class="rag-detail"></div></div><strong></strong><div class="rag-track"><i></i></div>';
    row.querySelector('b').textContent = item.title;
    item.row = row;
    list.append(row);
  }

  function render() {
    const cosine = Number(slider.value);
    value.textContent = cosine.toFixed(2);
    slider.disabled = !allowed;
    button.textContent = allowed ? '撤回授权' : '重新授权';
    const ranked = [];
    for (const item of records) {
      const { row, text } = item;
      if (!allowed && item === records[0]) {
        row.hidden = true;
        row.querySelector('strong').textContent = '';
        row.querySelector('.rag-detail').textContent = '';
        row.querySelector('i').style.transform = 'scaleX(0)';
        continue;
      }
      const similarity = item.cosine ?? cosine;
      const hits = grams.filter(pair => text.includes(pair)).length;
      const score = 0.65 * similarity + 0.35 * (hits / grams.length);
      row.hidden = false;
      row.querySelector('.rag-detail').textContent =
        text + ' · 相似度 ' + similarity.toFixed(2) + ' · 覆盖 ' + hits + '/3';
      row.querySelector('strong').textContent = score.toFixed(4);
      row.querySelector('i').style.transform = 'scaleX(' + score + ')';
      ranked.push({ row, score });
    }
    ranked.sort((a, b) => b.score - a.score);
    if (list.firstElementChild !== ranked[0].row) {
      const tops = ranked.map(({ row }) => row.getBoundingClientRect().top);
      list.prepend(ranked[0].row);
      if (!motion.matches && ranked.length > 1) {
        ranked.forEach(({ row }, index) => {
          const dy = tops[index] - row.getBoundingClientRect().top;
          row.animate([{ transform: 'translateY(' + dy + 'px)' }, { transform: 'none' }],
            { duration: 280, easing: 'ease-out' });
        });
      }
    }
    ranked.forEach(({ row }, index) => {
      row.querySelector('.rag-rank').textContent = index + 1;
    });
    const message = allowed
      ? '已授权 · 家庭日程排名第 ' + (ranked[0].row === records[0].row ? 1 : 2) + '。'
      : '授权已撤回 · 家庭日程已排除，不参与评分。';
    if (status.textContent !== message) status.textContent = message;
  }
  slider.addEventListener('input', render);
  button.addEventListener('click', () => {
    allowed = !allowed;
    render();
  });
  render();
  demo.hidden = false;
})();
