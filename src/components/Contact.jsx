import { useEffect, useRef, useState } from 'react';
import { about } from '../data/siteData';
import { play } from '../utils/sfx';
import '../styles/contact.css';

// ✏️ One place for "how to reach me": the big buttons in About, the ✉ button in every window, and the contact sheet all read about.contact (data/siteData.js).
// Optional extra professional links: add `links: [{ label: 'ArtStation', href: 'https://…' }]` to about.contact and they appear as buttons too.
const C = about.contact, tel = (C.phone || '').replace(/[^\d+]/g, '');
const I = {
  mail: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm1.6 2L12 12.4 19.4 7z" /></svg>,
  in: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 3A2.5 2.5 0 1 0 4.5 8 2.5 2.5 0 0 0 4.5 3zM2.5 9.5h4V21h-4zM9 9.5h3.8v1.6h.1c.6-1 1.9-1.9 3.8-1.9 4 0 4.8 2.6 4.8 6V21h-4v-5.2c0-1.4 0-3.1-1.9-3.1s-2.2 1.5-2.2 3V21H9z" /></svg>,
  tel: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 3h3l1.4 4.2-2 1.3a11 11 0 0 0 5.5 5.5l1.3-2 4.2 1.4v3A2.6 2.6 0 0 1 17.4 19 14.4 14.4 0 0 1 3 4.6 2.6 2.6 0 0 1 6.6 3z" /></svg>,
  link: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.700l1-1" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>,
  out: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  copy: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 8V4h12v12h-4M4 8h12v12H4z" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" /></svg>,
};
const host = (u) => u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '').replace(/\?.*$/, '');

const copyText = async (text) => { try { await navigator.clipboard.writeText(text); } catch { const t = document.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch {} t.remove(); } };
const Check = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.2 16.6 4.9 12.3l-1.9 1.9 6.2 6.2L21 8.6l-1.9-1.9z" /></svg>;

// Email / phone rows: clicking COPIES the value and the row says "Copied!" for a moment (works even with no mail app). The small side button still opens the mail / phone app.
function CopyRow({ r }) {
  const [ok, setOk] = useState(false), t = useRef();
  useEffect(() => () => clearTimeout(t.current), []);
  const go = async () => { await copyText(r.copy); play('click'); setOk(true); clearTimeout(t.current); t.current = setTimeout(() => setOk(false), 1800); };
  return (<>
    <button type="button" className={'cc-btn ' + r.cls + (ok ? ' ok' : '')} onClick={go} data-sfx="none" aria-label={`Copy ${r.label.toLowerCase()}: ${r.copy}`}>
      <i>{ok ? <Check /> : I[r.k]}</i><span><b>{ok ? 'Copied!' : r.label}</b><small>{r.sub}</small></span><em aria-hidden="true">{ok ? '✓' : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 8V4h12v12h-4M4 8h12v12H4z" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" /></svg>}</em></button>
    <a className="cc-copy" href={r.href} data-sfx="tick" aria-label={`${r.open} ${r.label.toLowerCase()} app`}>{I.out}<span>{r.open}</span></a>
    <span className="cc-sr" role="status">{ok ? `${r.label} copied to clipboard` : ''}</span></>);
}

// The big, always-visible contact options. Nothing depends on hover: every row shows the real address / number as text.
export function ContactCard({ title = true }) {
  const rows = [
    { k: 'mail', cls: 'cc-mail', label: 'Email', sub: C.email, href: `mailto:${C.email}`, copy: C.email, open: 'Write' },
    { k: 'in', cls: 'cc-in', label: 'LinkedIn', sub: host(C.linkedin), href: C.linkedin, ext: true },
    { k: 'tel', cls: 'cc-tel', label: 'Phone', sub: C.phone, href: `tel:${tel}`, copy: C.phone, open: 'Call' },
    ...(C.links || []).map((l) => ({ k: 'link', cls: 'cc-link', label: l.label, sub: host(l.href), href: l.href, ext: true })),
  ];
  return (<div className="cc">
    {title && <div className="cc-who"><b className="cc-name">{C.name}</b><small>{C.title}</small></div>}
    <ul className="cc-list">{rows.map((r) => (<li key={r.label} className={r.copy ? 'has-copy' : undefined}>
      {r.copy ? <CopyRow r={r} /> : <a className={'cc-btn ' + r.cls} href={r.href} {...(r.ext ? { target: '_blank', rel: 'noreferrer' } : {})} data-sfx="tick"><i>{I[r.k]}</i><span><b>{r.label}</b><small>{r.sub}</small></span><em aria-hidden="true">↗</em></a>}</li>))}</ul>
  </div>);
}

// ---- contact sheet (opens from the ✉ buttons) ----
let isOpen = false; const subs = new Set(); const set = (v) => { isOpen = v; subs.forEach((f) => f(v)); };
export const openContact = () => set(true);
const useOpen = () => { const [v, s] = useState(isOpen); useEffect(() => { subs.add(s); return () => subs.delete(s); }, []); return v; };

export function ContactButton({ className = '', label = 'Contact me' }) {
  const open = useOpen();
  return <button type="button" className={'contact-btn ' + className} data-sfx="tick" aria-haspopup="dialog" aria-expanded={open} aria-label={label} onClick={() => set(true)}><span aria-hidden="true"><svg viewBox="0 0 24 24" width="1em" height="1em"><rect x="3" y="5.5" width="18" height="13" rx="2.2" fill="none" stroke="currentColor" strokeWidth="2.2" /><path d="M4 8l8 6 8-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg></span><b>CONTACT</b></button>;
}

export function ContactSheet() {
  const open = useOpen(), box = useRef(), back = useRef();
  useEffect(() => { if (!open) return; back.current = document.activeElement; const k = (e) => { if (e.key === 'Escape') { e.stopPropagation(); set(false); } };
    addEventListener('keydown', k, true); const t = setTimeout(() => box.current?.querySelector('a')?.focus({ preventScroll: true }), 60);
    return () => { removeEventListener('keydown', k, true); clearTimeout(t); back.current?.focus?.({ preventScroll: true }); }; }, [open]);
  if (!open) return null;
  return (<div className="cs" role="dialog" aria-modal="true" aria-label="Contact" onPointerDown={(e) => { if (e.target === e.currentTarget) set(false); }}>
    <div className="cs-card" ref={box}>
      <span className="cs-grab" aria-hidden="true" />
      <button type="button" className="cs-x" onClick={() => set(false)} aria-label="Close contact" data-sfx="none">✕</button>
      <div className="cs-head"><h2>Let's talk</h2><p>{about.banner.split('\n')[0]}</p></div>
      <ContactCard />
    </div></div>);
}
