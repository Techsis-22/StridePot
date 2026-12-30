/* The rules of the app: money, activity and the link between them.
   No screen code here, so every rule can be tested on its own. */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make();
  else root.Core = make();
})(typeof self !== 'undefined' ? self : this, function () {
  const NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const WORKOUTS = {
    walk: { name: 'Walk', stepsPerMinute: 110 },
    run: { name: 'Run', stepsPerMinute: 160 },
    strength: { name: 'Strength', stepsPerMinute: 0 }
  };
  const GOALS = {
    steps: { min: 1000, max: 30000, by: 500, unit: 'steps' },
    minutes: { min: 5, max: 180, by: 5, unit: 'active minutes' }
  };
  const SAVE = { min: 100, max: 10000, by: 100 };

  /* Everything below is made-up sample data. */
  function sample() {
    return {
      v: 1, today: 7, started: false, nextId: 100,
      user: 'Tobi',
      openingBalance: 61450,
      rule: { metric: 'steps', goal: 8000, amount: 500, potId: 'shoes', on: true },
      pots: [
        { id: 'shoes', name: 'Running shoes', target: 45000, opening: 18500 },
        { id: 'rent', name: 'Rent', target: 300000, opening: 84000 },
        { id: 'trip', name: 'December trip', target: 150000, opening: 27000 }
      ],
      people: [
        { id: 'p1', name: 'Amaka Sample', account: '0000000101' },
        { id: 'p2', name: 'Bello Sample', account: '0000000102' },
        { id: 'p3', name: 'Funmi Sample', account: '0000000103' }
      ],
      activity: {
        1: { steps: 8420, minutes: 76 }, 2: { steps: 5130, minutes: 41 },
        3: { steps: 9210, minutes: 84 }, 4: { steps: 8050, minutes: 70 },
        5: { steps: 6700, minutes: 58 }, 6: { steps: 10240, minutes: 95 },
        7: { steps: 6240, minutes: 52 }
      },
      workouts: [
        { id: 1, day: 6, type: 'run', minutes: 32, steps: 5120 },
        { id: 2, day: 4, type: 'walk', minutes: 25, steps: 2750 },
        { id: 3, day: 3, type: 'strength', minutes: 40, steps: 0 }
      ],
      workout: null,
      txs: [
        { id: 1, day: 1, kind: 'in', label: 'Salary', amount: 185000 },
        { id: 2, day: 1, kind: 'save', label: 'Running shoes', amount: -500, potId: 'shoes', byRule: true },
        { id: 3, day: 2, kind: 'out', label: 'Electricity', amount: -15000 },
        { id: 4, day: 3, kind: 'out', label: 'Food market', amount: -22400 },
        { id: 5, day: 3, kind: 'save', label: 'Running shoes', amount: -500, potId: 'shoes', byRule: true },
        { id: 6, day: 4, kind: 'save', label: 'Running shoes', amount: -500, potId: 'shoes', byRule: true },
        { id: 7, day: 5, kind: 'out', label: 'Amaka Sample', amount: -12000 },
        { id: 8, day: 6, kind: 'save', label: 'Running shoes', amount: -500, potId: 'shoes', byRule: true },
        { id: 9, day: 6, kind: 'out', label: 'Mobile data', amount: -5000 },
        { id: 10, day: 7, kind: 'out', label: 'Bus fare', amount: -1200 }
      ]
    };
  }

  const sum = (list, f) => list.reduce((t, x) => t + f(x), 0);
  const balance = s => s.openingBalance + sum(s.txs, t => t.amount);
  const pot = (s, id) => s.pots.find(p => p.id === id);
  const potBalance = (s, id) => pot(s, id).opening - sum(s.txs.filter(t => t.potId === id), t => t.amount);
  const inPots = s => sum(s.pots, p => potBalance(s, p.id));
  const act = (s, day) => s.activity[day] || { steps: 0, minutes: 0 };
  const progress = s => act(s, s.today)[s.rule.metric];
  const left = s => Math.max(0, s.rule.goal - progress(s));
  const savedOn = (s, day) => sum(s.txs.filter(t => t.byRule && t.day === day), t => -t.amount);
  const dayName = d => NAMES[(((d + 1) % 7) + 7) % 7];
  const dayLabel = (s, d) => d === s.today ? 'Today' : d === s.today - 1 ? 'Yesterday' : dayName(d);
  const week = s => Array.from({ length: 7 }, (_, i) => {
    const day = s.today - 6 + i;
    return { day, name: dayName(day), ...act(s, day), saved: savedOn(s, day) };
  });

  function add(s, t) { s.txs.push({ id: s.nextId++, day: s.today, ...t }); }

  /* ready: can fire now. saved: already fired today. short: not enough money. */
  function ruleStatus(s, rule) {
    const r = rule || s.rule;
    if (savedOn(s, s.today) > 0) return 'saved';
    if (!r.on) return 'paused';
    if (act(s, s.today)[r.metric] < r.goal) return 'moving';
    return balance(s) < r.amount ? 'short' : 'ready';
  }
  /* Fires at most once a day. Never takes the balance below zero. */
  function checkRule(s) {
    if (ruleStatus(s) !== 'ready') return null;
    const { amount, potId } = s.rule;
    const before = { balance: balance(s), pot: potBalance(s, potId) };
    add(s, { kind: 'save', label: pot(s, potId).name, amount: -amount, potId, byRule: true });
    return { amount, potId, before, after: { balance: balance(s), pot: potBalance(s, potId) } };
  }
  function move(s, steps, minutes) {
    const a = act(s, s.today);
    s.activity[s.today] = { steps: a.steps + steps, minutes: a.minutes + minutes };
    return checkRule(s);
  }

  /* '1,500' and '₦1500' are fine. Kobo, minus signs and words are not. */
  function readAmount(text) {
    const t = String(text).trim().replace(/^₦\s*/, '');
    if (!/^(\d+|\d{1,3}(,\d{3})+)$/.test(t)) return NaN;
    return Number(t.replace(/,/g, ''));
  }
  function amountError(text, max, from) {
    const n = readAmount(text);
    if (!String(text).trim()) return 'Enter an amount.';
    if (Number.isNaN(n)) return 'Use whole naira, for example 2,500.';
    if (n < 1) return 'Enter ₦1 or more.';
    if (n > max) return `That is more than the ₦${max.toLocaleString('en-NG')} ${from}.`;
    return '';
  }
  function send(s, person, amount) {
    if (!Number.isInteger(amount) || amount < 1 || amount > balance(s)) return false;
    add(s, { kind: 'out', label: person.name, amount: -amount });
    return true;
  }
  function potMove(s, id, amount, way) {
    const max = way === 'in' ? balance(s) : potBalance(s, id);
    if (!Number.isInteger(amount) || amount < 1 || amount > max) return false;
    add(s, { kind: way === 'in' ? 'save' : 'back', label: pot(s, id).name, amount: way === 'in' ? -amount : amount, potId: id });
    return true;
  }
  function addPot(s, name, target) {
    const p = { id: 'pot' + s.nextId++, name, target, opening: 0 };
    s.pots.push(p);
    return p;
  }

  const startWorkout = (s, type) => { s.workout = { type, minutes: 0, paused: false }; };
  const workoutSteps = w => w.minutes * WORKOUTS[w.type].stepsPerMinute;
  function finishWorkout(s) {
    const w = s.workout;
    s.workout = null;
    if (!w || w.minutes < 1) return { logged: null, saved: null };
    const logged = { id: s.nextId++, day: s.today, type: w.type, minutes: w.minutes, steps: workoutSteps(w) };
    s.workouts.unshift(logged);
    return { logged, saved: move(s, logged.steps, logged.minutes) };
  }
  function nextDay(s) { s.today += 1; s.activity[s.today] = { steps: 0, minutes: 0 }; }

  return { WORKOUTS, GOALS, SAVE, sample, balance, pot, potBalance, inPots, act, progress, left, savedOn,
    dayName, dayLabel, week, ruleStatus, checkRule, move, readAmount, amountError, send, potMove, addPot,
    startWorkout, workoutSteps, finishWorkout, nextDay };
});
