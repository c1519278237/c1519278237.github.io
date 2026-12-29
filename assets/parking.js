(() => {
  const by = id => document.getElementById('park-' + id);
  const lot = by('lot'), day = by('day'), step = by('step'), svg = by('plot'), status = by('status');
  if (!svg) return;
  const colors = ['#17324f', '#315ef8', '#12816c'];
  let data, rows, xs = [], ys, cursor, markers;
  function elem(tag, attrs, text) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    if (text) node.textContent = text;
    svg.appendChild(node);
    return node;
  }
  function focus(i) {
    i = Math.max(0, Math.min(rows.length - 1, i));
    step.value = i;
    const [time, actual, predicted, weekly, hit] = rows[i];
    cursor.setAttribute('x1', xs[i]);
    cursor.setAttribute('x2', xs[i]);
    markers.forEach((node, j) => {
      node.setAttribute('cx', xs[i]);
      node.setAttribute('cy', ys(rows[i][j + 1]));
    });
    by('reading').textContent = time + '　实际 ' + actual + '　Prophet ' + predicted.toFixed(1) +
      '　上周同期法 ' + weekly + (hit ? '' : '（回退到末次读数）');
  }
  function draw() {
    if (!rows?.length) return;
    const w = svg.clientWidth, right = w - 21, left = 44;
    if (right <= left) return;
    svg.replaceChildren();
    const values = rows.flatMap(row => row.slice(1, 4));
    const min = Math.min(0, Math.floor(Math.min(...values)));
    const high = Math.ceil(Math.max(...values, 1) / 4) * 4;
    ys = y => 217 - 193 * (y - min) / (high - min);
    const times = rows.map(([t]) => +t.slice(0, 2) * 60 + +t.slice(3));
    const span = times.at(-1) - times[0];
    xs = times.map(t => left + (right - left) * (span ? (t - times[0]) / span : 0.5));
    for (let j = 0; j <= 4; j++) {
      const val = Math.round(min + (high - min) * j / 4), y = ys(val);
      elem('line', {x1:left,x2:right,y1:y,y2:y,stroke:'#dce6ef'});
      elem('text', {x:left-8,y:y+4,'text-anchor':'end'}, String(val));
    }
    let last = -100;
    xs.forEach((x,i) => {
      if (x - last < 60 || (i !== xs.length - 1 && right - x < 60)) return;
      elem('text', {x,y:239,'text-anchor':'middle'}, rows[i][0]);
      last = x;
    });
    colors.forEach((color,j) => {
      const points = rows.map((r,i) => xs[i]+','+ys(r[j+1])).join(' ');
      elem('polyline', {points,stroke:color,'stroke-width':j?2:3,fill:'none','stroke-linejoin':'round',
                        'stroke-dasharray':j===2?'5 4':'none'});
    });
    cursor = elem('line',{y1:14,y2:218,stroke:'#73859c','stroke-dasharray':'2 3'});
    markers = colors.map(fill => elem('circle', {r:4,fill,stroke:'#fff','stroke-width':1.5}));
    focus(Number(step.value));
  }
  function updateDay() {
    rows = data[lot.value].days[day.value];
    step.max = rows.length - 1;
    step.value = Math.floor(rows.length / 2);
    draw();
  }
  function updateLot() {
    const item = data[lot.value], selected = day.value;
    day.replaceChildren(...Object.keys(item.days).map(k => new Option(k,k)));
    if (item.days[selected]) day.value = selected;
    status.textContent = '容量 ' + item.capacity + ' 个车位 · 该场库留出周平均绝对误差　Prophet ' +
      item.mae.prophet.toFixed(2) + '，上周同期法 ' + item.mae.weekly.toFixed(2);
    updateDay();
  }
  async function load() {
    try {
      const res = await fetch('/assets/parking-series.json');
      if (!res.ok) throw Error();
      data = await res.json();
      lot.replaceChildren(...Object.keys(data).map(k => new Option(k,k)));
      by('panel').hidden = false;
      document.querySelector('.park-filters').hidden = false;
      updateLot();
      lot.onchange = updateLot;
      day.onchange = updateDay;
      step.oninput = () => focus(Number(step.value));
      const point = e => {
        const x = e.clientX - svg.getBoundingClientRect().left;
        focus(xs.reduce((i,v,j) => Math.abs(v-x) < Math.abs(xs[i]-x) ? j : i, 0));
      };
      svg.onpointerdown = point;
      svg.onpointermove = e => { if (e.pointerType === 'mouse') point(e); };
      new ResizeObserver(draw).observe(svg);
    } catch {
      by('panel').hidden = true;
      document.querySelector('.park-filters').hidden = true;
      const retry = document.createElement('button');
      retry.textContent = '重新加载';
      retry.onclick = () => { status.textContent = '正在加载…'; load(); };
      status.replaceChildren('图表暂时无法载入，可查看下方回测明细。', retry);
    }
  }
  load();
})();
