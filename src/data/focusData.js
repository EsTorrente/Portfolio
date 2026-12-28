// ✏️ EDIT ME: the role-focused versions of the portfolio  (#/rigging/focused · #/animation/focused · #/projects/focused).
// They reuse ALL project data/media from portfolioData.js — this file only holds the little bits that are specific to each focus:
//   role  = subtitle shown on the loading screen and in the browser tab
//   tagline = line under MAR TORRENTE in the header banner
//   nav   = which sections appear in the focused navigation (first one = the focus; every focus keeps Projects, Awards, About Me and Opinions)
//   bring = the "WHAT I BRING" list: what makes you different + proof (short lines, max ~50 characters each; 5 fit)
// The 4 role-focused INTROS (the normal intro, filtered): "#/rigging/focused" · "#/animation/focused" · "#/modelling/focused" · "#/illustration/focused".
//   hero = reel that replaces the hero video (click it → full-size player; only where a reel file exists) · about = 2nd About paragraph ([[like this]] = highlighted)
//   items = the carousel, in order: [section, project id]
export const INTRO = {
  rigging: { hero: 'rigging', label: 'Technical Artist', viewAll: 'View all rigs', sub: 'A selection of my rigging work',
    about: 'I’m a [[3D/2D and technical artist]] who builds [[fully custom rigs and animation tools]] around the needs of each project and its team. I enjoy [[studying how animators work]], understanding the expressions and movements a character needs to achieve, and designing controls that make those performances as [[intuitive and effortless]] as possible. From custom control interfaces to [[specialized deformation systems]], I want my rigs to give animators the freedom to focus on what matters most: [[bringing characters to life]].',
    items: [['rigging', 'blender-01'], ['rigging', 'blender-02'], ['rigging', 'maya-01'], ['rigging', 'blender-03'], ['rigging', 'maya-04']] },
  animation: { hero: 'animation', label: '3D Animation', viewAll: 'View all animations', sub: 'A selection of my animation work',
    about: 'I’m a [[3D/2D and technical artist]] who loves bringing characters and worlds to life through [[expressive, emotionally charged animation]]. I pay attention to the little things: a fleeting [[micro-expression]], a subtle shift in [[body language]], or even a sheet of paper dancing in the background breeze. I love finding ways to communicate [[what a character is thinking and feeling]] beyond what\'s explicitly shown.',
    items: [['animation', 'animation-01'], ['animation', 'animation-02'], ['animation', 'animation-03'], ['animation', 'animation-04'], ['projects', 'project-regret']] },
  modelling: { label: '3D Art', viewAll: 'View all 3D art', sub: 'A selection of my 3D art',
    about: 'I’m a [[3D/2D and technical artist]] who sculpts and models characters [[from scratch]], with [[clean topology]] designed for rigging and deformation. I build with the entire production pipeline in mind, paying particular attention to [[optimization and real-time performance]]. From optimized VR characters to [[hand-painted textures]] for stylized rendering, I enjoy finding the balance between visual quality and technical constraints. Because I also rig and animate my own characters, I understand how to make models that don\'t just look good standing still, but [[work beautifully in motion]].',
    items: [['modelling', 'model-granny'], ['modelling', 'model-aragorn'], ['modelling', 'model-astronaut'], ['modelling', 'model-steampunk-cat'], ['modelling', 'hp-eridan'], ['modelling', 'hp-hugo'], ['modelling', 'hp-granny'], ['modelling', 'hp-astronaut'], ['modelling', 'hp-golub']] },
  illustration: { label: 'Illustration', viewAll: 'View all illustration', sub: 'A selection of my illustration work',
    about: 'I’m a [[3D/2D and technical artist]] who paints characters, environments and splash art with a particular love for [[bold colours, high contrast and expressive lighting]]. I see [[colour and light as storytelling tools]]: ways to guide the viewer\'s eye, establish a mood and evoke emotions before a single word is spoken. I enjoy experimenting with visual styles and bringing illustrations beyond the canvas through [[animation and mixed-media]] techniques. My approach extends into other disciplines, too: [[I design, model and animate what I draw]], and have also art-directed Platillo, recipient of the [[Most Original Visual Style]] award.',
    items: 'ALL' },
};
export const HERO_REEL = { rigging: '/assets/previews/RiggingPreview', animation: '/assets/previews/AnimationPreview' }; // webm files that already exist

