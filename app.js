/* Connects the screens to the data: links, buttons, forms and saving. */
(function () {
  const C = window.Core, S = window.Screens, { naira } = window.Fmt;
  const KEY = 'stridepot-demo-1', app = document.getElementById('app'), say = document.getElementById('say');
  let ui = {}, last = '', clock = null, sayTimer;

  function load() {
    try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) { if (s.workout) s.workout.paused = true; return s; } } catch (e) { /* start fresh */ }
    return C.sample();
  }
  let s = load();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* private window: the demo still works */ } };
  function toast(t) { clearTimeout(sayTimer); say.textContent = t; say.classList.add('on'); sayTimer = setTimeout(() => say.classList.remove('on'), 3200); }
  const go = (h, replace) => { if (replace) { history.replaceState(null, '', h); route(); } else if (location.hash === h) route(); else location.hash = h; };

  const ROUTES = { welcome: 'welcome', today: 'today', money: 'money', send: 'send', confirm: 'confirm', sent: 'sent', move: 'move', workout: 'workout', pots: 'pots', pot: 'pot', 'new-pot': 'newPot', rule: 'rule', reached: 'reached', demo: 'demo' };
  function route() {
    let [name, id] = location.hash.replace(/^#\//, '').split('/');
    if (!ROUTES[name]) name = s.started ? 'today' : 'welcome';
    if (name === 'confirm' && !ui.pay) return go('#/send', true);
    if (name === 'sent' && !ui.sent) return go('#/money', true);
    if (name === 'reached' && !ui.reached) return go('#/today', true);
    if (name === 'pot' && !C.pot(s, id)) return go('#/pots', true);
    if (name === 'workout' && !s.workout) return go('#/move', true);
    if (name !== 'workout' && s.workout && !s.workout.paused) { s.workout.paused = true; save(); toast('Workout paused.'); }
    const here = name + (id || ''), moved = here !== last;
    if (moved) { ui.errors = null; if (name === 'rule') ui.rule = { ...s.rule }; if (name === 'pot') { ui.way = 'in'; ui.amount = ''; } if (name === 'new-pot') ui.pot = null; }
    ui.id = id;
    const key = !moved && document.activeElement && document.activeElement.dataset.key;
    app.innerHTML = S[ROUTES[name]](s, ui);
    const h1 = app.querySelector('h1');
    document.title = (h1 ? h1.textContent + ' | ' : '') + 'StridePot';
    if (moved) { scrollTo(0, 0); if (last && h1) h1.focus({ preventScroll: true }); }
    else if (key) { const el = [...app.querySelectorAll('[data-key]')].find(x => x.dataset.key === key); if (el) el.focus({ preventScroll: true }); }
    last = here;
    tick(name === 'workout');
  }
  const again = () => { save(); route(); };
  function celebrate(r) { save(); if (r) { say.classList.remove('on'); ui.reached = r; go('#/reached'); return true; } return false; }

  function tick(on) {
    clearInterval(clock); clock = null;
    if (!on || s.workout.paused) return;
    clock = setInterval(() => {
      const w = s.workout; if (!w || w.paused) return;
      if (w.minutes >= 600) { w.paused = true; return again(); }
      w.minutes += 1; save();
      const put = (k, v) => { const el = app.querySelector(`[data-t="${k}"]`); if (el) el.textContent = v; };
      const st = C.workoutSteps(w), r = s.rule;
      put('min', w.minutes); put('unit', w.minutes === 1 ? 'minute' : 'minutes'); put('steps', window.Fmt.num(st));
      put('left', S.leftLine(C.ruleStatus(s), Math.max(0, C.left(s) - (r.metric === 'steps' ? st : w.minutes)), r));
    }, 1000);
  }

  const DO = {
    start() { s.started = true; save(); go('#/today', true); },
    workout(d) { if (s.workout) toast('Your paused workout is still here.'); else C.startWorkout(s, d.type); save(); go('#/workout'); },
    pause() { s.workout.paused = !s.workout.paused; again(); },
    finish() {
      const r = C.finishWorkout(s); save();
      if (r.saved) { ui.reached = r.saved; return go('#/reached', true); }
      go('#/move', true); toast(r.logged ? `${C.WORKOUTS[r.logged.type].name} saved: ${r.logged.minutes} min.` : 'Too short to save. Nothing was recorded.');
    },
    discard() { s.workout = null; save(); go('#/move', true); toast('Workout not saved.'); },
    pay() {
      const p = ui.pay; if (!p) return; ui.pay = null;
      if (!C.send(s, p.person, p.amount)) { go('#/send', true); return toast('Your balance changed. Check the amount.'); }
      ui.sent = { name: p.person.name, amount: p.amount }; ui.send = null; save(); go('#/sent', true);
    },
    way(d) { ui.way = d.way; ui.errors = null; ui.amount = app.querySelector('[name=amount]').value; route(); },
    metric(d) { if (ui.rule.metric !== d.m) { ui.rule.metric = d.m; ui.rule.goal = d.m === 'steps' ? 8000 : 60; } route(); },
    step(d) { const lim = d.k === 'amount' ? C.SAVE : C.GOALS[ui.rule.metric]; ui.rule[d.k] = Math.min(lim.max, Math.max(lim.min, ui.rule[d.k] + lim.by * d.by)); route(); },
    walk() { if (!celebrate(C.move(s, 1000, 9))) { route(); toast('1,000 steps added.'); } },
    nextday() { C.nextDay(s); again(); toast(`It is now ${C.dayName(s.today)}. Steps start from zero.`); },
    reset() { s = C.sample(); s.started = true; ui = {}; save(); go('#/today'); toast('Sample data reset.'); }
  };
  app.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b) DO[b.dataset.do](b.dataset); });

  function showErrors(form, errors) {
    ui.errors = errors;
    for (const k of Object.keys(errors)) { const p = form.querySelector('#e-' + k); p.hidden = !errors[k]; p.querySelector('span').textContent = errors[k] || ''; }
    const bad = Object.keys(errors).find(k => errors[k]); if (!bad) return false;
    const el = form.querySelector(`[aria-describedby="e-${bad}"]`) || form.querySelector('.new:not([hidden]) input') || form.querySelector('input');
    if (el.type !== 'radio') el.setAttribute('aria-invalid', 'true');
    el.focus(); return true;
  }
  const FORMS = {
    send(f) {
      const d = ui.send = Object.fromEntries(new FormData(f)); d.name = (d.name || '').trim(); let who = '';
      if (!d.who) who = 'Choose who to pay.';
      else if (d.who === 'new' && !d.name) who = 'Enter their name.';
      else if (d.who === 'new' && !/^\d{10}$/.test(d.account)) who = 'The account number needs 10 digits.';
      if (showErrors(f, { who, amount: C.amountError(d.amount, C.balance(s), 'in your balance') })) return;
      ui.pay = { person: d.who === 'new' ? { name: d.name, account: d.account } : s.people.find(p => p.id === d.who), amount: C.readAmount(d.amount) };
      go('#/confirm');
    },
    pot(f) {
      const text = f.amount.value, way = ui.way, max = way === 'in' ? C.balance(s) : C.potBalance(s, ui.id);
      if (showErrors(f, { amount: C.amountError(text, max, way === 'in' ? 'in your balance' : 'in this pot') })) return;
      const n = C.readAmount(text); C.potMove(s, ui.id, n, way); ui.amount = ''; again();
      toast(way === 'in' ? `${naira(n)} added to the pot.` : `${naira(n)} moved to your balance.`);
    },
    newPot(f) {
      const d = ui.pot = { name: f.elements.name.value.trim(), target: f.elements.target.value };
      const twin = s.pots.some(p => p.name.toLowerCase() === d.name.toLowerCase());
      if (showErrors(f, { name: !d.name ? 'Give the pot a name.' : twin ? 'You already have a pot with that name.' : '', target: C.amountError(d.target, 100000000, 'limit for a pot') })) return;
      const p = C.addPot(s, d.name, C.readAmount(d.target)); save(); go('#/pot/' + p.id, true);
    },
    rule() { s.rule = { ...ui.rule }; const r = C.checkRule(s); save(); if (r) { ui.reached = r; go('#/reached', true); } else { go('#/today', true); toast('Goal saved.'); } }
  };
  app.addEventListener('submit', e => { e.preventDefault(); FORMS[e.target.dataset.form](e.target); });
  app.addEventListener('input', e => {
    const t = e.target, f = t.form; if (!f) return;
    t.removeAttribute('aria-invalid');
    if (f.dataset.form === 'rule') { if (t.name === 'on') ui.rule.on = t.checked; if (t.name === 'potId') ui.rule.potId = t.value; return route(); }
    if (t.name === 'who') f.querySelector('.new').hidden = t.value !== 'new';
    const p = f.querySelector('#e-' + ({ account: 'who' }[t.name] || (t.name === 'name' && f.dataset.form === 'send' ? 'who' : t.name))); if (p) p.hidden = true;
  });
  /* Free hosting adds a badge at the bottom of the window. Keep our buttons above it, not under it. */
  function makeRoom() {
    const b = document.getElementById('nl-badge-frame'), box = b && b.getBoundingClientRect();
    const covers = box && box.height && box.left < app.getBoundingClientRect().right;
    document.documentElement.style.setProperty('--badge', covers ? Math.ceil(box.height) + 'px' : '0px');
  }
  new MutationObserver(makeRoom).observe(document.body, { childList: true });
  addEventListener('resize', makeRoom);
  addEventListener('hashchange', route);
  addEventListener('storage', e => { if (e.key === KEY) { s = load(); route(); } });
  route();
})();
