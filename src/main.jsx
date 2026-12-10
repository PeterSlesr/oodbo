import React from 'react';
import { createRoot } from 'react-dom/client';
import './crt.css';
import App from './App.jsx';
import PWAUpdateBanner from './components/PWAUpdateBanner.jsx';
import { IS_TAURI, SHARE_ORIGIN } from './lib/platform.js';

// Desktop (Tauri) serves its assets locally from the embedded bundle — already instant + offline — so a
// service worker adds nothing and actively HURTS: it shadows a freshly built binary with stale precached
// JS (that's how a rebuilt desktop app kept running old code). So on desktop we NEVER register one (the
// PWAUpdateBanner hook is the only registration path — omitting it means no registration), AND we tear
// down any SW + caches a prior build left behind so existing installs self-heal. The PWA stays on for web.
if (IS_TAURI && typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then(regs => regs.forEach(r => r.unregister())).catch(() => {});
  if (typeof caches !== 'undefined') caches.keys().then(keys => keys.forEach(k => caches.delete(k))).catch(() => {});
}

// Desktop: the webview's own origin is https://tauri.localhost, where our relative links (/privacy,
// /terms) and the public site don't exist — so every outbound link must open in the OS browser, not
// the webview. Two gotchas handled once, globally, so no individual <a> special-cases desktop:
//   1) WebView2 opens target="_blank" links as a NATIVE new window (to tauri.localhost/... for a
//      relative href), and that native path ignores the click's preventDefault — which opened BOTH a
//      dead tauri.localhost page and the real one. So strip target="_blank" on pointer-down, before
//      the click, so no native new-window is ever requested.
//   2) Then intercept the click, cancel the in-webview navigation, and open the resolved URL via the
//      OS shell. All in-app navigation uses buttons/state (never <a href>), so every anchor here is an
//      outbound link; relative paths resolve against the live site (SHARE_ORIGIN).
if (IS_TAURI && typeof document !== 'undefined') {
  const dropBlank = (e) => {
    const a = e.target?.closest?.('a[target="_blank"]');
    if (a) a.removeAttribute('target');
  };
  document.addEventListener('pointerdown', dropBlank, true);
  document.addEventListener('mousedown', dropBlank, true);   // keyboard/other activation fallback
  document.addEventListener('click', (e) => {
    const a = e.target?.closest?.('a[href]');
    if (!a) return;
    const href = a.getAttribute('href') || '';
    if (!href || href.startsWith('#') || /^(ipc:|blob:|data:|javascript:)/i.test(href)) return;
    e.preventDefault();
    const abs = /^(https?:|mailto:)/i.test(href)
      ? href
      : `${SHARE_ORIGIN}${href.startsWith('/') ? href : '/' + href}`;
    import('@tauri-apps/plugin-shell').then(({ open }) => open(abs)).catch(() => {});
  }, true);
}

createRoot(document.getElementById('root')).render(
  <>
    <App />
    {!IS_TAURI && <PWAUpdateBanner />}
  </>
);
