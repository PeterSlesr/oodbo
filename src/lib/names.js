// ── Generated names: project titles and draft labels ───────────────────────────
// Shared so section drafts ("versions") can borrow the same adjective/noun palette
// as default project names. Pure, no state, no network.

export const NAME_ADJ = [
  'amber','ancient','broad','calm','clear','crisp','deep','distant',
  'early','faint','fleet','gentle','golden','grand','high','hushed',
  'jade','keen','light','lone','long','low','lunar','mild','moonlit',
  'muted','narrow','open','pale','patient','quiet','radiant','rare',
  'rising','scattered','silver','slow','soft','spare','still','strong',
  'swift','tall','thin','tidal','vast','vivid','warm','wide','wild',
];
export const NAME_VERB = [
  'blooming','burning','carrying','chasing','climbing','crossing','curving',
  'dancing','diving','drifting','echoing','finding','flowing','flying',
  'gathering','glowing','growing','holding','humming','keeping','kindling',
  'leaning','lifting','lingering','listening','moving','opening','passing',
  'pouring','reaching','rising','roaming','running','seeking','sending',
  'settling','shining','singing','soaring','spinning','spreading','standing',
  'stirring','streaming','sweeping','touching','tracing','waking','wandering',
  'weaving',
];
export const NAME_NOUN = [
  'basin','bloom','bridge','cedar','cliff','coast','comet','crest',
  'current','dawn','delta','depth','drift','dune','ember','field',
  'flame','flight','forest','glacier','glen','harbor','hill','horizon',
  'inlet','island','journey','lake','lantern','leaf','light','maple',
  'meadow','mesa','moon','mountain','oak','ocean','orbit','path','peak',
  'pine','plain','plateau','reef','ridge','river','shore','signal','sky',
  'slope','source','spring','star','stone','stream','summit','tide',
  'timber','trail','valley','vessel','wave','wood',
];

export function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

// Project title: "[adj] [verb] [noun]" (e.g. "amber drifting harbor").
export function randomProjectName(existing) {
  const taken = new Set((existing || []).map(p => p.title));
  let name, attempts = 0;
  do {
    name = `${pick(NAME_ADJ)} ${pick(NAME_VERB)} ${pick(NAME_NOUN)}`;
    attempts++;
  } while (taken.has(name) && attempts < 50);
  return name;
}

// Draft label: "[adj] [noun] created [date]" (e.g. "amber harbor created Oct 14").
// The date is cosmetic context inside the name; the panel also shows real created/updated dates.
export function defaultDraftLabel(d = new Date()) {
  let date;
  try { date = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }); }
  catch { date = d.toISOString().slice(0, 10); }
  return `${pick(NAME_ADJ)} ${pick(NAME_NOUN)} created ${date}`;
}
