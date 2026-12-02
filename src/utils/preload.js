import * as D from '../data/portfolioData';
import { site, about } from '../data/siteData';
import { sections } from '../data/navigationData';
import { asset, appleVideo } from './assets';
import * as M from './music';
import { PREVIEWS } from '../components/PreviewReel';
import { FOCUS, parseRoute } from '../data/focusData';
import { SPOTS } from '../data/spotlightData';
// Three tiers, so the portfolio can be entered as early as possible:
//   1) CRITICAL (blocks the dive into the portfolio): logo, section icons, the animated background (+ its UI art) = what you SEE inside the window, plus the Rigging + Animation preview reels (the backgrounds load first).
//   2) PRIORITY (starts the moment tier 1 is done, in this order): the spotlight pictures, then the pop-up window art.
//   3) ON DEMAND: everything else. A section's thumbnails (+ its preview) load when you hover / touch its icon (prefetchSection) or open it; project videos stream when opened.
//      On a fast desktop connection a quiet idle trickle also warms the other sections, one file at a time.
// URLs are collected automatically from your data files (portfolioData / siteData) — new entries are picked up with no changes here.
// Missing files are skipped silently. Anything still loading after TIMEOUT_MS keeps loading in the background.
const PREVIEW_GATE = 0.8; // ✏️ share of each preview reel that must be downloaded before the portfolio can be entered (the remaining part loads while you look around)
const TIMEOUT_MS = 60000, BG_DELAY_MS = 300, IMG = /\.(webp|png|jpe?g|gif|avif|svg)(\?|$)/i, VID = /\.(webm|mp4)(\?|$)/i;
const R = parseRoute(location.hash, sections), FOC = R.focus ? FOCUS[R.focus] : null; // a focused link (#/rigging/focused …) preloads ONLY what that page uses; the normal link preloads the normal portfolio
const touch = matchMedia('(pointer:coarse)').matches, BG = appleVideo() ? ['/assets/backgrounds/backgroundApple.webm'] : ['/assets/backgrounds/background.webm', '/assets/backgrounds/foreground.webm'];
const COMMON = ['/assets/intro/color-logo.webp', '/assets/backgrounds/background.jpg', '/assets/ui/front-left.webp', '/assets/audio/PlayerIcon.webp', ...BG];
const CRIT_HOME = ['/assets/intro/color-logo.webp', '/assets/backgrounds/background.jpg', '/assets/ui/small-window.webp', '/assets/audio/PlayerIcon.webp', ...BG]; // what the desktop inside the window shows
const PRIORITY = [...SPOTS.map((x) => x.image).filter((u) => typeof u === 'string' && IMG.test(u)), '/assets/ui/main-window.webp', '/assets/ui/front-left.webp', '/assets/ui/back-right.webp', PREVIEWS.rigging?.src, PREVIEWS.animation?.src].filter(Boolean); // tier 2, in this order: the spotlight card pictures (shown on the first scroll), the pop-up window art, then the two preview reels
const STATIC = FOC
  ? [...COMMON, '/assets/ui/FocusedWindow.webp', '/assets/ui/FocusedLayerTop.webp', ...(touch ? ['/assets/ui/main-window.webp'] : []), ...(FOC.nav.includes('awards') ? ['/assets/ui/award-card.webp'] : []), ...(FOC.nav.includes('about') ? ['/assets/ui/about-layout.webp'] : [])] // (phones use the normal window frame, bigger screens the focused art)
  : CRIT_HOME;
function walk(o, out, seen = new Set()) { if (typeof o === 'string') { if ((o.startsWith('/assets/') || o.startsWith('http')) && (IMG.test(o) || VID.test(o))) out.add(o); return; }
  if (!o || typeof o !== 'object' || seen.has(o)) return; seen.add(o); for (const v of Object.values(o)) walk(v, out, seen); }

const imgTask = (url, rep) => new Promise((res) => { const i = new Image(); i.onload = i.onerror = () => { rep(1); res(); }; i.src = asset(url); });
const streamTask = async (url, rep) => { try { const r = await fetch(asset(url)); if (!r.ok || /html/.test(r.headers.get('content-type') || '')) return rep(1);
  const len = +r.headers.get('content-length') || 0, rd = r.body.getReader(); let got = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; got += value.length; if (len) rep(Math.min(0.99, got / len)); } } catch {} rep(1); };
// Like streamTask, but the returned promise resolves as soon as `g` (0..1) of the file has arrived — the rest keeps downloading in the background. Progress is reported as a share of g.
const streamGate = (url, rep, g) => new Promise((res) => { (async () => { try { const r = await fetch(asset(url)); if (!r.ok || /html/.test(r.headers.get('content-type') || '')) return rep(1);
  const len = +r.headers.get('content-length') || 0, rd = r.body.getReader(); let got = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; got += value.length; if (len) { const f = got / len; rep(Math.min(0.99, f / g)); if (f >= g) res(); } } } catch {} rep(1); res(); })(); });
