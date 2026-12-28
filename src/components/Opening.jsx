import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import StarField from './StarField';
import { about, site } from '../data/siteData';
import { asset, LOADING_BG } from '../utils/assets';
import Media from './Media';
import { SPOTS, focusSpots, BEST } from '../data/spotlightData';
import { INTRO, HERO_REEL } from '../data/focusData';
import PreviewReel from './PreviewReel';
import { play } from '../utils/sfx';
import * as M from '../utils/music';
import { ContactButton } from './Contact';
import { Snake } from './Intro';
import '../styles/opening.css';

// DESKTOP OPENING:  black console line → white flash → personal intro over the star field → scroll = a camera glides to a floating window that shows the REAL desktop,
// dollies through it, and hands control to the normal interactive desktop.   (CSS 3D perspective; no extra WebGL context / library.)
// The real <Desktop> is always rendered inside .ow-desk (never copied); when the opening ends the wrappers simply turn into `display: contents`, so nothing remounts.
// ✏️ To replace the stars with a fullscreen showreel later: in the JSX below swap <StarField … /> (inside .op-bg) for <video className="op-reel" src=… autoPlay muted loop playsInline />.
const MSG = "> Got an issue to fix or a vision to fulfil? I've got just what you need.";
const ART = 2515 / 1583, IX = 0.0525, IY = 0.18, IW = 0.8895, IH = 0.7277; // WindowBeginning.webp: aspect ratio + the transparent screen area (fractions of the image)
const STARS_STAY_ON_WINDOW = false; // false: the star field fades away together with the hero text on the first scroll · true: it stays behind the window until you dive in
const PERSPECTIVE = 1400; // px, must match .ow in opening.css
const smooth = (t) => (t = Math.min(1, Math.max(0, t))) * t * (3 - 2 * t), lerp = (a, b, t) => a + (b - a) * t, clamp = (v) => Math.min(1, Math.max(0, v));
const C = about.contact, tel = (C.phone || '').replace(/[^\d+]/g, '');
const IconIn = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 3A2.5 2.5 0 1 0 4.5 8 2.5 2.5 0 0 0 4.5 3zM2.5 9.5h4V21h-4zM9 9.5h3.8v1.6h.1c.6-1 1.9-1.9 3.8-1.9 4 0 4.8 2.6 4.8 6V21h-4v-5.2c0-1.3 0-2.9-1.8-2.9s-2 1.4-2 2.8V21H9z" /></svg>;
const IconMail = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm1.5 2L12 12.5 19.5 7z" /></svg>;
const IconCheck = () => <svg className="chk" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.2 16.6 4.9 12.3l-1.9 1.9 6.2 6.2L21 8.6l-1.9-1.9z" /></svg>;
const IconPhone = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 3h3l1.4 4.2-2 1.3a11 11 0 0 0 5.5 5.5l1.3-2L20 13.4v3A2.6 2.6 0 0 1 17.4 19 14.4 14.4 0 0 1 3 4.6 2.6 2.6 0 0 1 6.6 3z" /></svg>;

// "MAR TORRENTE": every letter is pushed away from the cursor and springs back (a tiny spring simulation, only runs while the pointer is near / letters are still moving).
function MuteBtn() { const [m, setM] = useState(M.getState().muted); useEffect(() => M.subscribe((st) => setM(st.muted)), []);
  return <button type="button" className="op-mute" aria-pressed={m} aria-label={m ? 'Unmute music' : 'Mute music'} data-sfx="tick" onClick={() => M.setMuted(!m)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 5V4L7 9H3z" fill="currentColor" />{m ? <path d="M16 9.5l5 5M21 9.5l-5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /> : <path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" />}</svg></button>; }
const COARSE = typeof matchMedia !== 'undefined' && matchMedia('(pointer:coarse)').matches;
const SMALLBG = typeof matchMedia !== 'undefined' && matchMedia('(max-width:900px),(pointer:coarse)').matches; // phones / tablets get the lighter intro-bg-m.webp
// One carousel card's picture. The carousel holds 3 copies of the list, so media is only mounted while the card is near the screen:
// pictures stay once seen, card clips (videos) are removed again when the card scrolls away → far fewer decoders running at once.
function SelImg({ s, children }) {
  const el = useRef(null), [near, setNear] = useState(false), [seen, setSeen] = useState(false);
  useEffect(() => { const n = el.current; if (!n || !('IntersectionObserver' in window)) { setNear(true); setSeen(true); return; }
    const io = new IntersectionObserver(([e]) => { setNear(e.isIntersecting); if (e.isIntersecting) setSeen(true); }, { rootMargin: '0px 260px' }); io.observe(n); return () => io.disconnect(); }, []);
  const clip = !!s.clip; // phones play the clips as well (only cards near the screen mount a video)
  return (<span className="sel-img" ref={el}>{clip ? (near ? <video src={asset(s.clip)} autoPlay muted loop playsInline preload="metadata" aria-hidden="true" /> : null) : (seen ? <Media src={s.image} video={s.video} alt="" label={s.title} ratio={1.6} /> : null)}{children}</span>);
}
function ScatterText({ text, tag: Tag = 'h1', cls = 'op-name', accent = -1 }) {
  const root = useRef();
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = root.current, nodes = [...el.querySelectorAll('.op-ch:not(.sp)')], st = nodes.map(() => ({ x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0 }));
    let raf = 0, ptr = null, last = 0, fs = 100;
    const frame = (now) => { const f = Math.min(3, (now - (last || now)) / 16.7); last = now; let moving = false;
      nodes.forEach((n, i) => { const s = st[i]; let tx = 0, ty = 0, tr = 0, g = 0;
        if (ptr) { const r = n.getBoundingClientRect(), dx = r.left + r.width / 2 - s.x - ptr.x, dy = r.top + r.height / 2 - s.y - ptr.y, d = Math.hypot(dx, dy) || 1, R = fs * 1.7;
          if (d < R) { const k = 1 - d / R, e = k * k * (3 - 2 * k); g = e; tx = (dx / d) * e * fs * 0.17; ty = (dy / d) * e * fs * 0.11; tr = (dx / R) * 6 * e; } }
        s.vx += (tx - s.x) * 0.045 * f; s.vy += (ty - s.y) * 0.045 * f; s.vr += (tr - s.r) * 0.045 * f; const dm = Math.pow(0.8, f); s.vx *= dm; s.vy *= dm; s.vr *= dm; s.x += s.vx * f; s.y += s.vy * f; s.r += s.vr * f;
        if (Math.abs(s.x) + Math.abs(s.y) + Math.abs(s.vx) + Math.abs(s.vy) + Math.abs(s.r) > 0.06) moving = true;
        n.style.transform = `translate3d(${s.x.toFixed(2)}px,${s.y.toFixed(2)}px,0) rotate(${s.r.toFixed(2)}deg)`; n.style.setProperty('--g', g.toFixed(3)); });
      raf = ptr || moving ? requestAnimationFrame(frame) : 0; if (!raf) last = 0; };
    const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
    const mv = (e) => { fs = parseFloat(getComputedStyle(el).fontSize) || 100; ptr = { x: e.clientX, y: e.clientY }; kick(); }, lv = () => { ptr = null; kick(); };
    el.addEventListener('pointermove', mv); el.addEventListener('pointerleave', lv);
    return () => { cancelAnimationFrame(raf); el.removeEventListener('pointermove', mv); el.removeEventListener('pointerleave', lv); nodes.forEach((n) => { n.style.transform = ''; }); };
  }, []);
  return <Tag className={cls} ref={root} aria-label={text}>{text.split(' ').map((w, wi, all) => <span key={wi} className={'op-w' + (wi === accent ? ' acc' : '')} aria-hidden="true">{[...w].map((c, i) => <span key={i} className="op-ch">{c}</span>)}{wi < all.length - 1 && <span className="op-ch sp">{'\u00A0'}</span>}</span>)}</Tag>;
}

