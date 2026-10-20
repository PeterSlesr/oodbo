// ── Section drafts ("versions"): pure helpers for the multi-draft model ─────────
// A section (chapter) holds several DRAFTS. One is LIVE — its text is what export,
// share, and the project word count use. The live draft's content/notes live on the
// chapter itself (chapter.content / chapter.annotations / chapter.liveLabel); the other
// drafts live in chapter.versions[]. You can open and edit ANY draft; only the live one
// is used elsewhere. "Make live" rotates a draft into the live slot (the old live drops
// back into versions[], so nothing is lost). Nothing here talks to a server — every draft
// rides inside the project's own .oodbo file and syncs as one bundle.
//
// These functions are pure: they return a `changes` object (or a draft object); the caller
// applies it. Sync/hashing of drafts lives in sync/canonical.js.

import { genId } from './sync/fork.js';
import { defaultDraftLabel } from './names.js';

export const LIVE_ID = '__live__';

// The live draft presented as a uniform draft object, so panel + editor treat it like any other.
export function liveDraft(chapter) {
  return {
    id:          LIVE_ID,
    label:       chapter.liveLabel || '',
    createdAt:   chapter.createdAt,
    updatedAt:   chapter.updatedAt,
    content:     chapter.content || '',
    annotations: chapter.annotations || [],
  };
}

// All drafts, live first.
export function allDrafts(chapter) {
  return [liveDraft(chapter), ...(chapter.versions || [])];
}

// Resolve a draft by id (LIVE_ID / null → the live draft).
export function findDraft(chapter, draftId) {
  if (draftId == null || draftId === LIVE_ID) return liveDraft(chapter);
  return (chapter.versions || []).find(v => v.id === draftId) || null;
}

// A brand-new draft branched from some source text + notes (a copy, so you edit forward).
export function makeDraft(sourceContent = '', sourceAnnotations = []) {
  const now = new Date().toISOString();
  return {
    id:          genId(),
    label:       defaultDraftLabel(now ? new Date(now) : undefined),
    createdAt:   now,
    updatedAt:   now,
    content:     sourceContent || '',
    annotations: (sourceAnnotations || []).map(a => ({ ...a })),
  };
}

// Make a version the live draft (rotate). The previously-live draft is preserved as a version
// so nothing is lost. Returns a `changes` object for updateChapter, or null if the id is unknown.
export function makeLiveChanges(chapter, versionId) {
  const versions = chapter.versions || [];
  const chosen   = versions.find(v => v.id === versionId);
  if (!chosen) return null;
  const now = new Date().toISOString();
  const demotedLive = {
    id:          genId(),
    label:       chapter.liveLabel || defaultDraftLabel(chapter.createdAt ? new Date(chapter.createdAt) : undefined),
    createdAt:   chapter.createdAt || now,
    updatedAt:   chapter.updatedAt || now,
    content:     chapter.content || '',
    annotations: (chapter.annotations || []).map(a => ({ ...a })),
  };
  return {
    content:     chosen.content || '',
    annotations: (chosen.annotations || []).map(a => ({ ...a })),
    liveLabel:   chosen.label || defaultDraftLabel(),
    createdAt:   chosen.createdAt || now,   // updateChapter preserves createdAt; it only re-stamps updatedAt
    versions:    versions.filter(v => v.id !== versionId).concat(demotedLive),
  };
}

export function renameDraftChanges(chapter, draftId, label) {
  if (draftId == null || draftId === LIVE_ID) return { liveLabel: label };
  return { versions: (chapter.versions || []).map(v => (v.id === draftId ? { ...v, label } : v)) };
}

export function deleteDraftChanges(chapter, versionId) {
  return { versions: (chapter.versions || []).filter(v => v.id !== versionId) };
}
