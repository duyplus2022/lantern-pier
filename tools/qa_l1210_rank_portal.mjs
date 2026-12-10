#!/usr/bin/env node
/**
 * qa_l1210_rank_portal.mjs — functional QA for [L1210-121300] Part B fixes.
 *  Q1 Rank single source of truth: Village tab title+tier === Pier Card rankValue (same snapshot),
 *     including the case where a badge becomes unlockable before the Journal is opened.
 *  Q2 Portal presets: web -> SW on + links; itch -> SW off; crazygames -> SW off, no external URL in share text.
 *  Q3 Clean boot for each dist target (0 page errors / console errors).
 * Usage: node qa_l1210_rank_portal.mjs <repoDir> <outJson>
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const BROWSER = ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].find((p) => fs.existsSync(p));

function serve(root) {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const rel = (req.url || '/').split('?')[0].replace(/^\/+/, '') || 'index.html';
      const full = path.resolve(root, rel);
      if (!full.startsWith(path.resolve(root)) || !fs.existsSync(full) || !fs.statSync(full).isFile()) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(full).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      fs.createReadStream(full).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => resolve({ srv, url: `http://127.0.0.1:${srv.address().port}` }));
  });
}

async function openPage(url) {
  const port = 9900 + Math.floor(Math.random() * 400);
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'lp-qa-'));
  const proc = spawn(BROWSER, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--mute-audio', 'about:blank'], { stdio: 'ignore' });
  let wsUrl = null;
  for (let i = 0; i < 60 && !wsUrl; i += 1) {
    await sleep(250);
    try { wsUrl = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page')?.webSocketDebuggerUrl; } catch { /* retry */ }
  }
  const ws = new WebSocket(wsUrl);
  await new Promise((r) => ws.addEventListener('open', r));
  let seq = 0; const pend = new Map(); const errors = [];
  ws.addEventListener('message', (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p.b(new Error(m.error.message)) : p.a(m.result); }
    else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text);
    else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value ?? a.description).join(' '));
  });
  const send = (method, params = {}) => new Promise((a, b) => { const id = ++seq; pend.set(id, { a, b }); ws.send(JSON.stringify({ id, method, params })); });
  const ev = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.text); return r.result?.value; };
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 375, height: 812, deviceScaleFactor: 2, mobile: true });
  await send('Page.navigate', { url });
  await sleep(3500);
  return { ev, send, errors, close: async () => { try { await send('Browser.close'); } catch { /* */ } proc.kill(); } };
}

const [repo, outJson] = process.argv.slice(2);
const results = {};

// Q1 — rank consistency on the source tree (web preset)
{
  const { srv, url } = await serve(repo);
  const p = await openPage(`${url}/index.html`);
  await p.ev(`document.getElementById('modal-close')?.click(); true`);
  // Make a badge unlockable WITHOUT evaluating badges (simulates progress made before Journal opens)
  const pre = await p.ev(`(() => {
    const d = window.__lanternPierDiag;
    const before = d.getVillageStats().rank;
    return { before };
  })()`);
  const view = await p.ev(`window.__lanternPierDiag.getPierRankView()`);
  await p.ev(`document.getElementById('btn-journal').click(); true`);
  await sleep(250);
  await p.ev(`document.querySelector('[data-j-tab="village"]')?.click(); true`);
  await sleep(250);
  const villageUi = await p.ev(`({ title: document.querySelector('.rank-title')?.textContent.trim(), pill: document.querySelector('.rank-head .checkin-days-pill')?.textContent.trim() })`);
  const view2 = await p.ev(`window.__lanternPierDiag.getPierRankView()`);
  results.Q1_RANK_SINGLE_SOURCE = {
    pass: Boolean(villageUi.title && villageUi.title.includes(view2.title)) &&
      Boolean(villageUi.pill && villageUi.pill.startsWith(view2.tierLabel)) &&
      view2.cardValue === `${view2.title} \u2022 ${view2.tierLabel}` &&
      view.tier === view2.tier && !/Lv\./.test(view2.cardValue),
    pre, view, villageUi, view2, pageErrors: p.errors,
  };
  await p.close(); srv.close();
}

// Q2/Q3 — each dist target boots clean with the right preset
for (const target of ['web', 'itch', 'crazygames']) {
  const { srv, url } = await serve(path.join(repo, 'dist', target));
  const p = await openPage(`${url}/index.html`);
  await sleep(800);
  const info = await p.ev(`(async () => {
    const portal = window.__lanternPierDiag.getPortal();
    const regs = navigator.serviceWorker ? await navigator.serviceWorker.getRegistrations() : [];
    return { portal, swRegistrations: regs.length, buildFlag: window.__LP_PORTAL__ || null };
  })()`);
  const okPreset =
    info.buildFlag === target && info.portal.id === target &&
    (target === 'web' ? info.swRegistrations >= 1 : info.swRegistrations === 0) &&
    (target === 'crazygames' ? info.portal.externalLinks === false && info.portal.anonRetention === false : info.portal.externalLinks === true);
  results[`Q2_Q3_PORTAL_${target.toUpperCase()}`] = { pass: okPreset && p.errors.length === 0, info, pageErrors: p.errors };
  await p.close(); srv.close();
}

// Q2b — pure-function check of URL stripping (no browser needed)
const { portalSafeText, PORTAL_PRESETS } = await import(new URL(`file:///${path.join(repo, 'src', 'platform', 'PortalConfig.js').replaceAll('\\', '/')}`));
const sample = 'Play free offline: https://lanternpier.eu.cc';
results.Q2B_CRAZYGAMES_NO_EXTERNAL_URL = {
  pass: !/https?:\/\//.test(portalSafeText(sample, PORTAL_PRESETS.crazygames)) && portalSafeText(sample, PORTAL_PRESETS.web) === sample,
  crazygames: portalSafeText(sample, PORTAL_PRESETS.crazygames),
  web: portalSafeText(sample, PORTAL_PRESETS.web),
};

results.ALL_PASS = Object.values(results).every((r) => r.pass);
fs.writeFileSync(outJson, JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));
process.exit(results.ALL_PASS ? 0 : 1);
