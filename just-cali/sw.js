// Copyright (c) 2026 Anndy Johnson, operating as Altamar Digital Studio. All rights reserved.
const CACHE = 'just-cali-0.3.2-a74b7582'
const FILES = ["./","assets/index-DK50M9AA.js","assets/archivo-latin-wdth-normal-BiZWqQLQ.woff2","assets/index-DWosCvwR.css","manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable-512.png","apple-touch-icon.png","favicon.svg","clips/bodyweight-squat.jpg","clips/bodyweight-squat.mp4","clips/dead-hang.jpg","clips/dead-hang.mp4","clips/glute-bridge.jpg","clips/glute-bridge.mp4","clips/hollow-body-hold.jpg","clips/hollow-body-hold.mp4","clips/incline-push-up.jpg","clips/incline-push-up.mp4","clips/inverted-row.jpg","clips/inverted-row.mp4","clips/plank.jpg","clips/plank.mp4","clips/push-up.jpg","clips/push-up.mp4","clips/scapular-pull-up.jpg","clips/scapular-pull-up.mp4","clips/wrist-and-shoulder-prep.jpg","clips/wrist-and-shoulder-prep.mp4"]
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())))
// Only this app's caches: other Altamar apps share the same address.
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((all) => Promise.all(all.filter((k) => k.startsWith('just-cali-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
))
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).catch(() => caches.open(CACHE).then((c) => c.match('./'))))
    return
  }
  e.respondWith(caches.open(CACHE).then((c) => c.match(url.href)).then((hit) => !hit ? fetch(e.request) : part(hit, e.request.headers.get('range'))))
})

/** Safari plays a video only when it gets the piece it asked for. */
async function part(hit, range) {
  const ask = /^bytes=(\d+)-(\d*)$/.exec(range || '')
  if (!ask) return hit
  const all = await hit.arrayBuffer(), from = Number(ask[1]), to = Math.min(ask[2] ? Number(ask[2]) : Infinity, all.byteLength - 1)
  if (from > to) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${all.byteLength}` } })
  return new Response(all.slice(from, to + 1), { status: 206, headers: { 'Content-Type': hit.headers.get('Content-Type') || 'video/mp4', 'Content-Range': `bytes ${from}-${to}/${all.byteLength}`, 'Content-Length': String(to - from + 1), 'Accept-Ranges': 'bytes' } })
}
