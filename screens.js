/* Each function returns one screen as HTML. Nothing here changes any data. */
(function () {
  const C = window.Core;
  const esc = x => String(x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = n => n.toLocaleString('en-NG');
  const naira = n => (n < 0 ? '-₦' : '₦') + num(Math.abs(n));
  const unit = (m, n) => m === 'steps' ? (n === 1 ? 'step' : 'steps') : (n === 1 ? 'active minute' : 'active minutes');
  const mins = n => `${n} ${n === 1 ? 'minute' : 'minutes'}`;

  const P = {
    today: '<path d="M8 4h8a6 6 0 0 1 6 6v4a6 6 0 0 1-6 6H8a6 6 0 0 1-6-6v-4a6 6 0 0 1 6-6Z"/><path d="M9 9h6a3 3 0 0 1 0 6H9a3 3 0 0 1 0-6Z"/>',
    money: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><circle cx="12" cy="12" r="2.8"/><path d="M6 9v6M18 9v6"/>',
    move: '<path d="M3 17.5V8l4 1.5 2.5-3 3 4.5 6 2.5c1.6.7 2.5 1.5 2.5 4Z"/><path d="M3 14.500h17.500M11 9.500l-1.5 1.3"/>',
    pots: '<path d="M8 4h8M9 4c0 2-5 4-5 9.500C4 18 7 20.5 12 20.500s8-2.5 8-7C20 8 15 6 15 4"/><path d="M9.5 12h5"/>',
    back: '<path d="m14.5 5-7 7 7 7"/>', next: '<path d="m9.5 5 7 7-7 7"/>',
    send: '<path d="M12 19V5M6 11l6-6 6 6"/>', in: '<path d="M12 5v14M6 13l6 6 6-6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', tick: '<path d="m5 12.5 4.5 4.500L19 7.5"/>',
    pause: '<path d="M8.5 5v14M15.5 5v14"/>', play: '<path d="M8 5v14l11-7Z"/>', alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7.500v5.500M12 16.500v.1"/>',
    strength: '<path d="M7 7v10M17 7v10M3.5 9.500v5M20.5 9.500v5M7 12h10"/>',
    walk: '<circle cx="12.5" cy="4.5" r="1.8"/><path d="m9 21 2.5-6L9.5 12l1-4 3.5 3 3 1M10.5 8 7.5 10v3M11.5 15l3 2 .5 4"/>',
    run: '<circle cx="15" cy="4.5" r="1.8"/><path d="M4 18.500h4l3-5-2-3.5 4-2.5 2.5 3 3.5.5M9 10l3-2.5-3.5-.500L6 9.500M11 13.500l3.5 2.5-.5 5"/>'
  };
  const icon = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;

  /* The running track. Lane 2 fills from the finish line as today's goal gets closer. */
  function track(pct) {
    const cx = 195, cy = 138, half = 62;
    const lane = r => `M${cx} ${cy + r}H${cx + half}A${r} ${r} 0 0 0 ${cx + half} ${cy - r}H${cx - half}A${r} ${r} 0 0 0 ${cx - half} ${cy + r}Z`;
    const r = 108, arc = Math.PI * r, len = 4 * half + 2 * arc;
    /* A real partial path, not a dash pattern: design tools import it correctly. */
    let d = Math.min(1, pct) * len, x, y, go = `M${cx} ${cy + r}`;
    const f = n => n.toFixed(1), A = (big) => { go += `A${r} ${r} 0 ${big} 0 ${f(x)} ${f(y)}`; };
    x = cx + Math.min(d, half); y = cy + r; go += `H${f(x)}`; d -= half;
    if (d > 0) { const a = Math.PI / 2 - Math.min(d, arc) / r; x = cx + half + r * Math.cos(a); y = cy + r * Math.sin(a); A(0); d -= arc; }
    if (d > 0) { x = cx + half - Math.min(d, 2 * half); y = cy - r; go += `H${f(x)}`; d -= 2 * half; }
    if (d > 0) { const a = -Math.PI / 2 - Math.min(d, arc) / r; x = cx - half + r * Math.cos(a); y = cy + r * Math.sin(a); A(0); d -= arc; }
    if (d > 0) { x = cx - half + d; y = cy + r; go += `H${f(x)}`; }
    const lines = [127, 117, 99, 89].map(q => `<path d="${lane(q)}" class="lane"/>`).join('');
    let flag = '';
    for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2 === 0) flag += `<rect x="${cx - 6 + j * 6}" y="${cy + 90 + i * 6}" width="6" height="6"/>`;
    return `<svg class="track" viewBox="0 0 390 276" aria-hidden="true"><path d="${lane(108)}" class="bed"/>${lines}
      <g class="flag">${flag}</g>${pct > 0 ? `<path d="${go}" class="run"/>` : ''}
      <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="12" class="dot"/></svg>`;
  }

  /* A kolo, the money box. The fill level is the real share of the target. */
  let uid = 0;
  function kolo(pct, from) {
    const id = 'k' + (++uid), top = 100 - 78 * Math.min(1, pct), start = from == null ? top : 100 - 78 * Math.min(1, from);
    const body = 'M34 12h32c0 9 24 17 24 47 0 24-16 35-40 35S10 83 10 59c0-30 24-38 24-47Z';
    return `<svg class="kolo" viewBox="0 0 100 100" aria-hidden="true"><clipPath id="${id}"><path d="${body}"/></clipPath>
      <path d="${body}" class="k-body"/><g clip-path="url(#${id})"><rect class="k-fill" x="0" y="${top.toFixed(1)}" width="100" height="100" style="--from:${(start - top).toFixed(1)}px"/></g>
      <path d="${body}" class="k-line"/><path d="M30 12h40" class="k-line"/><path d="M40 34h20" class="k-slot"/></svg>`;
  }

  const head = (title, back) => `<header class="top">${back ? `<a class="round" href="${back}" aria-label="Back">${icon('back')}</a>` : ''}<h1 tabindex="-1">${title}</h1><a class="demo" href="#/demo">Sample data</a></header>`;
  const tabs = on => `<nav class="tabs" aria-label="Main">${[['today', 'Today'], ['money', 'Money'], ['move', 'Move'], ['pots', 'Pots']].map(([k, n]) =>
    `<a href="#/${k}"${k === on ? ' aria-current="page"' : ''}>${icon(k)}<span>${n}</span></a>`).join('')}</nav>`;
  const page = (body, tab, cls = '') => `<main class="page ${cls}">${body}</main>${tab ? tabs(tab) : ''}`;
  const err = (id, text) => `<p class="error" id="${id}" ${text ? '' : 'hidden'}>${icon('alert')}<span>${esc(text || '')}</span></p>`;

  const txRow = (s, t) => {
    const sub = t.byRule ? 'Goal reached, saved to pot' : t.kind === 'save' ? 'Added to pot' : t.kind === 'back' ? 'Taken out of pot' : t.kind === 'in' ? 'Money in' : 'Paid';
    return `<li class="row"><span class="badge ${t.potId ? 'sun' : ''}">${icon(t.potId ? 'pots' : t.amount > 0 ? 'in' : 'send')}</span>
      <span class="grow"><b>${esc(t.label)}</b><small>${sub}</small></span><b class="amt">${t.amount > 0 ? '+' : ''}${naira(t.amount)}</b></li>`;
  };

  const S = {
    welcome: () => page(`<div class="w-art">${track(.78)}${kolo(.55)}</div>
      <h1 tabindex="-1">Move your body, move your money.</h1>
      <p>Pick a goal and an amount. Each day you reach the goal, that amount goes from your balance into your savings pot.</p>
      <button class="btn sun" data-do="start">Try the demo</button>
      <p class="fine">Sample data only. No real bank or money.</p>`, '', 'drench welcome'),

    today: s => {
      const r = s.rule, st = C.ruleStatus(s), now = C.progress(s), p = C.pot(s, r.potId), l = C.left(s);
      const line = {
        moving: `<b>${num(l)} ${unit(r.metric, l)} to go.</b> Then ${naira(r.amount)} goes into your ${esc(p.name)} pot.`,
        saved: `<b>Goal reached.</b> ${naira(C.savedOn(s, s.today))} is in your pot.`,
        ready: `<b>Goal reached.</b> ${naira(r.amount)} moves when you next log a workout.`,
        paused: `<b>Saving is paused.</b> Your steps still count, but no money moves.`,
        short: `<b>Goal reached.</b> Your balance is below ${naira(r.amount)}, so nothing moved.`
      }[st];
      return page(`<section class="drench hero">${head(`Hi, ${esc(s.user)}`)}
        <div class="track-box">${track(now / r.goal)}<p class="count"><strong>${num(now)}</strong><span>of ${num(r.goal)} ${unit(r.metric, 2)}</span></p></div>
        <p class="say">${line}</p>
        <div class="pair"><a class="btn sun" href="#/move">Start a workout</a><a class="btn ghost" href="#/rule">Change goal</a></div></section>
        <section class="body"><a class="line" href="#/money"><span>Balance</span><b>${naira(C.balance(s))}</b>${icon('next')}</a>
        <a class="line" href="#/pots"><span>In your pots</span><b>${naira(C.inPots(s))}</b>${icon('next')}</a>
        <p class="note">Miss a day and nothing happens to your money.</p></section>`, 'today', 'flush');
    },

    money: s => {
      const days = [...new Set(s.txs.map(t => t.day))].sort((a, b) => b - a);
      return page(`${head('Money')}<section class="sum"><span>Balance</span><strong>${naira(C.balance(s))}</strong>
        <small>Plus ${naira(C.inPots(s))} in your pots</small></section>
        <a class="btn main" href="#/send">${icon('send')}Send money</a>
        ${days.map(d => `<h2>${C.dayLabel(s, d)}</h2><ul class="list">${s.txs.filter(t => t.day === d).reverse().map(t => txRow(s, t)).join('')}</ul>`).join('')}`, 'money');
    },

    send: (s, ui) => {
      const d = ui.send || {}, isNew = d.who === 'new', e = ui.errors || {};
      return page(`${head('Send money', '#/money')}<form data-form="send" novalidate>
        <fieldset><legend>Who to</legend><div class="choices">${s.people.map(p => `<label class="choice"><input type="radio" name="who" value="${p.id}" ${d.who === p.id ? 'checked' : ''}><span class="grow"><b>${esc(p.name)}</b><small>${esc(p.account)}</small></span></label>`).join('')}
        <label class="choice"><input type="radio" name="who" value="new" ${isNew ? 'checked' : ''}><span class="grow"><b>Someone new</b></span></label></div>
        <div class="new" ${isNew ? '' : 'hidden'}><label class="field">Their name<input name="name" maxlength="40" autocomplete="off" value="${esc(d.name || '')}"></label>
        <label class="field">Account number<input name="account" inputmode="numeric" maxlength="10" autocomplete="off" value="${esc(d.account || '')}"><small>10 digits. Make one up for this demo.</small></label></div>${err('e-who', e.who)}</fieldset>
        <label class="field">How much<span class="money-in"><i>₦</i><input name="amount" inputmode="numeric" autocomplete="off" maxlength="14" value="${esc(d.amount || '')}" aria-describedby="e-amount"></span><small>You have ${naira(C.balance(s))}</small></label>${err('e-amount', e.amount)}
        <button class="btn main">Check details</button></form>`);
    },
    confirm: (s, ui) => { const d = ui.pay; return page(`${head('Check details', '#/send')}
        <section class="sum"><span>You are sending</span><strong>${naira(d.amount)}</strong></section>
        <dl><div><dt>To</dt><dd>${esc(d.person.name)}</dd></div><div><dt>Account number</dt><dd>${esc(d.person.account)}</dd></div>
        <div><dt>Fee</dt><dd>₦0</dd></div><div><dt>Balance after</dt><dd>${naira(C.balance(s) - d.amount)}</dd></div></dl>
        <p class="note">This is a demo. No real money moves.</p>
        <button class="btn main" data-do="pay">Send ${naira(d.amount)}</button><a class="btn plain" href="#/send">Change something</a>`); },
    sent: (s, ui) => page(`<div class="done"><span class="big-tick">${icon('tick')}</span><h1 tabindex="-1">${naira(ui.sent.amount)} sent</h1>
        <p>${esc(ui.sent.name)} has been paid. Your balance is now ${naira(C.balance(s))}.</p></div>
        <a class="btn main" href="#/money">Back to Money</a>`, '', 'center'),

    move: s => {
      const w = C.week(s), m = s.rule.metric, max = Math.max(...w.map(d => d[m]), 1), saved = w.reduce((t, d) => t + d.saved, 0);
      return page(`${head('Move')}<h2 class="first">Last 7 days</h2><p class="lead">Moving saved you <b>${naira(saved)}</b>.</p>
        <ul class="week">${w.map(d => `<li><small class="top-n">${m === 'steps' ? (d.steps / 1000).toFixed(1) + 'k' : d.minutes}</small><span class="bar ${d.saved ? 'sun' : ''}" style="height:${Math.round(d[m] / max * 112) + 4}px">${d.saved ? icon('pots') : ''}</span>
        <span class="day">${d.day === s.today ? '<b>Today</b>' : d.name}</span><span class="vh">${num(d[m])} ${unit(m, d[m])}${d.saved ? ', saved ' + naira(d.saved) : ''}</span></li>`).join('')}</ul>
        <p class="key"><span class="badge sun sm">${icon('pots')}</span>A day that saved money</p>
        <h2>Start a workout</h2><div class="starts">${Object.entries(C.WORKOUTS).map(([k, v]) => `<button data-do="workout" data-type="${k}">${icon(k)}<b>${v.name}</b></button>`).join('')}</div>
        <h2>Recent workouts</h2><ul class="list">${s.workouts.slice(0, 5).map(x => `<li class="row"><span class="badge">${icon(x.type)}</span><span class="grow"><b>${C.WORKOUTS[x.type].name}</b><small>${C.dayLabel(s, x.day)}</small></span>
        <span class="amt"><b>${mins(x.minutes)}</b><small>${x.steps ? num(x.steps) + ' steps' : ''}</small></span></li>`).join('')}</ul>`, 'move');
    },

    workout: s => { const w = s.workout, st = C.workoutSteps(w), r = s.rule, l = Math.max(0, C.left(s) - (r.metric === 'steps' ? st : w.minutes));
      const rs = C.ruleStatus(s);
      return page(`<header class="top"><h1 tabindex="-1">${C.WORKOUTS[w.type].name}</h1><span class="demo still">Fast demo clock</span></header>
        <div class="clock"><p role="timer"><strong data-t="min">${w.minutes}</strong><span data-t="unit">${w.minutes === 1 ? 'minute' : 'minutes'}</span></p>
        ${C.WORKOUTS[w.type].stepsPerMinute ? `<p class="steps"><b data-t="steps">${num(st)}</b> steps</p>` : ''}<p class="state" data-t="state">${w.paused ? 'Paused' : '1 second counts as 1 minute'}</p></div>
        <p class="say" data-t="left">${S.leftLine(rs, l, r)}</p>
        <div class="pair"><button class="btn ghost" data-do="pause" data-key="pause">${icon(w.paused ? 'play' : 'pause')}${w.paused ? 'Carry on' : 'Pause'}</button><button class="btn sun" data-do="finish">Finish</button></div>
        <button class="btn plain" data-do="discard">Leave without saving</button>`, '', 'drench workout'); },
    leftLine: (rs, l, r) => rs === 'saved' ? 'You already saved today. This one is just for you.' : rs === 'paused' ? 'Saving is paused, so no money will move.'
      : l > 0 ? `${num(l)} ${unit(r.metric, l)} to go to save ${naira(r.amount)}` : rs === 'short' ? 'Goal reached, but your balance is too low to save.' : `Goal reached. Finish to save ${naira(r.amount)}`,

    pots: s => page(`${head('Pots')}<section class="sum"><span>Saved in your pots</span><strong>${naira(C.inPots(s))}</strong></section>
        <ul class="pots">${s.pots.map(p => { const b = C.potBalance(s, p.id); return `<li><a href="#/pot/${p.id}">${kolo(b / p.target)}<span class="grow"><b>${esc(p.name)}</b><span>${naira(b)} of ${naira(p.target)}</span>
        <small>${b >= p.target ? 'Target reached' : Math.floor(b / p.target * 100) + '% full'}${s.rule.potId === p.id ? (s.rule.on ? ', fills when you move' : ', saving is paused') : ''}</small></span>${icon('next')}</a></li>`; }).join('')}</ul>
        <div class="stack"><a class="btn main" href="#/new-pot">${icon('plus')}New pot</a><a class="btn plain" href="#/rule">Change goal</a></div>`, 'pots'),

    pot: (s, ui) => { const p = C.pot(s, ui.id), b = C.potBalance(s, p.id), way = ui.way || 'in', e = ui.errors || {}, list = s.txs.filter(t => t.potId === p.id).reverse();
      return page(`${head(esc(p.name), '#/pots')}<section class="pot-top">${kolo(b / p.target)}<div><strong>${naira(b)}</strong><span>of ${naira(p.target)}</span></div></section>
        <form data-form="pot" novalidate><div class="seg" role="group" aria-label="Add or take out">${[['in', 'Add money'], ['out', 'Take out']].map(([k, n]) => `<button type="button" data-do="way" data-way="${k}" data-key="way-${k}" aria-pressed="${way === k}">${n}</button>`).join('')}</div>
        <label class="field">How much<span class="money-in"><i>₦</i><input name="amount" inputmode="numeric" autocomplete="off" maxlength="14" value="${esc(ui.amount || '')}" aria-describedby="e-amount"></span><small>${way === 'in' ? `You have ${naira(C.balance(s))} in your balance` : `You can take out up to ${naira(b)}`}</small></label>${err('e-amount', e.amount)}
        <button class="btn main">${way === 'in' ? 'Add to pot' : 'Move to balance'}</button></form>
        <h2>Pot history</h2>${list.length ? `<ul class="list">${list.map(t => `<li class="row"><span class="badge sun">${icon('pots')}</span><span class="grow"><b>${t.byRule ? 'Goal reached' : t.amount < 0 ? 'Added' : 'Taken out'}</b><small>${C.dayLabel(s, t.day)}</small></span><b class="amt">${t.amount < 0 ? '+' : ''}${naira(-t.amount)}</b></li>`).join('')}</ul>` : `<p class="lead">Nothing here this week. Add money above, or point your goal at this pot.</p>`}`); },

    newPot: (s, ui) => { const d = ui.pot || {}, e = ui.errors || {}; return page(`${head('New pot', '#/pots')}<form data-form="newPot" novalidate>
        <label class="field">What are you saving for<input name="name" maxlength="24" autocomplete="off" value="${esc(d.name || '')}" aria-describedby="e-name"></label>${err('e-name', e.name)}
        <label class="field">Target<span class="money-in"><i>₦</i><input name="target" inputmode="numeric" autocomplete="off" maxlength="12" value="${esc(d.target || '')}" aria-describedby="e-target"></span></label>${err('e-target', e.target)}
        <button class="btn main">Make this pot</button></form>`); },

    rule: (s, ui) => { const r = ui.rule || s.rule, st = C.ruleStatus(s, r), g = C.GOALS[r.metric];
      const step = (k, v, lim, label) => `<div class="stepper"><button type="button" data-do="step" data-k="${k}" data-by="-1" data-key="${k}-" aria-label="Less" ${v <= lim.min ? 'disabled' : ''}>${icon('minus')}</button><p aria-live="polite"><strong>${k === 'amount' ? naira(v) : num(v)}</strong><span>${label}</span></p><button type="button" data-do="step" data-k="${k}" data-by="1" data-key="${k}+" aria-label="More" ${v >= lim.max ? 'disabled' : ''}>${icon('plus')}</button></div>`;
      return page(`${head('Your goal', '#/today')}<form data-form="rule"><h2 class="first">Each day I reach</h2>
        <div class="seg" role="group" aria-label="Count">${[['steps', 'Steps'], ['minutes', 'Active minutes']].map(([k, n]) => `<button type="button" data-do="metric" data-m="${k}" data-key="m-${k}" aria-pressed="${r.metric === k}">${n}</button>`).join('')}</div>
        ${step('goal', r.goal, g, g.unit)}<h2>Save</h2>${step('amount', r.amount, C.SAVE, 'from my balance')}
        <fieldset><legend>Into</legend><div class="choices">${s.pots.map(p => `<label class="choice"><input type="radio" name="potId" value="${p.id}" data-key="pot-${p.id}" ${r.potId === p.id ? 'checked' : ''}><span class="grow"><b>${esc(p.name)}</b></span></label>`).join('')}</div></fieldset>
        <label class="switch"><span class="grow"><b>Saving is ${r.on ? 'on' : 'paused'}</b><small>Pause any time. Missing a goal never costs you.</small></span><input type="checkbox" role="switch" name="on" data-key="on" ${r.on ? 'checked' : ''}></label>
        ${st === 'ready' ? `<p class="note">You have already reached this goal today.</p>` : ''}
        <button class="btn main">${st === 'ready' ? `Save and move ${naira(r.amount)} now` : 'Save goal'}</button></form>`); },

    reached: (s, ui) => { const r = ui.reached, p = C.pot(s, r.potId); return page(`<div class="fall"><span class="coin" aria-hidden="true">₦</span>${kolo(r.after.pot / p.target, r.before.pot / p.target)}</div>
        <h1 tabindex="-1">Goal reached.<br>${naira(r.amount)} saved.</h1>
        <dl class="flip"><div><dt>${esc(p.name)}</dt><dd><s>${naira(r.before.pot)}</s><b>${naira(r.after.pot)}</b></dd></div><div><dt>Balance</dt><dd><s>${naira(r.before.balance)}</s><b>${naira(r.after.balance)}</b></dd></div></dl>
        <a class="btn dark" href="#/today">Done</a><a class="btn plain" href="#/pot/${p.id}">See the pot</a>`, '', 'sunny'); },

    demo: s => page(`${head('Sample data', '#/today')}<p class="lead">Every name, amount and step here is made up. Your changes stay in this browser only.</p>
        <h2>Try things out</h2><div class="stack"><button class="btn line-b" data-do="walk" data-key="walk">Add 1,000 steps</button><button class="btn line-b" data-do="nextday" data-key="nextday">Go to the next day</button></div>
        <p class="lead">Today: ${C.dayName(s.today)}, ${num(C.act(s, s.today).steps)} steps.</p>
        <h2>Start over</h2><button class="btn line-b" data-do="reset">Reset the sample data</button>`)
  };
  window.Screens = S; window.Fmt = { naira, num, unit };
})();