export const FOCUS = {
  rigging: {
    role: 'CHARACTER RIGGING',
    tagline: 'Digital Entertainment Design Engineer, Technical Artist, generalist.', // subtitle under the name in the header banner
    nav: ['rigging', 'awards', 'projects', 'about', 'opinions'],
    bring: ['Procedural animation systems', 'Fully custom rigs and tools', 'Design with animators in mind', 'Expressive and intuitive controls', 'Game ready rigs'],
  },
  animation: {
    role: '3D ANIMATION',
    tagline: 'Digital Entertainment Design Engineer, 3D Animator, generalist.',
    nav: ['animation', 'awards', 'projects', 'about', 'opinions'],
    bring: ['Technical knowledge about rigs and animation tools', 'Expressive acting with squash & stretch', 'Ambitious projects: 13-min Platillo, Regret (1M+ views)', 'Storyboard to compositing, solo or in a team', 'Picks up any tool a project demands'],
  },
  modelling: {
    role: '3D CHARACTER MODELLING',
    tagline: 'Digital Entertainment Design Engineer, 3D Character Artist, generalist.',
    nav: ['modelling', 'awards', 'projects', 'about', 'opinions'],
    bring: ['Clean topology built for rigging & deformation', 'Sculpts from scratch: no base mesh needed', 'Real-time ready: optimized VR characters', 'Hand-painted textures for stylized rendering', 'I rig & animate too, so models deform right'],
  },
  illustration: {
    role: 'ILLUSTRATION & VISUAL DEVELOPMENT',
    tagline: 'Digital Entertainment Design Engineer, Illustrator, generalist.',
    nav: ['illustration', 'awards', 'projects', 'about', 'opinions'],
    bring: ['Characters, environments & splash art in one hand', 'Shape language and storytelling in every piece', 'Animated illustrations, not just still images', 'Art-directed Platillo: Most Original Visual Style', 'I design, model & animate what I draw'],
  },
  projects: {
    role: 'CREATIVE DIRECTION & PRODUCTION',
    tagline: 'Digital Entertainment Design Engineer, Creative Director, generalist.',
    nav: ['projects', 'awards', 'about', 'opinions'],
    bring: ['Idea to finished experience, start to end', 'Led teams through real deadlines', 'Technical to prototype, artistic to direct', 'Solo-made Regret at 17: 1M+ views on YouTube', 'Best DEX Project ×3 + Social & Cultural Impact'],
  },
};

// "#/rigging/focused" → { focus:'rigging', id:'rigging' } · "#/rigging/focused/awards" → { focus:'rigging', id:'awards' } · "#/awards" → { focus:null, id:'awards' } · anything else → { focus:null, id:null }
export function parseRoute(hash, sections) {
  const p = String(hash || '').replace(/^#\/?/, '').split('/').filter(Boolean);
  if (p[1] === 'focused' && INTRO[p[0]] && !p[2]) return { focus: null, id: null, intro: p[0] };
  if (p[1] === 'focused' && FOCUS[p[0]]) { const id = FOCUS[p[0]].nav.includes(p[2]) ? p[2] : p[0]; return { focus: p[0], id }; }
  return { focus: null, id: sections.some((s) => s.id === p[0]) ? p[0] : null };
}
export const routeHash = (focus, id) => (focus ? `/${focus}/focused${id && id !== focus ? '/' + id : ''}` : '/' + id);
