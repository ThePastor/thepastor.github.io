// Copyright (c) 2026 Anndy Johnson, operating as Altamar Digital Studio. All rights reserved.
const CACHE = 'just-cali-0.14.0-e7e8ed53'
const FILES = ["./","assets/index-C0QdUgGB.js","assets/archivo-latin-wdth-normal-BiZWqQLQ.woff2","assets/index-BKZABCY-.css","manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable-512.png","apple-touch-icon.png","favicon.svg","favicon-32.png","brand/pull.d.webp","brand/pull.l.webp","figures/advanced-tuck-front-lever.d.webp","figures/advanced-tuck-front-lever.l.webp","figures/advanced-tuck-planche.d.webp","figures/advanced-tuck-planche.l.webp","figures/arch-hold.d.webp","figures/arch-hold.l.webp","figures/archer-pull-up.d.webp","figures/archer-pull-up.l.webp","figures/archer-push-up.d.webp","figures/archer-push-up.l.webp","figures/assisted-pistol-squat.d.webp","figures/assisted-pistol-squat.l.webp","figures/band-assisted-cross.d.webp","figures/band-assisted-cross.l.webp","figures/bodyweight-squat.d.webp","figures/bodyweight-squat.l.webp","figures/bulgarian-split-squat.d.webp","figures/bulgarian-split-squat.l.webp","figures/chest-to-bar-pull-up.d.webp","figures/chest-to-bar-pull-up.l.webp","figures/chin-up.d.webp","figures/chin-up.l.webp","figures/cossack-squat.d.webp","figures/cossack-squat.l.webp","figures/dead-hang.d.webp","figures/dead-hang.l.webp","figures/decline-push-up.d.webp","figures/decline-push-up.l.webp","figures/diamond-push-up.d.webp","figures/diamond-push-up.l.webp","figures/dragon-flag.d.webp","figures/dragon-flag.l.webp","figures/elevated-pike-push-up.d.webp","figures/elevated-pike-push-up.l.webp","figures/freestanding-handstand-push-up.d.webp","figures/freestanding-handstand-push-up.l.webp","figures/freestanding-handstand.d.webp","figures/freestanding-handstand.l.webp","figures/frog-stand.d.webp","figures/frog-stand.l.webp","figures/full-front-lever.d.webp","figures/full-front-lever.l.webp","figures/full-human-flag.d.webp","figures/full-human-flag.l.webp","figures/full-planche.d.webp","figures/full-planche.l.webp","figures/glute-bridge.d.webp","figures/glute-bridge.l.webp","figures/hanging-knee-raise.d.webp","figures/hanging-knee-raise.l.webp","figures/hanging-leg-raise.d.webp","figures/hanging-leg-raise.l.webp","figures/hollow-body-hold.d.webp","figures/hollow-body-hold.l.webp","figures/incline-push-up.d.webp","figures/incline-push-up.l.webp","figures/inverted-row.d.webp","figures/inverted-row.l.webp","figures/iron-cross.d.webp","figures/iron-cross.l.webp","figures/l-sit-pull-up.d.webp","figures/l-sit-pull-up.l.webp","figures/l-sit-to-handstand-press.d.webp","figures/l-sit-to-handstand-press.l.webp","figures/l-sit.d.webp","figures/l-sit.l.webp","figures/muscle-up.d.webp","figures/muscle-up.l.webp","figures/negative-pull-up.d.webp","figures/negative-pull-up.l.webp","figures/nordic-curl.d.webp","figures/nordic-curl.l.webp","figures/one-arm-chin-up.d.webp","figures/one-arm-chin-up.l.webp","figures/one-arm-push-up.d.webp","figures/one-arm-push-up.l.webp","figures/parallel-bar-dip.d.webp","figures/parallel-bar-dip.l.webp","figures/pike-push-up.d.webp","figures/pike-push-up.l.webp","figures/pistol-squat.d.webp","figures/pistol-squat.l.webp","figures/planche-lean.d.webp","figures/planche-lean.l.webp","figures/plank.d.webp","figures/plank.l.webp","figures/pseudo-planche-push-up.d.webp","figures/pseudo-planche-push-up.l.webp","figures/pull-up.d.webp","figures/pull-up.l.webp","figures/push-low.d.webp","figures/push-low.l.webp","figures/push-up.d.webp","figures/push-up.l.webp","figures/reverse-lunge.d.webp","figures/reverse-lunge.l.webp","figures/ring-dip.d.webp","figures/ring-dip.l.webp","figures/ring-muscle-up.d.webp","figures/ring-muscle-up.l.webp","figures/ring-support-hold.d.webp","figures/ring-support-hold.l.webp","figures/scapular-pull-up.d.webp","figures/scapular-pull-up.l.webp","figures/shrimp-squat.d.webp","figures/shrimp-squat.l.webp","figures/side-plank.d.webp","figures/side-plank.l.webp","figures/straddle-front-lever.d.webp","figures/straddle-front-lever.l.webp","figures/straddle-human-flag.d.webp","figures/straddle-human-flag.l.webp","figures/straddle-planche.d.webp","figures/straddle-planche.l.webp","figures/straight-bar-dip.d.webp","figures/straight-bar-dip.l.webp","figures/support-hold-on-bars.d.webp","figures/support-hold-on-bars.l.webp","figures/toes-to-bar.d.webp","figures/toes-to-bar.l.webp","figures/tuck-back-lever.d.webp","figures/tuck-back-lever.l.webp","figures/tuck-front-lever.d.webp","figures/tuck-front-lever.l.webp","figures/tuck-human-flag.d.webp","figures/tuck-human-flag.l.webp","figures/tuck-l-sit.d.webp","figures/tuck-l-sit.l.webp","figures/tuck-planche.d.webp","figures/tuck-planche.l.webp","figures/turned-out-ring-support.d.webp","figures/turned-out-ring-support.l.webp","figures/v-sit.d.webp","figures/v-sit.l.webp","figures/wall-handstand-push-up.d.webp","figures/wall-handstand-push-up.l.webp","figures/wall-handstand.d.webp","figures/wall-handstand.l.webp","figures/wrist-and-shoulder-prep.d.webp","figures/wrist-and-shoulder-prep.l.webp"]
// Films are kept on the phone after they are watched once, not all downloaded at the start.
const FILMS = 'just-cali-films-528325bd'
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())))
// Only this app's caches: other Altamar apps share the same address.
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((all) => Promise.all(all.filter((k) => k.startsWith('just-cali-') && k !== CACHE && k !== FILMS).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
))
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).catch(() => caches.open(CACHE).then((c) => c.match('./'))))
    return
  }
  if (url.pathname.includes('/clips/')) return e.respondWith(film(e, url.href))
  e.respondWith(caches.open(CACHE).then((c) => c.match(url.href)).then((hit) => !hit ? fetch(e.request) : part(hit, e.request.headers.get('range'))))
})

async function film(e, url) {
  const box = await caches.open(FILMS), range = e.request.headers.get('range')
  let hit = await box.match(url)
  if (!hit) {
    const got = await fetch(url)
    if (!got.ok) return got
    hit = got.clone()
    e.waitUntil(box.put(url, got).catch(() => {}))
  }
  return part(hit, range)
}

/** Safari plays a video only when it gets the piece it asked for. */
async function part(hit, range) {
  const ask = /^bytes=(\d+)-(\d*)$/.exec(range || '')
  if (!ask) return hit
  const all = await hit.arrayBuffer(), from = Number(ask[1]), to = Math.min(ask[2] ? Number(ask[2]) : Infinity, all.byteLength - 1)
  if (from > to) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${all.byteLength}` } })
  return new Response(all.slice(from, to + 1), { status: 206, headers: { 'Content-Type': hit.headers.get('Content-Type') || 'video/mp4', 'Content-Range': `bytes ${from}-${to}/${all.byteLength}`, 'Content-Length': String(to - from + 1), 'Accept-Ranges': 'bytes' } })
}
