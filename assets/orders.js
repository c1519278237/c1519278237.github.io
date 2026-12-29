(() => {
  const root = document.querySelector('[data-orders]');
  if (!root) return;

  // Zero-based offsets in the captured HTTP exchange log, not simulated state changes.
  const scenarios = [
    ['取消后确认', '取消后再次确认，订单仍为已取消', '订单 1 已完成支付。取消后再次确认收到 409，最后一次查单返回状态 2。', 10,
      [6, '支付订单'], [8, '核对已支付'], [9, '取消订单'], [10, '再次确认'], [11, '查单核对终态']],
    ['并发支付', '四次并发支付，只有一次成功', '四个请求同时对订单 4 发起支付，另三次收到 409。列表按响应记录顺序展示。', 23,
      [22, '创建订单 4'], [23, '支付请求 A'], [24, '支付请求 B'], [25, '支付请求 C'], [26, '支付请求 D']],
    ['确认与取消', '确认与取消同时提交，确认成功', '两个请求都要求订单 4 处于已支付状态。本次确认先写入，取消返回 409，查单显示状态 1。', 28,
      [27, '并发请求 · 确认'], [28, '并发请求 · 取消'], [29, '核对订单 4']],
    ['门店查单', '两家门店分别查到自己的订单', '订单 1 含两件东店商品，订单 2 只传顾客与门店编号。可对比两次下单的请求体和门店返回的明细。', 0,
      [0, '东店带商品下单'], [1, '西店仅传编号'], [2, '查询东店'], [3, '读取订单 1 明细'], [4, '查询西店']],
    ['状态校验', '未支付不能确认，已支付不能再付', '订单 1 在支付前尝试确认、在支付后再次付款，两次都收到 409。订单 2 确认后尝试取消也被拒绝。', 5,
      [5, '未支付先确认'], [6, '支付订单 1'], [7, '重复支付'], [12, '支付订单 2'], [13, '确认订单 2'], [14, '确认后取消'], [15, '核对订单 2']],
    ['软删除', '删除未支付订单后，支付返回 404', '订单 3 创建后未支付，服务允许软删除。支付接口随后将它视为不可用的订单。', 18,
      [16, '创建订单 3'], [17, '软删除'], [18, '删除后支付']],
    ['输入校验', '错误编号和缺失记录有不同响应', '编号为零属于参数错误，返回 400。跨店商品和不存在的顾客都返回 404，响应体说明具体原因。', 20,
      [19, '门店编号为零'], [20, '跨店商品'], [21, '顾客不存在']]
  ];
  const find = selector => root.querySelector(selector);
  const pick = find('.order-pick');
  const steps = find('.order-steps');
  const detail = find('.order-detail');
  const pre = find('pre');
  const button = (name, onClick) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.textContent = name;
    el.addEventListener('click', onClick);
    return el;
  };
  function activate(group, current) {
    for (const el of group.children) el.setAttribute('aria-pressed', String(el === current));
  }
  for (const group of [pick, steps]) {
    group.addEventListener('keydown', e => {
      const items = Array.from(group.children);
      const i = items.indexOf(e.target);
      if (i < 0) return;
      const index = {ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: items.length - 1};
      if (group === steps) Object.assign(index, {ArrowUp: i - 1, ArrowDown: i + 1});
      if (!Object.hasOwn(index, e.key)) return;
      e.preventDefault();
      const next = items[(index[e.key] + items.length) % items.length];
      next.focus();
      next.click();
    });
  }
  function show(row, index, name, active) {
    activate(steps, active);
    const status = find('.order-detail span');
    status.textContent = 'HTTP ' + row.status;
    status.dataset.ok = String(row.status === 200);
    find('.order-detail strong').textContent = '记录 ' + String(index + 1).padStart(2, '0') + '  /  ' + name;
    const method = document.createElement('b');
    method.textContent = row.method;
    find('code').replaceChildren(method, row.path);
    pre.replaceChildren();
    const field = (heading, body) => {
      const tag = document.createElement('span');
      tag.textContent = heading;
      pre.append(tag, typeof body === 'string' ? body : JSON.stringify(body, null, 2));
    };
    if (row.body !== null) field('请求体', row.body);
    field('响应体', row.response);
    pre.scrollTop = 0;
    detail.classList.remove('order-enter');
    void detail.offsetWidth;
    detail.classList.add('order-enter');
  }
  async function render() {
    const response = await fetch('/assets/orders-requests.json');
    if (!response.ok) throw Error();
    const rows = await response.json();
    if (rows.length !== 30 || !rows.every(row => row.path && row.method && row.status)) throw Error();
    scenarios.forEach(([label, title, summary, start, ...events]) => {
      const tab = button(label, () => {
        activate(pick, tab);
        find('h3').textContent = title;
        find('p').textContent = summary;
        steps.replaceChildren();
        for (const [index, name] of events) {
          const row = rows[index];
          const choice = button(name, () => show(row, index, name, choice));
          const badge = document.createElement('span');
          badge.textContent = row.status;
          badge.dataset.ok = String(row.status === 200);
          choice.append(badge);
          steps.append(choice);
          if (index === start) choice.click();
        }
      });
      pick.append(tab);
    });
    pick.firstChild.click();
  }
  render().catch(() => {
    const link = document.createElement('a');
    link.href = '/assets/orders-requests.json';
    link.textContent = '打开原始请求与响应';
    root.replaceChildren('回放数据加载失败。', link);
  });
})();