const pool = async (items, n, fn) => { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) await fn(items[i++]); })); };
const calm = async () => { while (document.querySelector('.viewer')) await new Promise((r) => setTimeout(r, 700)); }; // background stage waits while a viewer/pop-up is open

export async function preloadAll(onProgress) {
  const save = navigator.connection?.saveData, phone = matchMedia('(pointer:coarse)').matches; // data saver: images only · phones: images + background videos only (the big project videos stream when opened)
  // ---- stage 1: critical ----
  const crit = new Set(STATIC); crit.add(site.logo); (FOC ? FOC.nav : sections.map((s) => s.id)).forEach((id) => crit.add(`/assets/icons/${id}.webp`));
  if (!save) { // focused link: its own preview reel is critical (a missing file is skipped silently). The normal portfolio loads the previews in tier 2.
    if (!FOC) [PREVIEWS.rigging, PREVIEWS.animation].forEach((p) => p && crit.add(p.src)); // the portfolio is not entered before the Rigging + Animation previews are ready (otherwise the loading panel shows)
    if (FOC) { const k = [R.focus, R.id, ...FOC.nav].find((x) => PREVIEWS[x]); if (k) crit.add(PREVIEWS[k].src); } // focused link: ONLY its own preview (the first match: the focus name, then the section, then the focused navigation)
  }
  Promise.resolve(M.init()).catch(() => {}); // (not awaited: the music player probes its files by itself) song 1 streams by itself through the player's <audio>; the other songs load when the player needs them
  const imgs = [...crit].filter((u) => !VID.test(u)), vids = save ? [] : [...crit].filter((u) => VID.test(u) && (!phone || /backgrounds|previews/.test(u))).sort((a, b) => /backgrounds/.test(b) - /backgrounds/.test(a));
  const total = imgs.length + vids.length || 1, frac = new Map(); let t = 0;
  const rep = (u) => (f) => { frac.set(u, f); const n = performance.now(); if (n - t > 90 || f === 1) { t = n; onProgress?.([...frac.values()].reduce((a, b) => a + b, 0) / total); } };
  const pv = vids.filter((u) => /previews/.test(u)), bgv = vids.filter((u) => !/previews/.test(u)); // the preview reels start right after the pictures + icons are in; you may enter once each has reached PREVIEW_GATE (the rest streams on in the background)
  const imgP = pool(imgs, 10, (u) => imgTask(u, rep(u))), bgP = pool(bgv, 2, (u) => streamTask(u, rep(u))), pvP = imgP.then(() => pool(pv, 2, (u) => streamGate(u, rep(u), PREVIEW_GATE)));
  const run = Promise.all([imgP, bgP, pvP]);
  await Promise.race([run, new Promise((r) => setTimeout(r, TIMEOUT_MS))]); onProgress?.(1);
  // ---- tier 2: priority files (right after tier 1, while the visitor looks at the window) ----
  setTimeout(async () => {
    if (FOC) { try { for (const id of FOC.nav) await prefetchSection(id, 5); } catch {} return; } // focused link: its own sections' thumbnails
    const noop = () => {}, pr = PRIORITY.filter((u) => !crit.has(u) && !(save && VID.test(u)));
    try { await pool(pr.filter((u) => !VID.test(u)), 3, (u) => imgTask(u, noop)); await pool(pr.filter((u) => VID.test(u)), 1, (u) => streamTask(u, noop)); } catch {}
    // ---- tier 3: a quiet trickle on fast desktop connections (hover / touch / open load a section sooner) ----
    if (save || phone || (navigator.connection?.effectiveType && navigator.connection.effectiveType !== '4g')) return;
    try { for (const id of ['rigging', 'animation', 'modelling', 'illustration', 'awards', 'projects', 'opinions', 'about']) { await calm(); await prefetchSection(id, 1, true); } } catch {}
  }, BG_DELAY_MS);
}

// ---- on demand: load one section's thumbnails (+ its preview reel) — called when its icon is hovered / touched / opened. Safe to call many times. ----
const done = new Map(), DATA_OF = () => ({ rigging: D.rigging, animation: D.animation, modelling: D.modelling, illustration: D.illustration, awards: D.awards, projects: D.projects, opinions: D.opinions, about });
export function prefetchSection(id, n = 4, idle = false) {
  if (done.has(id)) return done.get(id);
  const save = navigator.connection?.saveData, urls = new Set(); walk(DATA_OF()[id], urls);
  const imgs = [...urls].filter((u) => !VID.test(u)), pv = PREVIEWS[id]?.src; // project videos are never prefetched: they stream when opened
  const job = (async () => { await pool(imgs, n, async (u) => { if (idle) await new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 1500 }) : setTimeout(r, 60))); await imgTask(u, () => {}); });
    if (pv && !save && !matchMedia('(pointer:coarse)').matches) await streamTask(pv, () => {}); })().catch(() => {});
  done.set(id, job); return job;
}
