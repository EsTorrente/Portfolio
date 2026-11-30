import * as D from './portfolioData';
// ✏️ EDIT ME: the 4 project spotlights on the opening screen (desktop). Each one: tag (small label on the picture) · title · one short line · where it leads.
//   section = which portfolio window opens ('rigging' | 'animation' | 'modelling' | 'illustration' | 'awards' | 'projects' | …)
//   project = the card id whose pop-up opens straight away (null = just open the section)
//   The picture is taken from that project's own card; for Void put your image at public/assets/spotlight/void.webp (or change `image` below).
const all = [...D.rigging, ...D.projects], get = (id) => all.find((x) => x.id === id) || {};
const from = (id) => { const p = get(id); return { image: p.image, video: p.videos?.[0]?.src }; };
export const SPOTS = [
  { key: 'eridan', title: 'Eridan rig', tag: 'Rigging', text: 'A fully custom character rig, built from scratch.', section: 'rigging', project: 'blender-01', ...from('blender-01') },
  { key: 'starblitz', title: 'StarBlitz', tag: 'Videogame', text: 'An educational game that teaches kids to spot unsafe online behaviour.', section: 'projects', project: 'project-starblitz', ...from('project-starblitz') },
  { key: 'void', title: 'Void', tag: 'Experience', text: 'An experience project. More details coming soon.', section: 'projects', project: null, image: '/assets/spotlight/void.webp' },
  { key: 'platillo', title: 'Platillo', tag: 'Animation', text: 'An Arcane-inspired animated short starring my Eridan rig.', section: 'projects', project: 'project-platillo', ...from('project-platillo') },
];
