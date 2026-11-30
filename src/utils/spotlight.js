// Which spotlight card (opening screen) the visitor clicked: the opening reads/writes this, the portfolio window opens that section,
// and the section's card grid opens that project's pop-up. Plain module state, so nothing re-renders by accident.
export const spot = { section: null, project: null };
export const setSpot = (s) => { spot.section = s?.section ?? null; spot.project = s?.project ?? null; };
export const takeProject = (items) => { const i = spot.project ? items.findIndex((x) => x.id === spot.project) : -1; spot.project = null; return i; };
