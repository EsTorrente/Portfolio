import * as D from './portfolioData';
// ✏️ EDIT ME: the 4 project spotlights on the opening screen (desktop). Each one: tag (small label on the picture) · title · one short line · where it leads.
//   section = which portfolio window opens ('rigging' | 'animation' | 'modelling' | 'illustration' | 'awards' | 'projects' | …)
//   project = the card id whose pop-up opens straight away (null = just open the section)
//   clip = a short animated preview (webm) that plays on the carousel card instead of the still picture (add one per card when you have them).
//   The picture is taken from that project's own card; Void uses its own card picture.
const all = [...D.rigging, ...D.projects], get = (id) => all.find((x) => x.id === id) || {};
const from = (id) => { const p = get(id); return { image: p.image, video: p.videos?.[0]?.src }; };
const gp = [...D.rigging, ...D.projects, ...D.modelling, ...D.handpainted, ...D.illustration];
const art = (id, section, tag, bare) => { const p = gp.find((x) => x.id === id) || {}; return { key: id, title: p.title, tag, text: p.subtitle || p.category || '', section, project: id, image: p.image, video: p.videos?.[0]?.src || p.video, bare }; };
// ★ my best work: these cards get a small star in the carousel (project ids)
export const BEST = new Set(['blender-01', 'blender-02', 'project-starblitz', 'project-platillo', 'project-void']);
export const SPOTS = [
  { key: 'eridan', title: 'Eridan rig', tag: 'Rigging', text: 'A fully custom character rig, built from scratch.', section: 'rigging', project: 'blender-01', ...from('blender-01') },
  { key: 'starblitz', title: 'StarBlitz', tag: 'Videogame', text: 'An educational game that teaches kids to spot unsafe online behaviour.', section: 'projects', project: 'project-starblitz', ...from('project-starblitz') },
  { key: 'void', title: 'Void', tag: 'Experience', text: 'A narrative VR experience about purpose, creativity and the unknown.', section: 'projects', project: 'project-void', ...from('project-void'), clip: '/assets/animation/animation-04-preview.webm' },
  { key: 'platillo', title: 'Platillo', tag: 'Animation', text: 'An Arcane-inspired animated short starring my Eridan rig.', section: 'projects', project: 'project-platillo', ...from('project-platillo'), clip: '/assets/animation/animation-02-preview.webm' },
  art('blender-02', 'rigging', 'Rigging'),
  art('hp-astronaut', 'modelling', 'Texturing'),
  art('splash-art-05', 'illustration', 'Illustration', true),
  art('environment-04', 'illustration', 'Illustration', true),
  art('semi-realistic-02', 'illustration', 'Illustration', true),
  art('splash-art-01', 'illustration', 'Illustration', true),
];

// Focused intros: the same carousel cards, but only this role's projects (see INTRO in focusData.js)
import { INTRO } from './focusData';
const pool = [...D.rigging, ...D.animation, ...D.modelling, ...D.handpainted, ...D.illustration, ...D.projects];
const TAG = { rigging: 'Rigging', animation: 'Animation', modelling: '3D Art', illustration: 'Illustration', projects: 'Animation' };
export const focusSpots = (key) => {
  const cfg = INTRO[key]; if (!cfg) return SPOTS;
  const list = cfg.items === 'ALL' ? D.illustration.map((x) => ['illustration', x.id]) : cfg.items;
  return list.map(([section, id]) => { const p = pool.find((x) => x.id === id); if (!p) return null;
    return { key: id, title: p.title, tag: p.category ? p.category.toLowerCase().replace(/(^|[ -])(\w)/g, (m, a, b) => a + b.toUpperCase()) : (id.startsWith('hp-') ? 'Texturing' : TAG[section]), text: p.subtitle || p.description || p.category || '', section, project: id, bare: section === 'illustration', notag: section === 'illustration', image: p.image, video: p.videos?.[0]?.src || p.video, clip: /^animation-0[1-4]$/.test(id) ? `/assets/animation/${id}-preview.webm` : undefined }; }).filter(Boolean);
};
