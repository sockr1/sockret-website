#!/usr/bin/env node
// Automatic check for a Curewatch update. Run from anywhere in the repo:
//   node curewatch/check.js                      checks everything
//   node curewatch/check.js --since origin/main  only tries links that are not in that version
// 1. data.json: every entry has both languages, real dates, known values and https links.
// 2. Links: dead links fail. Links this machine can't reach are listed as "open by hand".
// 3. Page: index.html renders every entry in both languages, on desktop and phone widths.
// Exits with 1 if anything is broken. Needs curl, and Playwright for part 3.

const fs = require('fs');
const http = require('http');
const path = require('path');
const { execFile, execFileSync } = require('child_process');
const { parseArgs } = require('util');

const ROOT = path.resolve(__dirname, '..');
const problems = [];
const byHand = [];

const KINDS = ['cure', 'treatment', 'delay'];
const STATES = ['active', 'stalled'];
const TAGS = ['milestone', 'progress', 'setback', 'research'];

const isText = (v) => typeof v === 'string' && v.trim() !== '';

function isDate(v) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(v + 'T00:00:00Z');
  return !isNaN(d) && d.toISOString().slice(0, 10) === v;
}

function checkData(data) {
  const links = new Map(); // url -> where it is used
  const bad = (where, what) => problems.push(`${where}: ${what}`);

  const both = (where, obj) => {
    for (const lang of ['en', 'sv']) {
      if (!isText(obj?.[lang])) bad(where, `missing ${lang} text`);
    }
    // Short labels can be the same word in both languages; full sentences can't.
    if (isText(obj?.en) && obj.en === obj.sv && obj.en.length > 40) bad(where, 'Swedish text is identical to the English');
  };
  const date = (where, v) => {
    if (!isDate(v)) bad(where, `"${v}" is not a valid YYYY-MM-DD date`);
    else if (isDate(data.lastUpdated) && v > data.lastUpdated) bad(where, `${v} is later than lastUpdated (${data.lastUpdated})`);
  };
  const oneOf = (where, v, allowed) => {
    if (!allowed.includes(v)) bad(where, `"${v}" is not one of ${allowed.join(', ')}`);
  };
  const link = (where, url) => {
    if (!isText(url) || !url.startsWith('https://') || !URL.canParse(url)) return bad(where, `"${url}" is not a valid https link`);
    if (!links.has(url)) links.set(url, where);
  };
  const sources = (where, list) => {
    if (!Array.isArray(list) || !list.length) return bad(where, 'has no sources');
    list.forEach((s, i) => {
      if (!isText(s.label)) bad(`${where} source ${i + 1}`, 'missing label');
      link(`${where} source ${i + 1}`, s.url);
    });
  };

  if (!isDate(data.lastUpdated)) bad('lastUpdated', `"${data.lastUpdated}" is not a valid YYYY-MM-DD date`);
  else {
    // Allow one day so a run just after midnight in Sweden passes on a UTC machine.
    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    if (data.lastUpdated > tomorrow) bad('lastUpdated', `${data.lastUpdated} is in the future`);
  }
  oneOf('verdict answer', data.verdict?.answer, ['yes', 'no']);
  both('verdict', data.verdict);
  if (!Array.isArray(data.verdict?.no) || !data.verdict.no.length) bad('verdict no', 'list is empty');
  else data.verdict.no.forEach((line, i) => both(`verdict no ${i + 1}`, line));
  (data.stages || []).forEach((s, i) => both(`stage ${i}`, s));

  const ids = new Set();
  const tracks = data.tracks || [];
  if (!tracks.length) bad('tracks', 'list is empty');
  // News links are optional as a feature, but once one track has them every track must.
  const wantsNews = tracks.some((tr) => tr.latest || tr.more);
  for (const tr of tracks) {
    const where = `track ${tr.id}`;
    if (!isText(tr.id)) bad(where, 'missing id');
    if (ids.has(tr.id)) bad(where, 'id is used twice');
    ids.add(tr.id);
    if (!isText(tr.name)) bad(where, 'missing name');
    oneOf(`${where} kind`, tr.kind, KINDS);
    oneOf(`${where} state`, tr.state, STATES);
    if (!Number.isInteger(tr.stage) || !data.stages?.[tr.stage]) bad(where, `stage ${tr.stage} does not exist`);
    both(`${where} approach`, tr.approach);
    both(`${where} status`, tr.status);
    date(`${where} updated`, tr.updated);
    sources(where, tr.sources);
    if (wantsNews) {
      if (!tr.latest) bad(where, 'missing latest news link');
      else {
        date(`${where} latest`, tr.latest.date);
        both(`${where} latest title`, tr.latest.title);
        if (!isText(tr.latest.source)) bad(`${where} latest`, 'missing source');
        link(`${where} latest`, tr.latest.url);
      }
      if (!tr.more) bad(where, 'missing more news link');
      else {
        if (!isText(tr.more.label)) bad(`${where} more`, 'missing label');
        link(`${where} more`, tr.more.url);
      }
    }
  }

  const updates = data.updates || [];
  if (!updates.length) bad('updates', 'list is empty');
  updates.forEach((u, i) => {
    const where = `update "${u.title?.en || i + 1}"`;
    date(where, u.date);
    oneOf(`${where} tag`, u.tag, TAGS);
    if (u.track !== undefined && !ids.has(u.track)) bad(where, `track "${u.track}" does not exist`);
    both(`${where} title`, u.title);
    both(`${where} body`, u.body);
    sources(where, u.sources);
  });
  return links;
}

