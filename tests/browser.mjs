// Drives the real app in headless Chrome. Usage: node tests/browser.mjs <folder for screenshots>
import { spawn } from 'node:child_process'; import { mkdirSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join, resolve } from 'node:path'; import { pathToFileURL } from 'node:url';
const out = resolve(process.argv[2] || join(tmpdir(), 'stridepot-shots')); mkdirSync(out, { recursive: true });
const url = f => pathToFileURL(resolve(import.meta.dirname, '..', f)).href;
const chrome = spawn(process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--remote-debugging-port=0', '--no-first-run', '--hide-scrollbars', '--user-data-dir=' + mkdtempSync(join(tmpdir(), 'sp-')), 'about:blank']);
const ws = await new Promise((ok, no) => { let b = ''; chrome.stderr.on('data', d => { b += d; const m = b.match(/ws:\/\/\S+/); if (m) ok(m[0]); }); setTimeout(() => no(Error('Chrome did not start')), 20000); });
const sock = new WebSocket(ws); await new Promise(r => sock.onopen = r);
let id = 0; const wait = new Map(), problems = []; let fails = 0, passes = 0;
sock.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { wait.get(m.id)(m); } else if (m.method === 'Runtime.exceptionThrown') problems.push(m.params.exceptionDetails.exception?.description); else if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') problems.push(m.params.entry.text); };
let session; const cmd = (method, params = {}) => new Promise((ok, no) => { const n = ++id; wait.set(n, m => m.error ? no(Error(method + ' ' + m.error.message)) : ok(m.result)); sock.send(JSON.stringify({ id: n, method, params, sessionId: session })); });
const nap = ms => new Promise(r => setTimeout(r, ms));
const js = async x => { const r = await cmd('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw Error(x + ' ' + r.exceptionDetails.exception.description); return r.result.value; };
const check = (name, ok, got) => { ok ? passes++ : (fails++, console.log('FAIL', name, got ?? '')); };
const size = (w, h = 844) => cmd('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
const shot = async (n, clip) => writeFileSync(join(out, n + '.png'), Buffer.from((await cmd('Page.captureScreenshot', { captureBeyondViewport: true, clip: clip || { x: 0, y: 0, ...(await js('({width:innerWidth,height:Math.max(innerHeight,document.documentElement.scrollHeight)})')), scale: 1 } })).data, 'base64'));
const click = async (sel, text) => { const ok = await js(`(()=>{const e=[...document.querySelectorAll(${JSON.stringify(sel)})].find(x=>!${JSON.stringify(text || '')}||x.textContent.includes(${JSON.stringify(text || '')}));if(!e)return false;e.scrollIntoView({block:'center'});e.click();return true})()`); if (!ok) check(`can find ${sel} ${text || ''}`, false); await nap(60); };
const type = (n, v) => js(`(()=>{const e=document.querySelector('[name="${n}"]');e.value=${JSON.stringify(v)};e.dispatchEvent(new Event('input',{bubbles:true}))})()`);
const text = () => js('document.getElementById("app").innerText'), hash = () => js('location.hash');
const has = async (name, t) => { const x = await text(); check(name, x.includes(t), `wanted "${t}" at ${await hash()}`); };
const audit = async n => { const bad = await js(`(()=>{const r=[];if(document.documentElement.scrollWidth>innerWidth)r.push('sideways scroll');
  document.querySelectorAll('#app a,#app button').forEach(e=>{const b=e.getBoundingClientRect();if(b.width&&(b.height<44||b.width<44)&&!e.matches('a.demo'))r.push('small tap '+e.textContent.trim().slice(0,20)+' '+b.height)});
  const lum=c=>{const v=c.map(x=>(x/=255)<=.03928?x/12.92:((x+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2]};const rgb=s=>s.match(/[\\d.]+/g).map(Number);
  document.querySelectorAll('#app *').forEach(e=>{if(![...e.childNodes].some(c=>c.nodeType===3&&c.textContent.trim())||e.closest('.vh'))return;const b=e.getBoundingClientRect();if(!b.width)return;let p=e,bg;while(p){const c=rgb(getComputedStyle(p).backgroundColor);if(c[3]!==0){bg=c;break}p=p.parentElement}bg=bg||[255,255,255];const st=getComputedStyle(e),f=lum(rgb(st.color).slice(0,3)),g=lum(bg.slice(0,3)),k=(Math.max(f,g)+.05)/(Math.min(f,g)+.05);if(k<4.5)r.push('contrast '+k.toFixed(1)+' '+e.textContent.trim().slice(0,20));if(b.right>innerWidth+1||!e.matches('a.demo')&&e.scrollWidth>e.clientWidth+2&&st.display!=='inline'&&e.clientWidth)r.push('overflow '+e.textContent.trim().slice(0,20))});return [...new Set(r)]})()`); check(`${n} layout`, !bad.length, bad.join(' | ')); };
try {
  const { targetId } = await cmd('Target.createTarget', { url: 'about:blank' }); session = (await cmd('Target.attachToTarget', { targetId, flatten: true })).sessionId;
  for (const d of ['Page', 'Runtime', 'Log']) await cmd(d + '.enable'); await size(390);
  await cmd('Page.navigate', { url: url('index.html') }); await nap(700); await js('document.fonts.ready.then(()=>1)');
  await audit('welcome'); await shot('1-welcome'); await click('button', 'Try the demo'); await has('today steps', '6,240'); await has('to go', '1,760 steps to go'); await has('balance', '₦188,850'); await audit('today'); await shot('2-today');
  await cmd('DOM.enable'); await cmd('CSS.enable'); { const { root } = await cmd('DOM.getDocument'), { nodeId } = await cmd('DOM.querySelector', { nodeId: root.nodeId, selector: '.line b' }), { fonts } = await cmd('CSS.getPlatformFontsForNode', { nodeId }); check('naira sign and digits use our font', fonts.length > 0 && fonts.every(f => f.familyName.startsWith('Work Sans')), JSON.stringify(fonts)); }
  for (const [t, w] of [['Money', 'Salary'], ['Move', 'Last 7 days'], ['Pots', '₦131,500'], ['Today', '6,240']]) { await click('.tabs a', t); await has('tab ' + t, w); await audit(t); await shot('tab-' + t); }
  // Send money: mistakes first
  await click('.line', 'Balance'); await click('a.btn', 'Send money'); await click('form .btn'); await has('must choose', 'Choose who to pay.'); await has('must enter', 'Enter an amount.'); await shot('send-errors'); await audit('send errors');
  await click('input[value=new]'); await type('name', '<b>Zed</b>'); await type('account', '123'); await type('amount', '999,999'); await click('form .btn'); await has('10 digits', 'needs 10 digits'); await has('too much', 'more than the ₦188,850');
  await type('account', '0000000199'); await type('amount', '5,000'); await click('form .btn'); await has('typed name is shown as text', '<b>Zed</b>'); await has('after', '₦183,850'); await audit('confirm'); await shot('confirm');
  await js("(()=>{const b=document.querySelector('[data-do=pay]');b.click();b.click()})()"); await nap(80); await has('sent once', '₦183,850'); await audit('sent'); await shot('sent');
  await js('history.back()'); await nap(100); check('back cannot pay twice', !(await text()).includes('Send ₦5,000'), await hash());
  // Workout to goal
  await js("location.hash='#/move'"); await nap(80); await click('[data-type=walk]'); await nap(2300); const m = Number(await js("document.querySelector('[data-t=min]').textContent")); check('clock runs', m >= 1 && m <= 3, m);
  await click('[data-do=pause]'); await has('paused', 'Paused'); const a = await js("document.querySelector('[data-t=min]').textContent"); await nap(1200); check('pause holds', a === await js("document.querySelector('[data-t=min]').textContent")); await audit('workout'); await shot('workout');
  await cmd('Page.reload'); await nap(500); await has('workout survives reload, paused', 'Carry on'); await click('[data-do=finish]'); await has('listed', 'Recent workouts');
  await js("location.hash='#/demo'"); await nap(80); await audit('demo'); await shot('demo'); await click('[data-do=walk]'); await click('[data-do=walk]'); check('goal reached', await hash() === '#/reached', await hash());
  check('old message cleared', !await js("document.getElementById('say').classList.contains('on')")); await nap(500); await shot('reached-mid'); await nap(1900); await has('pot after', '₦21,000'); await has('balance after', '₦183,350'); await audit('reached'); await shot('9-reached'); await click('a.btn', 'Done'); await has('today saved', '₦500 is in your pot');
  // Rule
  await click('a.btn', 'Change goal'); await audit('rule'); await shot('8-rule'); await js(`document.querySelector('[data-key="goal+"]').focus()`); await click('[data-key="goal+"]'); await has('step up', '8,500'); check('focus kept', await js("document.activeElement.dataset.key") === 'goal+'); await click('[name=on]'); await has('pause', 'Saving is paused'); await click('form>.btn'); 
  await js("location.hash='#/demo'"); await nap(60); await click('[data-do=nextday]'); await click('a.round'); await has('new day still paused', 'Saving is paused'); await has('new goal kept', 'of 8,500'); await shot('today-zero');
  // Pots
  await click('.tabs a', 'Pots'); await click('.pots a', 'Running'); await audit('pot'); await shot('pot'); await click('[data-way=out]'); await type('amount', '21,001'); await click('form>.btn'); await has('cannot overdraw', 'in this pot'); await type('amount', '1000'); await click('form>.btn'); await has('taken out', '₦20,000');
  await js("location.hash='#/new-pot'"); await nap(80); await click('form>.btn'); await has('name needed', 'Give the pot a name.'); await audit('new pot'); await type('name', 'Rent'); await type('target', '1000'); await click('form>.btn'); await has('no twins', 'already have'); await type('name', 'A very long pot name ok'); await click('form>.btn'); await has('new pot', '₦0'); await shot('pot-new');
  for (const h of ['confirm', 'sent', 'reached', 'workout', 'pot/nope', 'nonsense']) { await js(`location.hash='#/${h}'`); await nap(60); check('direct link ' + h, (await text()).length > 50, h); }
  await js("location.hash='#/demo'"); await nap(60); await click('[data-do=reset]'); await has('reset', '6,240');
  // The hosting badge (197 x 64, bottom right) must not cover anything you can press at the end of a page
  await size(390); await js("document.getElementById('nl-badge-frame')||(()=>{const f=document.createElement('iframe');f.id='nl-badge-frame';f.style='position:fixed;bottom:0;right:0;border:0;width:197px;height:64px';document.body.append(f)})()"); await nap(100);
  for (const h of ['welcome', 'today', 'money', 'send', 'move', 'pots', 'pot/rent', 'rule', 'demo']) { await js(`location.hash='#/${h}'`); await nap(60); await js('scrollTo(0,1e6)'); const c = await js("(()=>{const f=document.getElementById('nl-badge-frame').getBoundingClientRect();return [...document.querySelectorAll('#app a,#app button,#app input')].filter(e=>{const b=e.getBoundingClientRect();return b.width&&b.bottom>f.top&&b.top<f.bottom&&b.right>f.left}).map(e=>e.textContent.trim())})()"); check('badge clear on ' + h, !c.length, c.join()); }
  await js("location.hash='#/pots'"); await nap(80); await shot('badge'); await js("document.getElementById('nl-badge-frame').remove()"); await nap(60); check('space closes without badge', await js("getComputedStyle(document.documentElement).getPropertyValue('--badge')") === '0px');
  for (const w of [320, 360, 1280]) { await size(w, w === 1280 ? 800 : 640); for (const h of ['welcome', 'today', 'money', 'send', 'move', 'pots', 'pot/rent', 'rule', 'demo']) { await js(`location.hash='#/${h}'`); await nap(50); await audit(`${w} ${h}`); if (w !== 360 && h === 'today') await shot(`${w}-today`); } }
  await size(2430, 1950); await cmd('Page.navigate', { url: url('board.html') }); await nap(700); check('board has 10 screens', await js("document.querySelectorAll('.phone').length") === 10); await shot('board');
  check('no script errors', !problems.length, problems.join('\n'));
} catch (e) { fails++; console.log('STOPPED', e.message); } finally { chrome.kill(); }
console.log(`${passes} passed, ${fails} failed. Pictures: ${out}`); process.exit(fails ? 1 : 0);
