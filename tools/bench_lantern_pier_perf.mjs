#!/usr/bin/env node
/**
 * Lantern Pier mobile performance A/B bench ([L1210-121300]).
 * Node 24 stdlib only: local static server + headless Chrome/Edge via CDP.
 * Emulates a weak phone: 375x812 viewport, DPR 3, touch, CPU throttled 4x.
 * For each build it measures (idle pier scene, 10 s window, after 4 s warm-up):
 *   - main-thread JS time per second (Performance.getMetrics ScriptDuration delta)
 *   - total task time per second (TaskDuration delta)
 *   - delivered rAF callbacks per second (from page-side counter)
 *   - canvas backing-store pixels
 * Usage: node bench_lantern_pier_perf.mjs <buildDirA> <labelA> <buildDirB> <labelB> <outJson>
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8', '.png': 'image/png',
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function findBrowser() {
  for (const p of [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  ]) if (fs.existsSync(p)) return p;
  throw new Error('No Chromium browser found');
}

function serve(root) {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const rel = (req.url || '/').split('?')[0].replace(/^\/+/, '') || 'index.html';
      const full = path.resolve(root, rel);
      if (!full.startsWith(path.resolve(root)) || !fs.existsSync(full) || !fs.statSync(full).isFile()) {
        res.writeHead(404); res.end('nf'); return;
      }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(full).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      fs.createReadStream(full).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => resolve({ srv, url: `http://127.0.0.1:${srv.address().port}` }));
  });
}

class CDP {
  constructor(ws) { this.wsUrl = ws; this.seq = 0; this.p = new Map(); }
  connect() {
    return new Promise((res, rej) => {
      this.ws = new WebSocket(this.wsUrl);
      this.ws.addEventListener('open', res);
      this.ws.addEventListener('error', rej);
      this.ws.addEventListener('message', (ev) => {
        const m = JSON.parse(ev.data);
        if (m.id && this.p.has(m.id)) { const { a, b } = this.p.get(m.id); this.p.delete(m.id); m.error ? b(new Error(m.error.message)) : a(m.result); }
      });
    });
  }
  send(method, params = {}) { return new Promise((a, b) => { const id = ++this.seq; this.p.set(id, { a, b }); this.ws.send(JSON.stringify({ id, method, params })); }); }
  async eval(expr) {
    const r = await this.send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text);
    return r.result?.value;
  }
}

async function metrics(cdp) {
  const { metrics: m } = await cdp.send('Performance.getMetrics');
  const o = {}; for (const x of m) o[x.name] = x.value; return o;
}

async function benchBuild(browser, dir, label, scenario) {
  const { srv, url } = await serve(dir);
  const port = 9300 + Math.floor(Math.random() * 500);
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'lp-bench-'));
  const proc = spawn(browser, [
    '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
    '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--mute-audio',
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding', 'about:blank',
  ], { stdio: 'ignore' });
  let wsUrl = null;
  for (let i = 0; i < 60 && !wsUrl; i += 1) {
    await sleep(250);
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      wsUrl = list.find((t) => t.type === 'page')?.webSocketDebuggerUrl || null;
    } catch { /* retry */ }
  }
  if (!wsUrl) throw new Error('CDP not ready');
  const cdp = new CDP(wsUrl);
  await cdp.connect();
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Performance.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 375, height: 812, deviceScaleFactor: 3, mobile: true });
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `window.__rafCount=0;(function(){const o=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=function(cb){return o(function(t){window.__rafCount++;cb(t);});};})();
             try{localStorage.setItem('lp_bench','1');}catch(e){}`,
  });
  await cdp.send('Page.navigate', { url: `${url}/index.html` });
  await sleep(4500);
  // Dismiss any welcome/away modal so we measure the pier scene itself
  await cdp.eval(`(()=>{const b=document.getElementById('modal-close');if(b)b.click();const bd=document.getElementById('modal-backdrop');return true;})()`);
  if (scenario === 'journal') {
    await cdp.eval(`(()=>{const b=document.getElementById('btn-daily-quick')||document.getElementById('btn-journal');if(b)b.click();return true;})()`);
  }
  await sleep(2500);
  const canvasPx = await cdp.eval(`(()=>{const c=document.getElementById('game-canvas');return c?{w:c.width,h:c.height}:null;})()`);
  const m0 = await metrics(cdp);
  const r0 = await cdp.eval('window.__rafCount');
  const t0 = Date.now();
  await sleep(10000);
  const m1 = await metrics(cdp);
  const r1 = await cdp.eval('window.__rafCount');
  const sec = (Date.now() - t0) / 1000;
  const diag = await cdp.eval(`window.__lanternPierDiag && window.__lanternPierDiag.getPerf ? window.__lanternPierDiag.getPerf() : null`);
  const canvasAfter = await cdp.eval(`(()=>{const c=document.getElementById('game-canvas');return c?{w:c.width,h:c.height}:null;})()`);
  const errs = await cdp.eval(`(window.__lpErrors||[]).length`);
  const result = {
    label,
    scenario,
    seconds: Number(sec.toFixed(2)),
    scriptMsPerSec: Number((((m1.ScriptDuration - m0.ScriptDuration) * 1000) / sec).toFixed(1)),
    taskMsPerSec: Number((((m1.TaskDuration - m0.TaskDuration) * 1000) / sec).toFixed(1)),
    rafPerSec: Number(((r1 - r0) / sec).toFixed(1)),
    canvasBefore: canvasPx,
    canvasAfter,
    diag,
    pageErrors: errs,
  };
  try { await cdp.send('Browser.close'); } catch { /* ignore */ }
  proc.kill();
  srv.close();
  return result;
}

const [dirA, labelA, dirB, labelB, outJson] = process.argv.slice(2);
const browser = findBrowser();
const out = { browser: path.basename(browser), emulation: '375x812 DPR3 mobile touch, CPU throttle 4x', runs: [] };
for (const scenario of ['idle', 'journal']) {
  for (let rep = 0; rep < 2; rep += 1) {
    out.runs.push(await benchBuild(browser, dirA, labelA, scenario));
    out.runs.push(await benchBuild(browser, dirB, labelB, scenario));
  }
}
fs.writeFileSync(outJson, JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
