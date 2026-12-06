/* ============================================================
   Load-balancer live demo — UI logic
   ============================================================ */

const $ = (sel) => document.querySelector(sel);

const els = {
  btnOne:   $('#btn-one'),
  btnTen:   $('#btn-ten'),
  btnAuto:  $('#btn-auto'),
  btnReset: $('#btn-reset'),
  last:     $('#last-result'),
  stats:    $('#stats'),
  logBody:  $('#log-body'),
  packet:   $('#packet'),
  lb:       $('#node-lb'),
  pathLb:   $('#path-lb'),
  apps: {
    app1: { node: $('#node-app1'), path: $('#path-app1') },
    app2: { node: $('#node-app2'), path: $('#path-app2') },
    app3: { node: $('#node-app3'), path: $('#path-app3') },
  },
};

const state = {
  total: 0,
  counts: { app1: 0, app2: 0, app3: 0, other: 0, error: 0 },
  log: [],
  autoTimer: null,
};

renderStats();

/* ------------------------ events ------------------------ */

els.btnOne.addEventListener('click', () => sendRequest());

els.btnTen.addEventListener('click', async () => {
  for (let i = 0; i < 10; i++) {
    sendRequest();
    await sleep(220);
  }
});

els.btnAuto.addEventListener('click', () => {
  if (state.autoTimer) {
    clearInterval(state.autoTimer);
    state.autoTimer = null;
    els.btnAuto.textContent = 'Start Auto';
    els.btnAuto.classList.remove('is-on');
  } else {
    state.autoTimer = setInterval(sendRequest, 700);
    els.btnAuto.textContent = 'Stop Auto';
    els.btnAuto.classList.add('is-on');
  }
});

els.btnReset.addEventListener('click', () => {
  state.total = 0;
  state.counts = { app1: 0, app2: 0, app3: 0, other: 0, error: 0 };
  state.log = [];
  renderStats();
  renderLog();
  els.last.innerHTML = '<span class="muted">No requests yet.</span>';
});

/* ------------------------ networking ------------------------ */

async function sendRequest() {
  const id = ++state.total;
  const start = performance.now();

  let info;
  let ok = true;

  try {
    const res = await fetch('/api/info', { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    info = await res.json();
  } catch (err) {
    ok = false;
    info = { hostname: 'error', pid: '-', error: String(err) };
  }

  const latency = Math.round(performance.now() - start);
  const host = info.hostname || 'unknown';
  const key = ['app1', 'app2', 'app3'].includes(host)
    ? host
    : ok
      ? 'other'
      : 'error';
  state.counts[key] += 1;

  state.log.unshift({ id, time: new Date(), host, pid: info.pid, latency, ok });
  state.log = state.log.slice(0, 20);

  animatePacketTo(host, ok);

  els.last.innerHTML = ok
    ? `#${id} → <b>${escapeHtml(host)}</b> (pid ${escapeHtml(String(info.pid))}) · ${latency} ms`
    : `#${id} → <b style="color:var(--danger)">error</b> · ${escapeHtml(info.error || '')}`;

  renderStats();
  renderLog();
}

/* ------------------------ animation ------------------------ */

function animatePacketTo(host, ok) {
  const target = els.apps[host];

  // 1) client -> LB
  flashPath(els.pathLb);
  movePacketAlong(els.pathLb, 500, () => {
    flashNode(els.lb);

    // 2) LB -> target
    if (target) {
      flashPath(target.path);
      movePacketAlong(target.path, 600, () => {
        flashNode(target.node, ok);
      });
    } else {
      // unknown / error: just blink LB red-ish
      flashNode(els.lb, false);
    }
  });
}

function movePacketAlong(pathEl, duration, onDone) {
  const length = pathEl.getTotalLength();
  els.packet.setAttribute('opacity', '1');
  const t0 = performance.now();

  function step(now) {
    const t = Math.min(1, (now - t0) / duration);
    const pt = pathEl.getPointAtLength(t * length);
    els.packet.setAttribute('cx', pt.x);
    els.packet.setAttribute('cy', pt.y);
    if (t < 1) requestAnimationFrame(step);
    else {
      els.packet.setAttribute('opacity', '0');
      onDone && onDone();
    }
  }
  requestAnimationFrame(step);
}

function flashPath(pathEl) {
  pathEl.classList.add('is-active');
  setTimeout(() => pathEl.classList.remove('is-active'), 900);
}

function flashNode(nodeEl, ok = true) {
  nodeEl.classList.add('is-hit');
  setTimeout(() => nodeEl.classList.remove('is-hit'), 700);
  if (!ok) {
    // optional: distinct visual for errors could go here
  }
}

/* ------------------------ render ------------------------ */

function renderStats() {
  const items = [
    { name: 'app1', count: state.counts.app1, color: 'a' },
    { name: 'app2', count: state.counts.app2, color: 'b' },
    { name: 'app3', count: state.counts.app3, color: 'c' },
  ];
  if (state.counts.other) {
    items.push({ name: 'other', count: state.counts.other });
  }
  if (state.counts.error) {
    items.push({ name: 'error', count: state.counts.error });
  }
  const max = Math.max(1, ...items.map((i) => i.count));

  els.stats.innerHTML = items
    .map(
      (i) => `
      <div class="stat-row">
        <div class="name">${i.name}</div>
        <div class="bar"><i style="width:${(i.count / max) * 100}%"></i></div>
        <div class="count">${i.count}</div>
      </div>`,
    )
    .join('');
}

function renderLog() {
  if (state.log.length === 0) {
    els.logBody.innerHTML =
      '<tr class="empty"><td colspan="5">Send a request to see the log fill up…</td></tr>';
    return;
  }

  els.logBody.innerHTML = state.log
    .map((row) => {
      const time = row.time.toLocaleTimeString();
      const pillCls = row.ok ? 'pill' : 'pill err';
      return `
        <tr>
          <td>${row.id}</td>
          <td>${time}</td>
          <td><span class="${pillCls}">${escapeHtml(row.host)}</span></td>
          <td>${escapeHtml(String(row.pid))}</td>
          <td>${row.latency} ms</td>
        </tr>`;
    })
    .join('');
}

/* ------------------------ helpers ------------------------ */

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[c]);
}
