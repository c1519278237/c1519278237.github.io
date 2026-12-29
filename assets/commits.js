(() => {
  const triggers = document.querySelectorAll('button.history[data-repo]');
  if (!triggers.length) return;

  const owner = 'c1519278237';
  const snapshots = {
    Alove: [
      ['446d3a5b417378e9c97ba7660fe668fafbafad77', '2026-12-29T13:07:49Z', 'Sync Guiyin desktop and web portal with local launcher, shared chat history and API tests'],
      ['704683edce1ee7155d919b710462bbfadab546c4', '2026-09-01T20:39:29+08:00', 'feat: complete RAG voice cloning and quick family calls'],
      ['9cb5901cf3b1b5478eccb33cb7ed346fea7a29e7', '2026-09-01T17:18:45+08:00', 'feat: enable DeepSeek vision conversations']
    ],
    qyqx: [
      ['27155728764066d15761eca70b5b4629094620a2', '2026-12-29T21:45:26+08:00', 'Separate forecasts from recorded counts, test the view mapping and document both architectures'],
      ['4b0a0472d685585173377e27dbca754a542cb664', '2026-12-29T21:31:28+08:00', 'Restore QYQX parking clients, services, verified UCI data and reproducible integration tests']
    ],
    FtoF: [
      ['4620c24c6ed352a2fe8a8e8c234b4bb1b0689882', '2026-09-09T10:36:38+08:00', 'feat: integrate real-time facial expression analysis'],
      ['276c4fc811c55dc323b200b55f3c9bf043e31bc8', '2026-09-06T19:33:16+08:00', 'feat: add multi-round interviews and VRM digital interviewer']
    ]
  };
  const projects = Object.keys(snapshots);
  const base = 'https://github.com/' + owner + '/';
  const dateFormat = new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Asia/Shanghai'
  });

  function element(tag, name, label) {
    const node = document.createElement(tag);
    node.className = 'gh-' + name;
    if (label) node.textContent = label;
    return node;
  }

  const dialog = element('dialog', 'dialog');
  const header = element('div', 'header');
  const title = element('h2', 'title', '我的提交记录');
  title.id = 'gh-title';
  dialog.setAttribute('aria-labelledby', title.id);
  const close = element('button', 'close', '×');
  close.setAttribute('aria-label', '关闭提交记录');
  close.autofocus = true;
  header.append(title, close);
  const switcher = element('div', 'switch');
  switcher.setAttribute('role', 'group');
  switcher.setAttribute('aria-label', '切换项目');
  const buttons = projects.map(name => {
    const button = element('button', 'project', name);
    button.onclick = () => { if (repo !== name) load(name); };
    switcher.append(button);
    return button;
  });
  const bar = element('div', 'bar');
  const status = element('span', 'status');
  status.setAttribute('role', 'status');
  const refresh = element('button', 'refresh', '刷新');
  bar.append(status, refresh);
  const list = element('ol', 'list');
  list.setAttribute('aria-label', '公开提交');
  const all = element('a', 'all', '在 GitHub 查看全部提交 ↗');
  all.target = '_blank';
  all.rel = 'noopener noreferrer';
  dialog.append(header, switcher, bar, list, all);
  document.body.append(dialog);

  let repo, active;
  function render(rows, message, retry = false) {
    list.replaceChildren(...rows.map(([sha, date, subject]) => {
      const item = element('li', 'item');
      const link = element('a', 'link');
      link.href = base + repo + '/commit/' + sha;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      const time = element('time', 'date', dateFormat.format(new Date(date)));
      time.dateTime = date;
      link.append(element('span', 'subject', subject), time, element('code', 'hash', sha.slice(0, 7) + ' ↗'));
      item.append(link);
      return item;
    }));
    list.setAttribute('aria-busy', 'false');
    status.textContent = message;
    refresh.textContent = retry ? '重试' : '刷新';
    refresh.removeAttribute('aria-disabled');
  }

  function normalize(data, cached = false) {
    return data.slice(0, 5).map(entry => {
      const [sha, date, message] = cached ? entry : [entry.sha, entry.commit.author.date, entry.commit.message];
      const subject = message.split(/[\r\n]/)[0];
      if (typeof sha !== 'string' || !/^[a-f0-9]{40}$/.test(sha) || !Number.isFinite(Date.parse(date))) throw Error();
      return [sha, date, subject || '无提交标题'];
    });
  }

  async function load(name, fresh = false) {
    active?.abort();
    active = null;
    repo = name;
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.textContent === repo)));
    all.href = base + repo + '/commits/main/';
    const key = 'gh-commits-v2-' + repo;
    if (!fresh) {
      try {
        const cached = JSON.parse(sessionStorage.getItem(key));
        if (cached && Date.now() - cached.at < 300000) {
          render(normalize(cached.rows, true), repo + ' · 会话缓存（5 分钟内）');
          return;
        }
      } catch { /* Storage may be blocked. */ }
    }

    const request = active = new AbortController();
    const timeout = setTimeout(() => request.abort(), 8000);
    refresh.setAttribute('aria-disabled', 'true');
    refresh.textContent = '刷新';
    status.textContent = '正在读取 ' + repo + ' 的提交…';
    list.setAttribute('aria-busy', 'true');
    list.replaceChildren(...Array.from({length: 5}, () => {
      const skeleton = element('li', 'skeleton');
      skeleton.setAttribute('aria-hidden', 'true');
      return skeleton;
    }));
    let reason = 'GitHub 暂不可用';
    try {
      const response = await fetch('https://api.github.com/repos/' + owner + '/' + repo +
        '/commits?per_page=30', {
          signal: request.signal, cache: 'no-store', credentials: 'omit'
        });
      if (!response.ok) {
        if (response.status === 429 || response.headers.get('x-ratelimit-remaining') === '0') reason = 'GitHub 请求已达上限';
        throw Error();
      }
      const data = await response.json();
      if (active !== request || !dialog.open) return;
      request.signal.throwIfAborted();
      const rows = normalize(data.filter(entry => entry.author?.login === owner));
      if (!rows.length) {
        render(snapshots[repo], '近期没有匹配记录 · 精选快照（非实时）', true);
        return;
      }
      render(rows, repo + ' · 刚刚从 GitHub 更新');
      try { sessionStorage.setItem(key, JSON.stringify({at: Date.now(), rows})); } catch {}
    } catch {
      if (active !== request || !dialog.open) return;
      if (!navigator.onLine) reason = '当前离线';
      else if (request.signal.aborted) reason = '请求超时';
      render(snapshots[repo], reason + ' · 精选快照（非实时）', true);
    } finally {
      clearTimeout(timeout);
      if (active === request) active = null;
    }
  }

  refresh.onclick = () => { if (!active) load(repo, true); };
  close.onclick = () => dialog.close();
  dialog.onclose = () => {
    if (dialog.open) return;
    active?.abort();
    active = null;
  };
  dialog.onclick = event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  };
  triggers.forEach(trigger => {
    const name = trigger.dataset.repo;
    if (!projects.includes(name)) return;
    trigger.onclick = () => {
      if (!dialog.showModal) return location.assign(base + name + '/commits/main/');
      trigger.focus({preventScroll: true});
      dialog.showModal();
      load(name);
    };
  });
})();
