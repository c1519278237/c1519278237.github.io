(() => {
  const triggers = document.querySelectorAll('button.history[data-repo]');
  if (!triggers.length) return;

  const owner = 'c1519278237';
  const branches = new Map([
    ['Alove', 'main'], ['qyqx', 'main'], ['FtoF', 'main'],
    ['jiagou', 'master'], ['OpenDramaFlow', 'main'], ['yolov5', 'master']
  ]);
  const snapshots = {
    Alove: [
      ["a181be182435fd6cf61f4788038f7e07a1c375b4", "2026-12-29T22:52:26+08:00", "Run family retrieval with offline Transformers and retain source labels across sessions"],
      ['20582c96c28260b7af562461c694ddb4d5e74712', '2026-12-29T22:08:44+08:00', 'Recheck family permissions when reviewing retrieved excerpts across clients'],
      ['446d3a5b417378e9c97ba7660fe668fafbafad77', '2026-12-29T13:07:49Z', 'Sync Guiyin desktop and web portal with local launcher, shared chat history and API tests'],
      ['704683edce1ee7155d919b710462bbfadab546c4', '2026-09-01T20:39:29+08:00', 'feat: complete RAG voice cloning and quick family calls'],
      ['9cb5901cf3b1b5478eccb33cb7ed346fea7a29e7', '2026-09-01T17:18:45+08:00', 'feat: enable DeepSeek vision conversations']
    ],
    qyqx: [
      ["2374ab61424984082ca444f140a412e18db16b08", "2026-12-29T23:00:14+08:00", "Link the arrival-time query demo and document MySQL integration in both diagrams"],
      ['e0203c848a152e40813c86bfe9f23ab30f0e6f81', '2026-12-29T22:13:48+08:00', 'Show predicted availability, remove probability claims and link both system diagrams'],
      ['eac2818927810e8955e24ad7930212d6847b7cfc', '2026-12-29T22:10:41+08:00', 'Document isolated requests, transactional replay and ordered recommendation results'],
      ['7f7a6eb4ad5a374c3d327d817e11c22361127d27', '2026-12-29T22:08:08+08:00', 'Check for duplicate prediction pairs before upgrading existing demo tables'],
      ['dba6a3d30f9988d9f650cfa8de35a67ab6202700', '2026-12-29T22:03:49+08:00', 'Isolate forecast requests, replay batches transactionally and sort before paging'],
      ['27155728764066d15761eca70b5b4629094620a2', '2026-12-29T21:45:26+08:00', 'Separate forecasts from recorded counts, test the view mapping and document both architectures'],
      ['4b0a0472d685585173377e27dbca754a542cb664', '2026-12-29T21:31:28+08:00', 'Restore QYQX parking clients, services, verified UCI data and reproducible integration tests']
    ],
    FtoF: [
      ["222c71d12bb02750dc482c1732151fa3c879cab8", "2026-12-29T22:57:22+08:00", "Practice skill-guided text interviews with a loopback-only language model"],
      ['fc67185cfd1c579ab95d7a98977c6570729a28fd', '2026-12-29T22:07:40+08:00', 'Queue the final expression snapshot and acknowledge interview closure before disconnecting'],
      ['4620c24c6ed352a2fe8a8e8c234b4bb1b0689882', '2026-09-09T10:36:38+08:00', 'feat: integrate real-time facial expression analysis'],
      ['276c4fc811c55dc323b200b55f3c9bf043e31bc8', '2026-09-06T19:33:16+08:00', 'feat: add multi-round interviews and VRM digital interviewer']
    ],
    jiagou: [
      ["7d047c6cea3d8df0d3187904bd7b5173e2d3a4d0", "2026-12-29T22:57:24+08:00", "Serve a demo-only H2 order workbench with live HTTP conflict checks"],
      ['d9913e991308e4cd4d8d3cab4c89052253c6f77b', '2026-12-29T21:58:09+08:00', 'Guard local order transitions and verify concurrent HTTP workflows']
    ],
    OpenDramaFlow: [
      ["af39ed88303deae92389f3f50ae8e2427de7c2ad", "2026-12-29T22:50:27+08:00", "Render silent MP4 timelines from local stills and offer loopback storyboard drafts"],
      ['66b34f637d227b3a33cd98b0d37643b4626f98f3', '2026-12-29T21:59:10+08:00', 'Build a local short drama planning studio with versioned SQLite edits and text exports']
    ],
    yolov5: [
      ["6564314925de58649d84bc798eadd9b56eaa4139", "2026-12-29T22:52:28+08:00", "Train and verify a compact PigTrack detector with held-out and cross-pen evaluations"],
      ['ef928b713f6368762dd3bb94b7d391985d1c3a1f', '2026-12-29T22:00:06+08:00', 'Add local YOLOv5 ONNX inference, label replay and browser track exports']
    ]
  };
  const projects = Object.keys(snapshots);
  const base = 'https://github.com/' + owner + '/';
  function historyUrl(name) {
    if (!/^[\w.-]+$/.test(name) || name === '.' || name === '..') return base;
    const branch = branches.get(name);
    return base + name + '/commits/' + (branch ? branch + '/' : '');
  }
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
    all.href = historyUrl(repo);
    const key = 'gh-commits-v3-' + repo;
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
        '/commits?per_page=30&sha=' + branches.get(repo), {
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
    trigger.onclick = () => {
      if (!projects.includes(name) || !dialog.showModal) return location.assign(historyUrl(name));
      trigger.focus({preventScroll: true});
      dialog.showModal();
      load(name);
    };
  });
})();