function fetchStatus(url) {
  const args = ['-sSL', '--compressed', '--max-time', '25', '-o', '/dev/null', '-A', 'Mozilla/5.0 (compatible; link check)',
    '-w', '%{http_code}', '--', url];
  return new Promise((resolve) => {
    // The code is 0 when the site was never reached.
    execFile('curl', args, (err, stdout) => resolve(Number(stdout) || 0));
  });
}

async function checkLinks(links) {
  const queue = [...links];
  let working = 0;
  const worker = async () => {
    for (let item; (item = queue.shift());) {
      const [url, where] = item;
      const code = await fetchStatus(url);
      if (code >= 200 && code < 300) working++;
      else if (code === 404 || code === 410) problems.push(`${where}: link is dead (${code}) ${url}`);
      // Anything else may only mean that this machine or a script isn't let in, so a reader has to look.
      else byHand.push(`${where} (${code ? `answered ${code}` : 'not reachable from here'}): ${url}`);
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  return working;
}

function serve() {
  const types = { '.html': 'text/html', '.json': 'application/json', '.png': 'image/png' };
  const server = http.createServer((req, res) => {
    let file = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (file.endsWith(path.sep)) file = path.join(file, 'index.html');
    if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { 'content-type': types[path.extname(file)] || 'text/plain' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

async function checkPage(data) {
  const { chromium } = require('playwright');
  const server = await serve();
  const origin = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  try {
    for (const lang of ['en', 'sv']) {
      for (const width of [1280, 375]) {
        const where = `page (${lang}, ${width}px)`;
        const page = await browser.newPage({ viewport: { width, height: 900 } });
        page.on('pageerror', (e) => problems.push(`${where}: script error: ${e.message}`));
        // Only the site itself is under test: skip fonts and Vercel's analytics.
        await page.route((url) => url.origin !== origin || url.pathname.startsWith('/_vercel/'), (r) => r.abort());
        await page.addInitScript((l) => localStorage.setItem('sockret-lang', l), lang);
        await page.goto(`${origin}/curewatch/`, { waitUntil: 'domcontentloaded' });
        await page.waitForFunction(() => document.getElementById('answer').textContent !== '…', null, { timeout: 10000 })
          .catch(() => problems.push(`${where}: the tracker never loaded`));
        const seen = await page.evaluate(() => ({
          tracks: document.querySelectorAll('#tracks .track').length,
          updates: document.querySelectorAll('#feed > li').length,
          text: document.querySelector('main').innerText,
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        }));
        if (seen.tracks !== data.tracks.length) problems.push(`${where}: shows ${seen.tracks} of ${data.tracks.length} tracks`);
        if (seen.updates !== data.updates.length) problems.push(`${where}: shows ${seen.updates} of ${data.updates.length} updates`);
        const junk = seen.text.match(/undefined|Invalid Date|\[object Object\]|\bNaN\b/);
        if (junk) problems.push(`${where}: shows "${junk[0]}"`);
        if (seen.overflow > 0) problems.push(`${where}: scrolls sideways by ${seen.overflow}px`);
        // A visit shows one random "no" line, so try them all.
        const wide = await page.evaluate(() => DATA.verdict.answer === 'yes' ? [] : DATA.verdict.no.filter((_, i) => {
          noLine = i;
          render();
          const a = document.getElementById('answer');
          return a.scrollWidth > a.clientWidth;
        }).map(t));
        for (const line of wide) problems.push(`${where}: verdict "${line}" is too wide`);
        await page.close();
      }
    }
  } finally {
    await browser.close();
    server.close();
  }
}

// Links already used in another git version of data.json.
function linksIn(ref) {
  const old = execFileSync('git', ['show', `${ref}:curewatch/data.json`], { cwd: ROOT, encoding: 'utf8' });
  return new Set(old.match(/https:\/\/[^"\s]+/g));
}

async function main() {
  const { values } = parseArgs({ options: { since: { type: 'string' } } });
  let data;
  try {
    data = JSON.parse(fs.readFileSync(path.join(__dirname, 'data.json'), 'utf8'));
  } catch (e) {
    console.error(`BROKEN  data.json: ${e.message}`);
    process.exit(1);
  }
  const links = checkData(data);
  if (values.since) for (const url of linksIn(values.since)) links.delete(url);
  const [working] = await Promise.all([
    checkLinks(links),
    checkPage(data).catch((e) => problems.push(`page: could not be checked: ${e.message.split('\n')[0]}`)),
  ]);

  console.log(`${data.tracks?.length} tracks, ${data.updates?.length} updates, ${links.size} ${values.since ? 'new ' : ''}links tried (${working} answered)`);
  for (const line of byHand) console.log(`OPEN BY HAND  ${line}`);
  for (const line of problems) console.log(`BROKEN  ${line}`);
  console.log(problems.length ? `Failed: ${problems.length} problem(s).` : 'Passed.');
  process.exitCode = problems.length ? 1 : 0;
}

main();
