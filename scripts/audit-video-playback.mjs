/**
 * Release QA only. No third-party runtime requests or application code changes.
 * A pass means actual media time advanced, not a successful HTTP status.
 * This does not certify the whole lecture's academic content or end-to-end playback.
 */
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { STUDY_VIDEOS, STUDY_EXTERNAL_VIDEOS, videoEmbedUrl } from '../src/lib/studyVideos.ts';

const resources = new Map();
for (const [topic, v] of Object.entries(STUDY_VIDEOS)) {
  const url = videoEmbedUrl(v);
  const row = resources.get(url) ?? { kind: 'youtube', url, title: v.title, start: v.start ?? 0, topics: [] };
  row.topics.push(topic);
  resources.set(url, row);
}
for (const [topic, v] of Object.entries(STUDY_EXTERNAL_VIDEOS)) {
  const row = resources.get(v.url) ?? { kind: 'publisher', url: v.url, title: v.title, start: 0, topics: [] };
  row.topics.push(topic);
  resources.set(v.url, row);
}
const queue = [...resources.values()];
const out = 'quality-reports/video-playback';
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ headless: true });
const results = [];
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
async function readMedia(page) {
  const states = [];
  for (const frame of page.frames()) {
    try {
      const media = await frame.evaluate(() => ({
        ad: Boolean(document.querySelector('.ad-showing,.ad-interrupting')),
        videos: [...document.querySelectorAll('video')].map(v => ({
          time: v.currentTime, duration: Number.isFinite(v.duration) ? v.duration : null,
          paused: v.paused, ready: v.readyState, src: v.currentSrc
        }))
      }));
      if (!media.ad) for (const [i, v] of media.videos.entries()) states.push({ frame: frame.url(), i, ...v });
    } catch { /* transient frame navigation is not evidence of a pass */ }
  }
  return states;
}
async function playerRestriction(page) {
  for (const frame of page.frames()) {
    let host;
    try { host = new URL(frame.url()).hostname; } catch { continue; }
    if (!['www.youtube.com','www.youtube-nocookie.com','youtube.com'].includes(host)) continue;
    const message = await frame.locator('body').innerText({timeout:1500}).catch(()=>'');
    if (/confirm you.re not a bot|sign in to confirm/i.test(message)) return {status:'provider-access-restricted',reason:'YouTube automated-access verification challenge'};
    if (/playback on other websites has been disabled/i.test(message)) return {status:'embed-restricted',reason:'Owner disabled embedded playback'};
    if (/this content isn.t available|video unavailable|this video is unavailable/i.test(message)) return {status:'provider-unavailable',reason:'Player reported unavailable; direct access may vary'};
  }
  return null;
}
async function clickPlay(page, youtube) {
  for (const frame of page.frames()) {
    if (youtube && !frame.url().includes('youtube-nocookie.com/embed/')) continue;
    for (const selector of ['button.ytp-large-play-button','button[aria-label="Play" i]','button[aria-label^="Play video" i]','[role="button"][aria-label="Play" i]','.vjs-big-play-button','.plyr__control--overlaid','[data-plyr="play"]','button[title="Play" i]']) {
      const button = frame.locator(selector).first();
      try {
        if (await button.isVisible()) { await button.click({ timeout: 1500 }); return; }
      } catch { /* consent, sign-in and access restrictions are not bypassed */ }
    }
    // A native video may expose its normal controls instead of a custom Play button.
    const native = frame.locator('video[controls]').first();
    try { if (await native.isVisible()) { await native.click({ timeout: 1500 }); return; } } catch {}
  }
}
async function audit(row, index) {
  const context = await browser.newContext({ viewport: { width: 960, height: 720 } });
  const page = await context.newPage();
  let result = { ...row, status: 'unverified', reason: 'No advancing content media observed' };
  try {
    if (row.kind === 'youtube') {
      // Same privacy-enhanced embed URL and referrer policy as TopicWatch.
      const origin = 'http://127.0.0.1:4173/video-audit';
      await page.route(origin, route => route.fulfill({
        contentType: 'text/html',
        body: '<!doctype html><meta charset="utf-8"><title>spyll. video audit</title><iframe title="Study video" width="850" height="490" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen src="' + row.url.replaceAll('&','&amp;') + '"></iframe>'
      }));
      await page.goto(origin, { waitUntil: 'domcontentloaded', timeout: 12000 });
    } else {
      const response = await page.goto(row.url, { waitUntil: 'domcontentloaded', timeout: 15000 });
      if (response && response.status() >= 400) throw Error('Publisher HTTP ' + response.status());
    }
    let previous = [];
    const deadline = Date.now() + 18000;
    let clicked = false;
    while (Date.now() < deadline) {
      const restriction = await playerRestriction(page);
      if (restriction) { result = { ...row, ...restriction }; break; }
      if (!clicked) { await clickPlay(page, row.kind === 'youtube'); }
      const current = await readMedia(page);
      if (current.some(v => !v.paused && v.ready >= 2)) clicked = true;
      const hit = current.find(v => {
        const old = previous.find(p => p.frame === v.frame && p.i === v.i && p.src === v.src);
        return old && !v.paused && v.ready >= 2 && v.time - old.time >= .5
          && v.time >= Math.max(0, row.start - 5) && v.duration != null && v.duration > row.start;
      });
      if (hit) {
        result = { ...row, status: 'playback-start-confirmed', observedTime: hit.time, duration: hit.duration };
        break;
      }
      previous = current;
      await sleep(1000);
    }
    if (result.status !== 'playback-start-confirmed') {
      await page.screenshot({ path: out + '/unverified-' + index + '.png', timeout: 3000 }).catch(() => {});
    }
  } catch (err) {
    result.reason = String(err.message ?? err).slice(0, 240);
  } finally { await context.close(); }
  return {...result,index};
}
let cursor = 0;
try {
  await Promise.all(Array.from({ length: 3 }, async () => {
    for (;;) {
      const index = cursor++;
      if (index >= queue.length) return;
      const result = await audit(queue[index], index);
      results.push(result);
      console.log('VIDEO_AUDIT ' + JSON.stringify(result));
    }
  }));
} finally {
  await browser.close();
  results.sort((a,b) => a.url.localeCompare(b.url));
  const passed = results.filter(r => r.status === 'playback-start-confirmed');
  const statusCounts = results.reduce((acc,r)=>(acc[r.status]=(acc[r.status]??0)+1,acc),{});
  const summary = { statusCounts, totalResources: queue.length, completedResources: results.length, playbackConfirmed: passed.length, unverified: queue.length - passed.length, confirmedTopics: passed.reduce((n,r) => n+r.topics.length,0), totalTopics: queue.reduce((n,r) => n+r.topics.length,0), results };
  await writeFile(out + '/report.json', JSON.stringify(summary, null, 2));
  console.log('VIDEO_AUDIT_SUMMARY ' + JSON.stringify({ ...summary, results: undefined }));
  if (passed.length !== queue.length) process.exitCode = 1;
}
