import React, { useMemo, useState, useRef, useEffect } from 'react';
import { diffChapterContent } from '../lib/docDiff.js';   // word-level redline (shared with Review/Conflict)
import { btn } from '../lib/ui.js';
import BodyScrollLock from '../lib/BodyScrollLock.jsx';

// Redline comparison of one section draft against the live draft, with Prev/Next navigation that
// jumps between the differing regions ("hunks") so you never have to scroll and hunt. Hunk detection
// mirrors docDiff.buildHunks: a hunk is a run of changed words, bridging only VERY short unchanged
// gaps so a single reword stays one stop while edits a few words apart become separate stops. A
// smaller gap than the conflict-review default (10) — within one section, edits cluster tightly and
// you want to land on each, not collapse the whole paragraph into a single stop.
const MERGE_GAP_WORDS = 3;
const wordCount = t => (t.match(/\S+/g) || []).length;

function findHunks(parts) {
  const hunks = [];
  let i = 0;
  while (i < parts.length) {
    if (!parts[i].added && !parts[i].removed) { i++; continue; }
    const start = i;
    let lastChange = i, cursor = i;
    while (cursor < parts.length) {
      if (parts[cursor].added || parts[cursor].removed) { lastChange = cursor; cursor++; continue; }
      const nextIsChange = parts[cursor + 1] && (parts[cursor + 1].added || parts[cursor + 1].removed);
      if (nextIsChange && wordCount(parts[cursor].value) < MERGE_GAP_WORDS) { cursor++; continue; }
      break;
    }
    hunks.push({ start, end: lastChange });
    i = lastChange + 1;
  }
  return hunks;
}

const ADDED   = { background: 'rgba(90,200,90,0.28)', textDecoration: 'underline' };
const REMOVED = { background: 'rgba(220,70,70,0.28)', textDecoration: 'line-through', opacity: 0.85 };

export default function CompareDraftModal({ th, isMobile, dg, versionLabel, liveContent, versionContent, canMakeLive, onMakeLive, onClose }) {
  // old = the version, new = the live draft → "added" is written since the version, "removed" was
  // in the version but is gone from live. Always vs live, whatever draft is open in the editor.
  const parts = useMemo(() => diffChapterContent(liveContent || '', versionContent || ''), [liveContent, versionContent]);
  const hunks = useMemo(() => findHunks(parts), [parts]);
  const [idx, setIdx] = useState(0);
  const refs = useRef({});
  const scrollRef = useRef(null);

  const goTo = (n) => {
    if (!hunks.length) return;
    const clamped = Math.max(0, Math.min(n, hunks.length - 1));
    setIdx(clamped);
    refs.current[clamped]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  // Land on the first difference when the modal opens (after refs populate).
  useEffect(() => { const t = setTimeout(() => goTo(0), 50); return () => clearTimeout(t); }, []);  // eslint-disable-line react-hooks/exhaustive-deps

  // Arrow keys course through the diffs; Esc closes.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') { onClose(); return; }
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); goTo(idx + 1); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); goTo(idx - 1); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [idx, hunks.length]);  // eslint-disable-line react-hooks/exhaustive-deps

  // Build the rendered redline, wrapping each hunk's parts in a ref'd span so Prev/Next can scroll
  // to it and the active one can be highlighted.
  const els = [];
  let i = 0, h = 0;
  while (i < parts.length) {
    const hunk = hunks[h];
    if (hunk && i === hunk.start) {
      const active = h === idx;
      const children = [];
      for (let j = hunk.start; j <= hunk.end; j++) {
        const p = parts[j];
        children.push(<span key={j} style={p.added ? ADDED : p.removed ? REMOVED : undefined}>{p.value}</span>);
      }
      const hi = h;
      els.push(
        <span key={'h' + hi} ref={el => { refs.current[hi] = el; }}
          style={{ scrollMarginTop: 40, borderRadius: 2, ...(active ? { outline: `2px solid var(--ph)`, outlineOffset: 2 } : {}) }}>
          {children}
        </span>
      );
      i = hunk.end + 1; h++;
    } else {
      els.push(<span key={i}>{parts[i].value}</span>);
      i++;
    }
  }

  const navBtn = (disabled) => ({
    fontFamily: 'var(--fm)', fontSize: 12, background: 'transparent',
    border: `1px solid ${th.chromeBorder}`, color: th.chromeMuted, padding: '4px 10px',
    cursor: disabled ? 'default' : 'pointer', ...(disabled ? { opacity: 0.4 } : {}),
  });
  const atStart = !hunks.length || idx <= 0;
  const atEnd   = !hunks.length || idx >= hunks.length - 1;

  return (
    <div style={dg.overlay} onClick={onClose}>
      <BodyScrollLock />
      <div style={{ ...dg.box, maxWidth: 680, width: 'calc(100vw - 32px)', boxSizing: 'border-box' }} onClick={e => e.stopPropagation()}>
        <p style={dg.title}>Compare: “{versionLabel || 'version'}” → Live</p>
        <div style={dg.rule} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', margin: '0 0 10px' }}>
          <span style={{ fontFamily: 'var(--fm)', fontSize: 12, color: th.chromeMuted }}>
            {hunks.length ? `Change ${idx + 1} of ${hunks.length}` : 'No differences'}
          </span>
          <span style={{ flex: 1 }} />
          <button style={navBtn(atStart)} onClick={() => goTo(idx - 1)} disabled={atStart}>← Prev</button>
          <button style={navBtn(atEnd)}   onClick={() => goTo(idx + 1)} disabled={atEnd}>Next →</button>
        </div>
        <p style={{ ...dg.body, display: 'flex', gap: 14, flexWrap: 'wrap', margin: '0 0 10px' }}>
          <span><span style={{ background: 'rgba(90,200,90,0.28)', padding: '0 4px' }}>added</span> in Live</span>
          <span><span style={{ background: 'rgba(220,70,70,0.28)', textDecoration: 'line-through', padding: '0 4px' }}>removed</span> since this version</span>
        </p>
        <div ref={scrollRef} style={{ fontFamily: 'var(--fm)', fontSize: 13, lineHeight: 1.8, whiteSpace: 'pre-wrap', maxHeight: '50vh', overflow: 'auto', border: `1px solid ${th.chromeBorder}`, padding: 12, color: th.chromeText }}>
          {els}
        </div>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 14 }}>
          <button style={btn(th, 'ghost', { mobile: isMobile })} onClick={onClose}>Keep Live</button>
          {canMakeLive && <button style={btn(th, 'primary', { mobile: isMobile })} onClick={onMakeLive}>Make this draft live</button>}
        </div>
      </div>
    </div>
  );
}
