const test = require('node:test'), A = require('node:assert/strict'), C = require('../state.js');
const total = s => C.balance(s) + C.inPots(s);

test('sample data adds up: each saving day met the goal, and no other day did', () => {
  const s = C.sample();
  for (const d of C.week(s)) A.equal(d.saved, d.steps >= 8000 ? 500 : 0, d.name);
  A.equal(C.balance(s), 61450 + 185000 - 2000 - 15000 - 22400 - 12000 - 5000 - 1200);
  A.equal(C.potBalance(s, 'shoes'), 20500);
  let b = s.openingBalance; for (const t of s.txs) A.ok((b += t.amount) >= 0);
});
test('goal saves once a day, and money is moved, not made', () => {
  const s = C.sample(), t = total(s);
  A.equal(C.move(s, 1759, 0), null);
  const r = C.move(s, 1, 0);
  A.equal(r.amount, 500); A.equal(r.after.pot, 21000);
  A.equal(C.move(s, 5000, 0), null); A.equal(total(s), t);
  C.nextDay(s); A.equal(C.progress(s), 0);
  A.ok(C.move(s, 8000, 0)); A.equal(total(s), t);
});
test('missing a goal costs nothing', () => { const s = C.sample(), b = C.balance(s); C.nextDay(s); A.equal(C.balance(s), b); });
test('paused rule and low balance move nothing', () => {
  const s = C.sample(); s.rule.on = false; A.equal(C.move(s, 9000, 0), null); A.equal(C.ruleStatus(s), 'paused');
  const q = C.sample(); C.send(q, q.people[0], C.balance(q) - 100);
  A.equal(C.move(q, 9000, 0), null); A.equal(C.ruleStatus(q), 'short'); A.equal(C.balance(q), 100);
});
test('minutes goal works', () => { const s = C.sample(); s.rule.metric = 'minutes'; s.rule.goal = 60; A.equal(C.left(s), 8); A.ok(C.move(s, 0, 8)); });
test('workout adds steps and minutes, and can hit the goal', () => {
  const s = C.sample(); C.startWorkout(s, 'walk'); s.workout.minutes = 16;
  const r = C.finishWorkout(s); A.equal(r.logged.steps, 1760); A.equal(r.saved.amount, 500); A.equal(C.act(s, 7).minutes, 68);
  C.startWorkout(s, 'run'); A.equal(C.finishWorkout(s).logged, null);
});
test('amounts: good and bad input', () => {
  A.equal(C.readAmount('₦1,500'), 1500); A.equal(C.readAmount(' 2500 '), 2500);
  for (const x of ['', '-5', '1.5', 'abc', '1,50', '1e3']) A.ok(Number.isNaN(C.readAmount(x)), x);
  A.ok(C.amountError('0', 10, 'x')); A.ok(C.amountError('11', 10, 'x')); A.equal(C.amountError('10', 10, 'x'), '');
});
test('cannot overspend or overdraw a pot', () => {
  const s = C.sample(), t = total(s);
  A.equal(C.send(s, s.people[0], C.balance(s) + 1), false);
  A.equal(C.potMove(s, 'shoes', 20501, 'out'), false);
  A.ok(C.potMove(s, 'shoes', 20500, 'out')); A.equal(C.potBalance(s, 'shoes'), 0);
  A.ok(C.potMove(s, 'rent', 1000, 'in')); A.equal(C.potBalance(s, 'rent'), 85000); A.equal(total(s), t);
  const p = C.addPot(s, 'New', 100); A.equal(C.potBalance(s, p.id), 0);
});