// Email / phone: click copies the value and shows "Copied!" on the button itself (LinkedIn stays a normal link).
function CopyChip({ value, Icon, label, kind }) {
  const [ok, setOk] = useState(false), t = useRef();
  const copy = async () => {
    try { await navigator.clipboard.writeText(value); } catch { const ta = document.createElement('textarea'); ta.value = value; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch {} ta.remove(); }
    play('click'); setOk(true); clearTimeout(t.current); t.current = setTimeout(() => setOk(false), 1800); };
  useEffect(() => () => clearTimeout(t.current), []);
  return (<>
    <button type="button" className={ok ? 'copied' : ''} onClick={copy} aria-label={`Copy ${kind}: ${value}`}>
      <span className="op-ic"><Icon /><IconCheck /></span><span className="op-lbl"><span className="t">{label}</span><span className="ok" aria-hidden="true">Copied!</span></span></button>
    <span className="op-sr" role="status">{ok ? `${kind} copied to clipboard` : ''}</span>
  </>);
}

export default function Opening({ active, reenter, loaded, pct = 0, onDone, onPick, focus = null, children }) {
  const FI = focus && INTRO[focus] ? INTRO[focus] : null, LIST = FI ? focusSpots(focus) : SPOTS, reelBase = FI && HERO_REEL[focus], [reelOpen, setReelOpen] = useState(false);
  const [step, setStep] = useState('console'), [typed, setTyped] = useState(0), [flash, setFlash] = useState(false), [hintTxt, setHintTxt] = useState('SCROLL'), [bgUrl, setBgUrl] = useState(null);
  const [ci, setCi] = useState(0);
  const [mob] = useState(() => !matchMedia('(pointer:fine) and (min-width:761px)').matches);
  const isPt = () => !matchMedia('(pointer:fine) and (min-width:761px)').matches && innerHeight > innerWidth * 0.9; // portrait phones/tablets: window near the top, spotlight cards underneath // portrait phones/tablets only: no 3D window (landscape art); landscape touch screens get the same window + flanking cards as the desktop
  // // phones & tablets: no 3D window (it is landscape art); the desktop fades/zooms in instead
  const win = useRef(), clip = useRef(), desk = useRef(), hero = useRef(), bg = useRef(), hint = useRef(), back = useRef(), frm = useRef(), art = useRef(), selbg = useRef(), aboutEl = useRef(), stars = useRef(), sel = useRef(), enter = useRef(), fg = useRef(), bgl = useRef(), bgi = useRef(), skipB = useRef(), track = useRef(), loadedRef = useRef(loaded), ctl = useRef({});
  loadedRef.current = loaded; const pctRef = useRef(pct); pctRef.current = pct; const [wait, setWait] = useState(false); // wait = the visitor already scrolled in but the desktop is still loading → loading panel + snake in the window
  const pickRef = useRef(onPick); pickRef.current = onPick;
  useEffect(() => { // the display font loads first (logo + fonts + particles come before everything else)
    if (!active) return; const f = new FontFace('Zaslia', `url(${asset('/assets/fonts/Zaslia-Regular.otf')})`); f.load().then(() => document.fonts.add(f)).catch(() => {}); }, [active]);

  useEffect(() => { // public/assets/ui/LoadingBG.webp (same file as the loading screen); no file = no background, one request only
    if (!active || bgUrl) return; let dead = false; const u = asset(LOADING_BG), im = new Image(); im.onload = () => !dead && setBgUrl(u); im.src = u; return () => { dead = true; }; }, [active]);

  // 1) console typing → 2) flash → 3) hero
  useEffect(() => {
    if (!active || step !== 'console') return; let i = 0, hold, iv; const t0 = setTimeout(() => { iv = setInterval(() => { setTyped(++i); if (i >= MSG.length) { clearInterval(iv); hold = setTimeout(go, 950); } }, 32); }, 350);
    const go = () => { clearInterval(iv); clearTimeout(hold); clearTimeout(t0); removeEventListener('pointerdown', go); removeEventListener('keydown', go); setTyped(MSG.length); setFlash(true); setTimeout(() => setStep('hero'), 650); }; // click / key skips the typing
    addEventListener('pointerdown', go); addEventListener('keydown', go);
    return () => { clearInterval(iv); clearTimeout(hold); clearTimeout(t0); removeEventListener('pointerdown', go); removeEventListener('keydown', go); };
  }, [active, step]);

  // 4) SCROLL CHOREOGRAPHY
  //   stage 0  hero (name, contact, tools)
  //   scroll ↓ the hero + background drift up and fade to black, the window springs up from below and bounces into the middle  (stage 1)
  //   scroll ↓ again: the camera dives through the window into the real desktop (fast, accelerating)  →  onDone()
  //   scroll ↑ reverses every step. From the desktop, App.jsx can restart the opening with reenter=true: it starts INSIDE the window and flies back out.
  useLayoutEffect(() => {
    if (!active || step !== 'hero') return;
    const re = !!reenter, auto = reenter === 'auto', calm = matchMedia('(prefers-reduced-motion: reduce)').matches; // reenter === 'auto' (the BACK TO INTRO button) flies out by itself · true (scroll up) waits for the wheel
    const S = { T: re ? 2 : 0, s: re ? 2 : 0, v: 0, dT: re && !auto ? 1 : 0, d: re ? 1 : 0, armed: !re || auto, want: false, hx: 0, hy: 0, dv: 0, lockB: 0, back: 0, lock: 0, tx: 0, ty: 0, mx: 0, my: 0, last: performance.now(), done: false }, G = {};
    let raf, txt = 'SCROLL', waitS = false;
    const fit = () => { const vw = innerWidth, vh = innerHeight, pt = (G.pt = isPt()), root = win.current.parentNode; root.classList.toggle('pt', pt);
      const short = vh < 520, Wb = pt ? Math.min(vw * 0.92, vh * 0.5 * ART) : Math.min(vh * (short ? 0.58 : 0.6) * ART, vw * 0.78), Hb = Wb / ART, ox = IX + IW / 2, oy = IY + IH / 2, IWp = Wb * IW, shift = pt ? vh * 0.03 : vh * (short ? 0.06 : 0.04);
      Object.assign(win.current.style, { width: Wb + 'px', height: Hb + 'px', left: vw / 2 - Wb * ox + 'px', top: vh / 2 - Hb * oy + 'px', transformOrigin: `${ox * 100}% ${oy * 100}%` }); // the screen area's centre sits at the viewport centre → the dolly is exact
      Object.assign(clip.current.style, { left: IX * 100 + '%', top: IY * 100 + '%', width: IW * 100 + '%', height: IH * 100 + '%' });
      const ds = Math.max(IWp / vw, (Hb * IH) / vh); desk.current.style.setProperty('--ds', ds.toFixed(5)); // the real desktop (100vw × 100vh) shrunk to COVER the screen area (any aspect ratio, no black bars)
      G.vw = vw; G.vh = vh; G.zEnd = PERSPECTIVE * (1 - ds); G.offY = (oy - 0.5) * Hb + shift; // at zEnd the screen area is exactly viewport-wide, i.e. the desktop is back at 1:1
      root.style.setProperty('--et', vh / 2 + shift - Hb / 2 + Hb * IY * 0.04 - 6 - vh * 0.05 + 'px'); // "Enter my portfolio" heading sits right above the window
      // IntroBG: one tall picture that scrolls slower than the content (k < 1). It is anchored so its bottom (the plants) lands at the end of the scroll.
      const bw = Math.max(vw, vh * (pt ? 0.9 : 0.5)), H = Math.max(bw * 3000 / 1673, vh * 1.25), k = Math.min(0.8, (H - vh) / (2 * vh)), w2 = H / 3000 * 1673;
      G.k = k; G.by0 = Math.min(0, vh - H + 2 * k * vh); if (bgi.current) Object.assign(bgi.current.style, { width: w2 + 'px', height: H + 'px' }); };
    const add = (dy) => { if (S.done) return; const now = performance.now();
      if (dy > 0) { S.back = 0;
        if (S.T < 2) { if (dy > 3 && now > S.lock) { S.T++; S.lock = now + 1000; } }                         // each scroll moves one section down (the lock swallows trackpad inertia)
        else if (dy > 3 && now > S.lock && S.dT < 1 && !S.want) { if (loadedRef.current) S.dT = 1; else S.want = true; } // last section: ONE continuous dive into the desktop
      } else if (dy < -3) {
        if (S.dT > 0 || S.want) { S.want = false; S.dT = 0; S.lockB = now + 900; pickRef.current?.(null); } // scrolling back up (even mid-dive) glides back out of the window and cancels a spotlight click
        else if (S.T > 0 && now > S.lock && now > S.lockB && S.d < 0.03) { S.back -= dy; if (S.back > 140) { S.T--; S.lock = now + 1000; S.back = 0; } } // …and one more scroll up: previous section
      } };
    const wheel = (e) => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; add(e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY); };
    const key = (e) => { if (S.want && !loadedRef.current) return; /* the snake uses the arrow keys while it loads */ const k = e.key; if (k === 'ArrowDown' || k === 'PageDown' || (k === ' ' && !e.target.closest?.('a,button,[tabindex]'))) { e.preventDefault(); add(220); } else if (k === 'ArrowUp' || k === 'PageUp') { e.preventDefault(); add(-220); } else if (k === 'End') ctl.current.skip(); else if (k === 'Home') { S.T = 0; S.dT = 0; } };
    let ty0 = 0, tx0 = 0, ax = null; const ts = (e) => { ty0 = e.touches[0].clientY; tx0 = e.touches[0].clientX; ax = null; },
      tm = (e) => { const y = e.touches[0].clientY, x = e.touches[0].clientX; if (!ax) { if (Math.abs(x - tx0) + Math.abs(y - ty0) < 8) return; ax = Math.abs(x - tx0) > Math.abs(y - ty0) ? 'x' : 'y'; } if (ax === 'y') add((ty0 - y) * 2.2); ty0 = y; }; // a sideways drag belongs to the carousel
    const pm = (e) => { S.tx = (e.clientX / innerWidth) * 2 - 1; S.ty = (e.clientY / innerHeight) * 2 - 1; };
    // phone tilt (gyroscope) drives the same soft parallax the mouse does on desktop; iOS asks for permission on the first tap
    let gyOn = false;
    const gy = (e) => { if (e.gamma == null || e.beta == null) return; const a = screen.orientation?.angle ?? window.orientation ?? 0; let gx, gyv;
      if (a === 90) { gx = e.beta; gyv = -e.gamma; } else if (a === 270 || a === -90) { gx = -e.beta; gyv = e.gamma; } else { gx = e.gamma; gyv = e.beta; }
      if (S.by0 == null) S.by0 = gyv; S.by0 += (gyv - S.by0) * 0.004; S.tx = Math.max(-1, Math.min(1, gx / 18)); S.ty = Math.max(-1, Math.min(1, (gyv - S.by0) / 18)); };
    const startGyro = () => { if (gyOn || typeof DeviceOrientationEvent === 'undefined') return; const go = () => { gyOn = true; addEventListener('deviceorientation', gy); };
      if (DeviceOrientationEvent.requestPermission) DeviceOrientationEvent.requestPermission().then((r) => r === 'granted' && go()).catch(() => {}); else go(); };
    const on = (m) => { if (mob) m('touchend', startGyro, { passive: true }); m('wheel', wheel, { passive: true }); m('keydown', key); m('touchstart', ts, { passive: true }); m('touchmove', tm, { passive: true }); if (!mob) m('pointermove', pm, { passive: true }); m('resize', fit); };
    ctl.current.skip = () => { S.T = 2; S.lock = 0; if (loadedRef.current) S.dT = 1; else S.want = true; }; ctl.current.next = () => add(400); ctl.current.back = () => add(-220);
    const render = (now, dt) => {
      const f = Math.min(3, dt / 16.7);
      const bn = S.T < 2; S.v += (S.T - S.s) * (bn ? 0.013 : 0.012) * f; S.v *= Math.pow(bn ? 0.865 : 0.85, f); S.s += S.v * f;                // soft spring (~0.9 s, tiny overshoot). Lower 0.012 = slower · lower 0.85 = bouncier
      if (S.dT < 1) S.armed = true; if (S.want && loadedRef.current) { S.want = false; S.dT = 1; }
      S.dv += (S.dT - S.d) * 0.016 * f; S.dv *= Math.pow(0.734, f); S.d += S.dv * f; if (S.d < 0) { S.d = 0; S.dv = 0; } if (S.d > 1) { S.d = 1; S.dv = 0; } // the dive is a critically-damped spring (smooth, no overshoot, ~0.8 s). Raise 0.016 = faster
      S.mx += (S.tx - S.mx) * 0.06; S.my += (S.ty - S.my) * 0.06; S.hx += (S.tx - S.hx) * 0.035; S.hy += (S.ty - S.hy) * 0.035; // hx/hy: slower, for the floaty hero
      const P = S.s, Pc = Math.max(0, P), s = P - 1, hid = P > 0.85 || S.d > 0.5;
      if (hid !== S.hid) { S.hid = hid; const ow = bg.current?.parentElement; if (ow) hid ? ow.setAttribute('data-hid', '1') : ow.removeAttribute('data-hid'); const hv = bg.current?.querySelector('video'); if (hv) { if (hid) hv.pause(); else hv.play().catch(() => {}); } } // hero covered → its video + stars rest
      const cov = P < 0.5; if (cov !== S.cov) { S.cov = cov; window.dispatchEvent(new CustomEvent('mar:cover', { detail: cov })); } // desktop background loop is invisible on the first screen → it can rest too
      const  sc = Math.min(1, Math.max(0, s)), b = Math.min(1, Math.max(0, S.d)), vh = G.vh, dv = 1 - smooth(b / 0.12);
      const x = lerp(G.vw * 0.06, 0, sc), y = (1 - s) * vh * 0.95 + Math.sin(now / 900) * 6 * (1 - b) * sc + G.offY * (1 - b), z = lerp(-950, 0, sc) + b * G.zEnd;
      const rY = lerp(-14, 0, sc) + S.mx * 4 * (1 - b) * sc, rX = lerp(8, 0, sc) - S.my * 3 * (1 - b) * sc, rZ = -Math.sin(b * Math.PI) * 1.6;
      win.current.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,${z.toFixed(1)}px) rotateX(${rX.toFixed(2)}deg) rotateY(${rY.toFixed(2)}deg) rotateZ(${rZ.toFixed(2)}deg)`;
      win.current.style.opacity = smooth(s / 0.4).toFixed(3);
      if (frm.current) frm.current.style.opacity = (1 - smooth((b - 0.45) / 0.45)).toFixed(3); // the frame melts away as you zoom into the screen
      // the three sections are one continuous page: panel i sits at translateY((i − P)·vh)
      const h = 1 - smooth(P / 0.75); if (hero.current) { hero.current.style.opacity = h.toFixed(3); hero.current.style.transform = `translate3d(0,${(-Pc * vh).toFixed(1)}px,0)`; hero.current.style.visibility = h < 0.02 ? 'hidden' : 'visible';
        if (h >= 0.02 && !calm) [...hero.current.children].forEach((n, i) => { const d = [[10, 7], [22, 14], [14, 9], [8, 5], [5, 3]][i] || [6, 4]; // soft parallax: each hero layer drifts against the cursor by a different amount + a slow idle float
          n.style.translate = `${(-S.hx * d[0] + Math.sin(now / 1700 + i * 0.9) * 3).toFixed(2)}px ${(-S.hy * d[1] + Math.cos(now / 2100 + i * 1.3) * 4).toFixed(2)}px`; }); }
      if (bg.current) { bg.current.style.transform = `translate3d(${(-S.hx * 12).toFixed(1)}px,${(-Pc * vh - S.hy * 8).toFixed(1)}px,0)`; bg.current.style.visibility = P > 1.05 ? 'hidden' : 'visible'; }
      { const on = P > 0.02 && P < 2.1 && b < 0.5; [selbg, aboutEl].forEach((r) => { if (!r.current) return; r.current.style.transform = `translate3d(0,${((1 - P) * vh).toFixed(1)}px,0)`; r.current.style.visibility = on ? 'visible' : 'hidden'; r.current.style.opacity = dv.toFixed(3); r.current.style.pointerEvents = Math.abs(P - 1) < 0.35 ? 'auto' : 'none'; }); }
      if (sel.current) { sel.current.style.transform = `translate3d(0,${(-Pc * vh).toFixed(1)}px,0)`; sel.current.style.visibility = h < 0.02 || b > 0.5 ? 'hidden' : 'visible'; sel.current.style.opacity = h.toFixed(3); sel.current.style.pointerEvents = P < 0.5 ? 'auto' : 'none'; } // the carousel is the bottom half of the FIRST screen: it scrolls away with it
      if (enter.current) { enter.current.style.transform = `translate3d(0,${((2 - P) * vh).toFixed(1)}px,0)`; enter.current.style.opacity = (dv * smooth((P - 1.15) / 0.6)).toFixed(3); }
      if (fg.current) { fg.current.style.transform = `translate3d(${(-S.hx * 18).toFixed(1)}px,${(-Pc * vh * 1.35 - S.hy * 10).toFixed(1)}px,0)`; fg.current.style.opacity = dv.toFixed(3); fg.current.style.visibility = Pc * 1.35 > 1.6 || dv < 0.01 ? 'hidden' : 'visible'; } // foreground: leaves FIRST (1.35× the content speed)
      if (bgl.current) { bgl.current.style.opacity = dv.toFixed(3); bgi.current.style.transform = `translate3d(${(-S.hx * 6).toFixed(1)}px,${(G.by0 - G.k * vh * Pc - S.hy * 4).toFixed(1)}px,0)`; } // background: 0.8× or slower
      if (skipB.current) { const o = 1 - smooth(P / 0.5); skipB.current.style.opacity = (0.7 * o).toFixed(3); skipB.current.style.pointerEvents = o > 0.3 ? 'auto' : 'none'; }
      if (stars.current) { stars.current.style.opacity = (dv * smooth((P - 0.3) / 0.5)).toFixed(3); stars.current.style.visibility = P < 0.3 || dv < 0.01 ? 'hidden' : 'visible'; }
      const fade = 1 - smooth((b - 0.3) / 0.55);
      if (art.current) { art.current.style.opacity = fade.toFixed(3); art.current.style.transform = `translate3d(${(-S.hx * 10).toFixed(1)}px,${((2 - P) * vh - S.hy * 7).toFixed(1)}px,0) scale(1.06)`; } // LoadingBG: the third panel, slides in under the black one
      if (down.current) down.current.style.opacity = Math.max(0, 1 - smooth(P / 0.18)).toFixed(3);
      if (hint.current) { const dist = Math.min(Math.abs(P - 1), Math.abs(P - 2)), o = (1 - smooth(dist / 0.22)) * (1 - smooth(S.d / 0.08)); hint.current.style.opacity = o.toFixed(3);
        if (back.current) { const o2 = smooth((P - 1.85) / 0.15) * (1 - smooth(S.d / 0.08)); back.current.style.opacity = o2.toFixed(3); back.current.style.pointerEvents = o2 > 0.5 ? 'auto' : 'none'; }
        const w = S.want && !loadedRef.current; if (w !== waitS) { waitS = w; setWait(w); } const ld = !loadedRef.current ? `LOADING ${Math.round(pctRef.current * 100)}% · ` : '';
        { const st = Math.round(P); if (S.st !== undefined && st !== S.st && loadedRef.current) play(st > S.st ? 'open' : 'close'); S.st = st; }
        const t = w ? `LOADING ${Math.round(pctRef.current * 100)}%` : S.T === 2 ? ld + (mob ? 'SWIPE UP TO ENTER' : 'SCROLL TO ENTER') : (mob ? 'SWIPE UP' : 'SCROLL'); if (t !== txt) { txt = t; setHintTxt(t); } }
      if (S.dT >= 1 && S.d >= 0.995 && S.armed && !S.done) { S.done = true; cancelAnimationFrame(raf); ['.ow-win', '.ow-clip', '.ow-desk'].forEach((q) => { const n = document.querySelector(q); if (n) n.style.cssText = ''; }); onDone(); } };
    const tick = (now) => { const dt = Math.min(64, now - S.last); S.last = now; render(now, dt); if (!S.done) raf = requestAnimationFrame(tick); };
    on(addEventListener); if (mob && typeof DeviceOrientationEvent !== 'undefined' && !DeviceOrientationEvent.requestPermission) startGyro(); fit(); render(performance.now(), 16.7); // first frame is drawn before the browser paints (no flash when re-entering from the desktop)
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); window.dispatchEvent(new CustomEvent('mar:cover', { detail: false })); setWait(false); on(removeEventListener); removeEventListener('deviceorientation', gy); };
  }, [active, step]);

  const N = LIST.length, LOOP = [...LIST, ...LIST, ...LIST], auto = useRef({ pause: 0 });
  const stepOf = (t) => { const c = t.querySelector('.sel-card'); return c ? c.offsetWidth + parseFloat(getComputedStyle(t).columnGap || 16) : 300; };
  useEffect(() => { // the carousel drifts slowly by itself and loops endlessly (3 copies of the list; the scroll position is wrapped back into the middle copy)
    if (!active || step !== 'hero') return; const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; let raf = 0, last = 0, pos = -1;
    const place = () => { const t = track.current; if (!t) return; pos = stepOf(t) * N; t.scrollLeft = pos; }; place(); addEventListener('resize', place);
    const tick = (now) => { const t = track.current, dt = Math.min(64, now - (last || now)); last = now;
      if (t) { const vis = sel.current?.style.visibility === 'visible';
        if (!vis) { raf = requestAnimationFrame(tick); return; } // the carousel is out of sight (About / window stage): no layout reads, no writes
        const cx = t.scrollLeft + t.clientWidth / 2; for (const c of t.children) { const f = Math.max(0, 1 - Math.abs(c.offsetLeft + c.offsetWidth / 2 - cx) / (c.offsetWidth * 0.95)); if (f > 0 || c._f > 0) { c.style.setProperty('--f', f.toFixed(3)); c._f = f; } }
        const st = stepOf(t), W = st * N;
        if (t.scrollLeft < W - st * 0.01 || t.scrollLeft >= 2 * W) { const w = ((t.scrollLeft - W) % W + W) % W + W; if (Math.abs(w - t.scrollLeft) > 1) { t.scrollLeft = w; pos = w; } }
        if (!vis || calm || now < auto.current.pause) pos = t.scrollLeft; else { pos += dt * 0.026; t.scrollLeft = pos; } }
      raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick); return () => { cancelAnimationFrame(raf); removeEventListener('resize', place); }; }, [active, step]);
  const hold = (ms = 5000) => { auto.current.pause = performance.now() + ms; };
  const slide = (d) => { hold(); const t = track.current; if (t) t.scrollBy({ left: d * stepOf(t), behavior: 'smooth' }); };
  const onTrack = () => { const t = track.current; if (!t) return; const st = stepOf(t), i = Math.round((t.scrollLeft - st * N) / st); setCi(((i % N) + N) % N); };
  const goTo = (i) => { hold(); const t = track.current; if (t) t.scrollTo({ left: (N + i) * stepOf(t), behavior: 'smooth' }); };
  const open = (s) => { onPick?.(s); ctl.current.skip?.(); };
  const down = useRef(null), [tip, setTip] = useState(null), tipT = useRef();
  useEffect(() => { if (!tip) return; const off = (e) => { if (!e.target.closest?.('.op-tool')) { setTip(null); document.activeElement?.blur?.(); } }; addEventListener('pointerdown', off, true); return () => removeEventListener('pointerdown', off, true); }, [tip]); // tap anywhere else (or the same icon again) hides the name
  const toolsEl = (cls) => (<div className={cls} aria-label="Software I use"><small>TOOLS</small><div className="op-pill">{about.software.slice(0, 10).map((s) => <span key={s.name} className={"op-tool" + (tip === s.name ? " on" : "")} data-name={s.name} tabIndex={0} onClick={() => { clearTimeout(tipT.current); if (tip === s.name) { setTip(null); return; } setTip(s.name); tipT.current = setTimeout(() => setTip(null), 5000); }}><img src={asset(s.icon)} alt={s.name} draggable="false" onError={(e) => { e.currentTarget.parentNode.style.display = 'none'; }} /></span>)}</div></div>);
  return (<div className={'ow' + (active ? ' on' : '') + (mob ? ' mob' : '') + (mob && Math.min(innerWidth, innerHeight) >= 600 ? ' tab' : '') + (isPt() ? ' pt' : '')}>
    {active && <div className="op-art" ref={art} aria-hidden="true" style={{ opacity: 0, backgroundImage: bgUrl ? `url(${bgUrl})` : undefined }} />}
    {active && <div className="op-bg" ref={bg} aria-hidden="true"><StarField count={COARSE ? 7 : 16} size={0.7} alpha={0.55} shooting={false} />
      <video className={"op-reel" + (reelBase ? " clickable" : "")} key={reelBase || "hero"} onClick={reelBase ? () => setReelOpen(true) : undefined} autoPlay muted loop playsInline preload="auto" aria-hidden="true" onCanPlay={(e) => e.currentTarget.classList.add("on")} onError={(e) => e.currentTarget.classList.remove("on")}>{/* hero background video: drop hero.webm (+ hero.mp4 for iPhone/Safari) into public/assets/intro/ — until a file exists the stars show */}<source src={asset(reelBase ? reelBase + ".webm" : "/assets/intro/hero.webm")} type="video/webm" />{!reelBase && <source src={asset("/assets/intro/hero.mp4")} type="video/mp4" />}</video></div>}
    {active && step === 'hero' && <div className="op-selbg" ref={selbg} aria-hidden="true" style={bgUrl ? { backgroundImage: `url(${bgUrl})` } : undefined} />}
    {active && step === 'hero' && <div className="op-stars" ref={stars} aria-hidden="true" style={{ opacity: 0 }}><StarField count={COARSE ? 7 : 15} size={0.75} alpha={0.75} shooting={false} /></div>}
    {active && step === 'hero' && <div className="op-bgl" ref={bgl} aria-hidden="true"><img ref={bgi} src={asset(SMALLBG ? '/assets/intro/intro-bg-m.webp' : '/assets/intro/intro-bg.webp')} alt="" draggable="false" decoding="async" onError={(e) => { const im = e.currentTarget; if (SMALLBG && !im.dataset.full) { im.dataset.full = 1; im.src = asset('/assets/intro/intro-bg.webp'); } else im.style.display = 'none'; }} /></div>}
    <div className="ow-win" ref={win} style={active ? { opacity: 0 } : undefined}>
      <div className="ow-clip" ref={clip}><div className="ow-desk" ref={desk}>{children}</div>
        {active && wait && <div className="op-wait" role="status" onTouchMove={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()}>
          <div className="op-wait-txt"><b>Loading the desktop</b><span className="op-wait-n">{Math.round(pct * 100)}%</span><i className="op-wait-bar"><u style={{ transform: `scaleX(${Math.max(0.03, pct)})` }} /></i><small>Play a round of snake. You will go in by yourself as soon as it is ready.</small></div>
          <Snake /></div>}</div>
      {active && <img className="ow-frame" ref={frm} src={asset('/assets/ui/WindowBeginning.webp')} alt="" draggable="false" />}
    </div>
    {active && step === 'console' && <div className="op-console" role="status"><p>{MSG.slice(0, typed)}<i className="op-caret" /><span className="op-ghost" aria-hidden="true">{MSG.slice(typed)}</span></p></div>}
    {active && step === 'hero' && (<>
      <section className="op-hero" ref={hero} aria-label={`${site.name} — introduction`}>
        <div className="op-brand" aria-hidden="true"><i /><img className="op-logo" src={asset('/assets/intro/color-logo.webp')} alt="" draggable="false" /><i /></div>
        <ScatterText text={site.name} />
        <p className="op-role">Digital Entertainment Design Engineer <span>✦</span> {FI ? FI.label : "3D/2D Generalist"}</p>
        <nav className="op-contact" aria-label="Contact">
          <a href={C.linkedin} target="_blank" rel="noreferrer"><IconIn />LinkedIn</a>
          <CopyChip value={C.email} Icon={IconMail} label={C.email} kind="email address" />
          <CopyChip value={C.phone} Icon={IconPhone} label={C.phone} kind="phone number" />
        </nav>
        {toolsEl("op-tools")}
      </section>
      <section className="op-sel" ref={sel} aria-label="Selected work">
        <header className="sel-head"><div className="sel-hl"><h2><i>✦</i>Selected work<span className="sel-line" aria-hidden="true" /></h2><p>{FI ? FI.sub : 'A selection of my recent projects'}</p></div>
          <button type="button" className="sel-all" onClick={() => open({ section: FI ? focus : 'projects', project: null, key: 'all' })}>{FI ? FI.viewAll : 'View all projects'}<span className="sel-go" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12h13m-5-6 6 6-6 6" /></svg></span></button></header>
        <div className="sel-car">
          <button type="button" className="sel-arr l" aria-label="Previous project" onClick={() => slide(-1)}><svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7" /></svg></button>
          <div className="sel-track" ref={track} role="list" aria-label="Featured projects" onScroll={onTrack} onPointerEnter={(e) => e.pointerType === 'mouse' && hold(1e9)} onPointerLeave={(e) => e.pointerType === 'mouse' && (auto.current.pause = 0)} onTouchStart={() => hold(3500)} onFocus={() => hold(8000)}>
            {LOOP.map((s, n) => (<button type="button" key={s.key + n} role="listitem" aria-hidden={n < N || n >= 2 * N ? true : undefined} tabIndex={n < N || n >= 2 * N ? -1 : undefined} className={"sel-card" + (s.bare ? " bare" : "") + (s.notag ? " notag" : "")} onClick={() => open(s)} aria-label={`${s.title}: ${s.text} Open it in the portfolio.`}>
              <SelImg s={s}>
                <em>{s.tag}</em><span className="sel-info"><b>{s.title}{BEST.has(s.project) && <svg className="sel-star" viewBox="0 0 24 24" aria-label="One of my best" role="img"><path d="M12 1.5c.6 5.6 2.9 9.9 10.5 10.5-7.6.6-9.9 4.9-10.5 10.5C11.4 16.9 9.1 12.6 1.5 12 9.1 11.4 11.4 7.1 12 1.5z" /></svg>}</b><small>{s.text}</small></span><span className="sel-go" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12h13m-5-6 6 6-6 6" /></svg></span></SelImg></button>))}
          </div>
          <button type="button" className="sel-arr r" aria-label="Next project" onClick={() => slide(1)}><svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7" /></svg></button>
        </div>
        <div className="sel-dots" role="group" aria-label="Choose a project">{N <= 9 && LIST.map((s, i) => <button type="button" key={s.key} className={i === ci ? 'on' : ''} aria-label={`Show ${s.title}`} aria-current={i === ci} onClick={() => goTo(i)} />)}</div>
        <div className="sel-tag"><ScatterText text="Art with a purpose." tag="p" cls="op-tagline" accent={3} />
          <div className="sel-vals"><i aria-hidden="true" /><span>Innovation ✦ Empathy ✦ Wonder</span><i aria-hidden="true" /></div>
          <button type="button" className="sel-down" aria-label="Scroll down" onClick={() => ctl.current.next?.()}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg></button></div>
      </section>
      <section className="op-about" ref={aboutEl} aria-label="About me">
        <figure className="ab-arch"><svg viewBox="0 0 300 400" role="img" aria-label="Portrait of Mar">
          <defs><clipPath id="ab-arch-clip"><path d="M0 400V150a150 150 0 0 1 300 0v250z" /></clipPath><linearGradient id="ab-arch-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3a2112" /><stop offset="1" stopColor="#120a06" /></linearGradient></defs>
          <path d="M0 400V150a150 150 0 0 1 300 0v250z" fill="url(#ab-arch-bg)" />
          <image href={asset('/assets/about/me.webp')} width="300" height="400" preserveAspectRatio="xMidYMin slice" clipPath="url(#ab-arch-clip)" />
          <path d="M1.5 398.5V150a148.5 148.5 0 0 1 297 0v248.5z" fill="none" stroke="#E8963C" strokeWidth="3" /></svg></figure>
        <div className="ab-txt">
          <div className="ab-hd"><ScatterText text="Hi, I’m Mar" tag="h2" cls="ab-h" accent={2} /><i aria-hidden="true">✦</i></div><ScatterText text="Digital Entertainment Design Engineer" tag="p" cls="ab-role" />
          <div className="ab-body"><p>I like biting off more than I can chew, then <mark>figuring out how to chew it</mark>. Give me a problem I don’t know how to solve yet, and I’m already having fun!</p>
            {FI ? <p>{FI.about.split(/\[\[|\]\]/).map((t, i) => (i % 2 ? <mark key={i}>{t}</mark> : t))}</p> : <p>I’m a <mark>3D/2D and technical artist</mark> drawn to the way children and animals learn through play. Stories and games can make us curious enough to try something, feel something, or see someone differently. That’s what I want to make: <mark>art that stays with people</mark>, and <mark>technology that helps or heals</mark> rather than simply impresses.</p>}
            <p>I’ll always be a student. I love getting direction, hearing a critique, and discovering what someone else sees that I missed. Sometimes the best way to push my own boundaries is to <mark>listen and learn</mark>.</p></div>
          <ul className="ab-vals">
            <li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18h6m-5 3h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3Z" /></svg><ScatterText text="Innovation" tag="b" cls="ab-vb" /><span>Exploring new ways to create.</span></li>
            <li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7.5-4.6-9-9.5C2 7 4.2 4.5 7 4.5c1.9 0 3.4 1 5 3 1.6-2 3.1-3 5-3 2.8 0 5 2.5 4 6C19.5 15.4 12 20 12 20Z" /></svg><ScatterText text="Empathy" tag="b" cls="ab-vb" /><span>Creating with people in mind.</span></li>
            <li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 3l1.600 4.400L16 9l-4.400 1.600L10 15l-1.600-4.400L4 9l4.400-1.600Zm8 9 .9 2.100L21 15l-2.100.9L18 18l-.9-2.100L15 15l2.100-.9Z" /></svg><ScatterText text="Wonder" tag="b" cls="ab-vb" /><span>Finding magic in the smallest things.</span></li></ul>
          {toolsEl("op-tools ab-tools")}
        </div>
      </section>
      <div className="op-enter" ref={enter} style={{ opacity: 0 }}><h2>Enter my portfolio</h2><p>Explore my work, projects and more</p></div>
      <div className="op-fg" ref={fg} aria-hidden="true"><img className="l" src={asset('/assets/intro/intro-fg.webp')} alt="" draggable="false" onError={(e) => { e.currentTarget.style.display = 'none'; }} /><img className="r" src={asset('/assets/intro/intro-fg.webp')} alt="" draggable="false" onError={(e) => { e.currentTarget.style.display = 'none'; }} /></div>
      <MuteBtn />
      <ContactButton className="op-contact-btn" />
      <button type="button" className="op-down" ref={down} onClick={() => ctl.current.next?.()} aria-label="Scroll down" data-sfx="tick"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 9 7 7 7-7" /></svg></button>
      <button className="op-scroll" ref={hint} onClick={() => ctl.current.next?.()} aria-label="Scroll down"><span>{hintTxt}</span><i /></button>
      
    </>)}
    {reelOpen && reelBase && <PreviewReel id={focus} onClose={() => setReelOpen(false)} />}
    {active && <div className={'op-flash' + (flash && !reenter ? ' go' : '')} aria-hidden="true" />}
  </div>);
}
