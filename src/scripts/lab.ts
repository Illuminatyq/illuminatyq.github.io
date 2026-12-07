import type { Suite, TestCase } from '../data/types';

const $ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const $$ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => Array.from(r.querySelectorAll<T>(s));

/* ---------------- filters ---------------- */
const paintFilter = (btn: HTMLElement, on: boolean) => {
  const a = getComputedStyle(btn).getPropertyValue('--accent').trim() || 'var(--color-brand)';
  btn.style.borderColor = on ? a : '';
  btn.style.color = on ? a : '';
  btn.style.background = on ? `color-mix(in oklab, ${a} 12%, transparent)` : '';
  btn.setAttribute('aria-pressed', String(on));
};
const bindFilter = (btnSel: string, itemSel: string, key: string) => {
  const btns = $$(btnSel);
  btns.forEach((b) => paintFilter(b, b.dataset[key] === 'all'));
  btns.forEach((btn) => btn.addEventListener('click', () => {
    btns.forEach((b) => paintFilter(b, b === btn));
    const v = btn.dataset[key];
    $$(itemSel).forEach((it) => {
      const show = v === 'all' || it.dataset[key] === v;
      it.style.display = show ? '' : 'none';
      if (show) it.classList.add('in');
    });
  }));
};
bindFilter('.skill-filter', '.skill-item', 'group');
bindFilter('.stack-filter', '.stack-item', 'cat');

/* ---------------- coverage matrix ---------------- */
const matrix = $('#matrix');
if (matrix) {
  const cells = $$('.mx-cell', matrix);
  const heads = $$('.mx-head', matrix);
  const out = { env: $('#mx-env')!, browser: $('#mx-browser')!, state: $('#mx-state')!, note: $('#mx-note')! };
  const clearHl = () => { cells.forEach((x) => x.classList.remove('hl')); heads.forEach((h) => h.classList.remove('hl')); };
  const highlight = (cell: HTMLElement) => {
    clearHl();
    const { row, col } = cell.dataset;
    cells.forEach((x) => { if (x.dataset.row === row || x.dataset.col === col) x.classList.add('hl'); });
    heads.forEach((h) => { if (h.dataset.row === row || h.dataset.col === col) h.classList.add('hl'); });
  };
  const select = (cell: HTMLElement) => {
    cells.forEach((x) => x.classList.remove('sel'));
    cell.classList.add('sel');
    out.env.textContent = cell.dataset.envname || '';
    out.browser.textContent = cell.dataset.browsername || '';
    out.state.textContent = cell.dataset.state || '';
    out.state.style.color = cell.dataset.color || '';
    out.state.style.borderColor = `color-mix(in oklab, ${cell.dataset.color} 40%, transparent)`;
    out.note.textContent = cell.dataset.note || '';
  };
  cells.forEach((cell) => {
    cell.addEventListener('pointerenter', () => highlight(cell));
    cell.addEventListener('focus', () => highlight(cell));
    cell.addEventListener('click', () => select(cell));
  });
  matrix.addEventListener('pointerleave', clearHl);
}

/* ---------------- run console ---------------- */
type Status = 'pass' | 'fail' | 'flaky' | 'skip' | 'pending';
type Verdict = 'idle' | 'running' | 'passed' | 'flaky' | 'failed' | 'stopped';
type Planned = TestCase & { order: number; planned: number };
type Result = { status: Status; ms: number; attempts: number };
type Active = { id: string; remaining: number; attempt: number };

