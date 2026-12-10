// Single source of truth for "are we running inside the Tauri desktop shell?"
// Tauri injects window.__TAURI_INTERNALS__ into its WebView2; a plain browser tab never has it.
// Desktop seams (native save, AppData durability, PKCE OAuth, direct-to-Drive cloud) gate on this;
// the web build tree-shakes the desktop-only branches away.
export const IS_TAURI =
  typeof window !== 'undefined' && !!window.__TAURI_INTERNALS__;

// Origin for public share links (the /s/<id> viewer). That viewer only exists on the deployed web
// app, so the desktop shell — whose own origin is https://tauri.localhost — must point share links
// at the real site, never at itself. On the web the live origin IS the site, so use it as-is.
export const SHARE_ORIGIN =
  IS_TAURI ? 'https://write.mercoogs.com'
           : (typeof window !== 'undefined' ? window.location.origin : 'https://write.mercoogs.com');