const consoleRoot = $('#run-console');
if (consoleRoot) {
  const tests: TestCase[] = JSON.parse(consoleRoot.dataset.tests || '[]');
  const suites: Suite[] = JSON.parse(consoleRoot.dataset.suites || '[]');
  const T: Record<string, string> = JSON.parse(consoleRoot.dataset.text || '{}');
  const lang = consoleRoot.dataset.lang === 'en' ? 'en' : 'ru';

  const els = {
    suite: $<HTMLSelectElement>('#c-suite')!, suiteNote: $('#c-suite-note')!,
    speed: $<HTMLInputElement>('#c-speed')!, speedOut: $('#c-speed-out')!,
    workersOut: $('#c-workers-out')!, retriesOut: $('#c-retries-out')!,
    failfast: $('#c-failfast')!, flaky: $('#c-flaky')!,
    run: $<HTMLButtonElement>('#c-run')!, stop: $<HTMLButtonElement>('#c-stop')!, reset: $('#c-reset')!, seed: $('#c-seed')!, seedOut: $('#c-seed-out')!,
    verdict: $('#c-verdict')!, elapsed: $('#c-elapsed')!, done: $('#c-done')!, total: $('#c-total')!,
    progress: $('#c-progress')!, list: $('#c-list')!, log: $('#c-log')!,
    search: $<HTMLInputElement>('#c-search')!, sort: $<HTMLSelectElement>('#c-sort')!, copy: $('#c-copy')!, export: $('#c-export')!,
  };
  const COLORS: Record<Status, string> = { pass: 'var(--color-pass)', fail: 'var(--color-fail)', flaky: 'var(--color-flaky)', skip: 'var(--color-skip)', pending: '#6b7c9e' };
  const LABELS: Record<Status, string> = { pass: 'PASS', fail: 'FAIL', flaky: 'FLAKY', skip: 'SKIP', pending: 'QUEUE' };
  const RANK: Record<Status, number> = { fail: 0, flaky: 1, pass: 2, skip: 3, pending: 4 };

  const mulberry32 = (seed: number) => () => {
    let a = (seed = (seed + 0x6d2b79f5) | 0);
    a = Math.imul(a ^ (a >>> 15), 1 | a);
    a = (a + Math.imul(a ^ (a >>> 7), 61 | a)) ^ a;
    return ((a ^ (a >>> 14)) >>> 0) / 4294967296;
  };

  const st = {
    seed: 20261117, rng: mulberry32(20261117), plan: [] as Planned[], results: new Map<string, Result>(),
    active: [] as Active[], queue: [] as string[], timer: 0 as number, elapsed: 0, running: false, halted: false,
    verdict: 'idle' as Verdict, speed: 2, workers: 3, retries: 1, failFast: false, flaky: true,
    statusFilter: 'all', search: '', sort: 'order',
  };

  const esc = (s: string) => s.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
  const fmt = (ms: number) => {
    const s = ms / 1000;
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${(s % 60).toFixed(1).padStart(4, '0')}`;
  };
  const suiteById = (id: string) => suites.find((s) => s.id === id) || suites[1];

  const log = (kind: Status, text: string) => {
    const line = document.createElement('div');
    const color = COLORS[kind] || '#7f93b5';
    line.innerHTML = `<span style="color:#4d5f80">[${fmt(st.elapsed)}]</span> <span style="color:${color};font-weight:700">${LABELS[kind].padEnd(5, ' ')}</span> ${esc(text)}`;
    const nearBottom = els.log.scrollHeight - els.log.scrollTop - els.log.clientHeight < 60;
    els.log.appendChild(line);
    while (els.log.childElementCount > 220) els.log.removeChild(els.log.firstChild!);
    if (nearBottom) els.log.scrollTop = els.log.scrollHeight;
  };

  const buildPlan = () => {
    st.rng = mulberry32(st.seed);
    const groups = suiteById(els.suite.value).groups;
    st.plan = tests.filter((t) => groups.includes(t.group)).map((t, i) => ({ ...t, order: i, planned: Math.round(t.ms * (0.75 + st.rng() * 0.6)) }));
    st.results = new Map(st.plan.map((t) => [t.id, { status: 'pending', ms: 0, attempts: 0 }]));
    st.queue = []; st.active = []; st.elapsed = 0; st.halted = false;
    els.suiteNote.textContent = suiteById(els.suite.value).note;
    els.total.textContent = String(st.plan.length);
  };

  const counts = () => {
    const c: Record<Status, number> = { pass: 0, fail: 0, flaky: 0, skip: 0, pending: 0 };
    st.results.forEach((r) => { c[r.status]++; });
    return c;
  };

  const renderDonut = (c: Record<Status, number>) => {
    const total = st.plan.length || 1;
    const C = 2 * Math.PI * 46;
    let offset = 0;
    (['pass', 'flaky', 'fail', 'skip'] as Status[]).forEach((k) => {
      const el = consoleRoot.querySelector(`[data-arc="${k}"]`);
      const len = (c[k] / total) * C;
      el?.setAttribute('stroke-dasharray', `${len} ${C - len}`);
      el?.setAttribute('stroke-dashoffset', String(-offset));
      offset += len;
    });
  };

  const renderList = () => {
    const q = st.search.trim().toLowerCase();
    let rows = st.plan.map((t) => ({ t, r: st.results.get(t.id)! }));
    if (st.statusFilter !== 'all') rows = rows.filter((x) => x.r.status === st.statusFilter);
    if (q) rows = rows.filter((x) => `${x.t.name} ${x.t.group}`.toLowerCase().includes(q));
    if (st.sort === 'status') rows.sort((a, b) => RANK[a.r.status] - RANK[b.r.status]);
    if (st.sort === 'duration') rows.sort((a, b) => (b.r.ms || b.t.planned) - (a.r.ms || a.t.planned));
    if (st.sort === 'name') rows.sort((a, b) => a.t.name.localeCompare(b.t.name, lang));
    if (st.sort === 'order') rows.sort((a, b) => a.t.order - b.t.order);
    const runningIds = new Set(st.active.map((a) => a.id));
    els.list.innerHTML = rows.length ? rows.map(({ t, r }) => {
      const c = COLORS[r.status];
      const spin = runningIds.has(t.id);
      return `<div class="flex items-center gap-3 px-3 py-2 rounded-lg border border-paperedge dark:border-edge ${spin ? 'row-run' : ''}">
        <span class="w-2 h-2 rounded-full shrink-0" style="background:${c};box-shadow:0 0 8px ${c}"></span>
        <span class="flex-1 min-w-0">
          <span class="block text-[12px] font-semibold truncate text-graphite dark:text-slate-200">${esc(t.name)}</span>
          <span class="font-mono text-[10px] text-slate-500">${t.group} · ${t.id}${r.attempts > 1 ? ` · ${T.attempt} ${r.attempts}` : ''}</span>
        </span>
        <span class="font-mono text-[10px] text-slate-500 shrink-0">${r.ms ? r.ms + 'ms' : spin ? '···' : '—'}</span>
        <span class="font-mono text-[10px] font-bold shrink-0 w-12 text-right" style="color:${c}">${spin ? 'RUN' : LABELS[r.status]}</span>
      </div>`;
    }).join('') : `<div class="px-3 py-6 text-center font-mono text-[11px] text-slate-500">${T.empty}</div>`;
  };

  const renderSummary = () => {
    const c = counts();
    (Object.keys(c) as Status[]).forEach((k) => {
      const el = consoleRoot.querySelector(`[data-count="${k}"]`);
      if (el) el.textContent = String(c[k]);
    });
    const done = st.plan.length - c.pending;
    els.done.textContent = String(done);
    els.progress.style.width = (st.plan.length ? (done / st.plan.length) * 100 : 0) + '%';
    els.elapsed.textContent = fmt(st.elapsed);
    renderDonut(c);
  };

  const setVerdict = (kind: Verdict) => {
    st.verdict = kind;
    const colors: Record<Verdict, string> = {
      idle: '#6b7c9e', running: 'var(--color-cyan)', passed: 'var(--color-pass)',
      flaky: 'var(--color-flaky)', failed: 'var(--color-fail)', stopped: 'var(--color-skip)',
    };
    els.verdict.innerHTML = `<span class="w-2 h-2 rounded-full bg-current"></span> ${T[kind]}`;
    els.verdict.style.color = colors[kind];
    els.verdict.style.borderColor = `color-mix(in oklab, ${colors[kind]} 45%, transparent)`;
  };

  const render = () => { renderSummary(); renderList(); };

  const finish = (kind: Verdict) => {
    clearInterval(st.timer); st.timer = 0; st.running = false;
    els.run.disabled = false; els.run.style.opacity = '1'; els.stop.disabled = true;
    setVerdict(kind);
    const c = counts();
    log(kind === 'failed' ? 'fail' : kind === 'stopped' ? 'skip' : c.flaky ? 'flaky' : 'pass',
      `${T.total}: pass ${c.pass} · flaky ${c.flaky} · fail ${c.fail} · skip ${c.skip} · ${T.time} ${fmt(st.elapsed)}`);
    render();
  };

  const resolve = (item: Active) => {
    const t = st.plan.find((x) => x.id === item.id)!;
    const risk = t.risk * (st.flaky ? 1 : 0.25);
    const failed = st.rng() < risk;
    if (failed && item.attempt <= st.retries) {
      st.results.set(item.id, { status: 'pending', ms: 0, attempts: item.attempt });
      log('flaky', `${t.name} — ${T.retry} ${item.attempt}/${st.retries}`);
      st.active.push({ id: item.id, remaining: Math.round(t.planned * 0.85), attempt: item.attempt + 1 });
      return;
    }
    const status: Status = !failed ? (item.attempt > 1 ? 'flaky' : 'pass') : 'fail';
    st.results.set(item.id, { status, ms: t.planned, attempts: item.attempt });
    log(status, `${t.group} · ${t.name} (${t.planned}ms)`);
    if (status === 'fail' && st.failFast && !st.halted) {
      st.halted = true;
      const rest = [...st.queue, ...st.active.filter((a) => a.id !== item.id).map((a) => a.id)];
      rest.forEach((id) => st.results.set(id, { status: 'skip', ms: 0, attempts: 0 }));
      st.queue = []; st.active = [];
      log('skip', `${T.failfast} ${rest.length}`);
    }
  };

  const tick = () => {
    const dt = 100 * st.speed;
    st.elapsed += dt;
    while (!st.halted && st.active.length < st.workers && st.queue.length) {
      const id = st.queue.shift()!;
      st.active.push({ id, remaining: st.plan.find((t) => t.id === id)!.planned, attempt: 1 });
    }
    const still: Active[] = [];
    const finished: Active[] = [];
    st.active.forEach((a) => { a.remaining -= dt; (a.remaining <= 0 ? finished : still).push(a); });
    st.active = still;
    finished.forEach(resolve);
    render();
    if (!st.active.length && !st.queue.length) {
      const c = counts();
      finish(c.fail ? 'failed' : c.flaky ? 'flaky' : 'passed');
    }
  };

  const start = () => {
    if (st.running) return;
    if (!st.plan.length || counts().pending === 0) buildPlan();
    st.queue = st.plan.filter((t) => st.results.get(t.id)!.status === 'pending').map((t) => t.id);
    if (!st.queue.length) return;
    st.running = true; st.halted = false;
    els.run.disabled = true; els.run.style.opacity = '.45'; els.stop.disabled = false;
    setVerdict('running');
    log('pending', `${T.start}: ${suiteById(els.suite.value).label} · ${st.queue.length} ${T.checks} · ${st.workers} ${T.workers} · seed ${st.seed}`);
    clearInterval(st.timer);
    st.timer = window.setInterval(tick, 100);
  };

  const stop = () => {
    if (!st.running) return;
    [...st.queue, ...st.active.map((a) => a.id)].forEach((id) => st.results.set(id, { status: 'skip', ms: 0, attempts: 0 }));
    st.queue = []; st.active = [];
    finish('stopped');
  };

  const reset = () => {
    clearInterval(st.timer); st.timer = 0; st.running = false;
    els.run.disabled = false; els.run.style.opacity = '1'; els.stop.disabled = true;
    buildPlan(); setVerdict('idle');
    els.log.innerHTML = '';
    log('pending', `${T.ready}: ${st.plan.length} ${T.checks}, seed ${st.seed}`);
    render();
  };

  els.run.addEventListener('click', start);
  els.stop.addEventListener('click', stop);
  els.reset.addEventListener('click', reset);
  els.seed.addEventListener('click', () => {
    st.seed = Math.floor(Math.random() * 900000000) + 1000;
    els.seedOut.textContent = String(st.seed);
    reset();
  });
  els.suite.addEventListener('change', reset);
  els.speed.addEventListener('input', () => {
    st.speed = parseFloat(els.speed.value);
    els.speedOut.textContent = st.speed.toFixed(1) + 'x';
  });
  const bump = (key: 'workers' | 'retries', delta: number, min: number, max: number, out: HTMLElement) => {
    st[key] = Math.min(max, Math.max(min, st[key] + delta));
    out.textContent = String(st[key]);
  };
  $('#c-workers-minus')?.addEventListener('click', () => bump('workers', -1, 1, 6, els.workersOut));
  $('#c-workers-plus')?.addEventListener('click', () => bump('workers', 1, 1, 6, els.workersOut));
  $('#c-retries-minus')?.addEventListener('click', () => bump('retries', -1, 0, 3, els.retriesOut));
  $('#c-retries-plus')?.addEventListener('click', () => bump('retries', 1, 0, 3, els.retriesOut));
  els.failfast.addEventListener('click', () => { st.failFast = !st.failFast; els.failfast.setAttribute('aria-pressed', String(st.failFast)); });
  els.flaky.addEventListener('click', () => { st.flaky = !st.flaky; els.flaky.setAttribute('aria-pressed', String(st.flaky)); });
  els.search.addEventListener('input', () => { st.search = els.search.value; renderList(); });
  els.sort.addEventListener('change', () => { st.sort = els.sort.value; renderList(); });

  const sBtns = $$('.c-sfilter');
  const paintS = (b: HTMLElement, on: boolean) => {
    const key = b.dataset.status as Status | 'all';
    const col = key === 'all' ? 'var(--color-brand)' : COLORS[key];
    b.style.borderColor = on ? col : '';
    b.style.color = on ? col : '';
    b.style.background = on ? `color-mix(in oklab, ${col} 14%, transparent)` : '';
    b.setAttribute('aria-pressed', String(on));
  };
  sBtns.forEach((b) => paintS(b, b.dataset.status === 'all'));
  sBtns.forEach((b) => b.addEventListener('click', () => {
    sBtns.forEach((x) => paintS(x, x === b));
    st.statusFilter = b.dataset.status || 'all';
    renderList();
  }));

  const report = () => ({
    tool: 'illuminaty.qa · regression stand',
    generatedAt: new Date().toISOString(),
    suite: suiteById(els.suite.value).label,
    seed: st.seed,
    config: { workers: st.workers, retries: st.retries, failFast: st.failFast, instability: st.flaky, speed: st.speed },
    durationMs: Math.round(st.elapsed),
    summary: counts(),
    verdict: st.verdict,
    cases: st.plan.map((t) => ({ id: t.id, name: t.name, group: t.group, ...st.results.get(t.id) })),
  });

  els.export.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(report(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `qa-run-report-${st.seed}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    log('pass', `${T.exported}: qa-run-report-${st.seed}.json`);
  });

  const copyDefault = els.copy.innerHTML;
  els.copy.addEventListener('click', async () => {
    const r = report();
    const text = `${r.suite} · seed ${r.seed}\nverdict: ${r.verdict}\n${T.time}: ${fmt(r.durationMs)}\npass ${r.summary.pass} / flaky ${r.summary.flaky} / fail ${r.summary.fail} / skip ${r.summary.skip}`;
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; } catch { ok = false; }
    els.copy.textContent = ok ? T.copied : T.copyFail;
    setTimeout(() => { els.copy.innerHTML = copyDefault; }, 1600);
  });

  window.addEventListener('beforeunload', () => clearInterval(st.timer));
  els.seedOut.textContent = String(st.seed);
  reset();
}
