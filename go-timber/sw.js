// Copyright (c) 2026 Anndy Johnson, operating as Altamar Digital Studio. All rights reserved.
// Unlocks the app's files on this device, using the key made at login.
const ROOT = new URL('./', self.location).href, APP = ROOT + 'app/', BOX = ROOT + 'box/'
let list = null, me = null
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))

const login = () => new Promise((ok) => {
  const r = indexedDB.open('go-timber', 1)
  r.onupgradeneeded = () => r.result.createObjectStore('login')
  r.onerror = () => ok(null)
  r.onsuccess = () => { const q = r.result.transaction('login').objectStore('login').get('me'); q.onsuccess = () => { r.result.close(); ok(q.result) }; q.onerror = () => ok(null) }
})
async function unlock(key, file, name, cache) {
  const r = await fetch(BOX + file, { cache })
  if (!r.ok) throw new Error('missing')
  const b = new Uint8Array(await r.arrayBuffer())
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12), additionalData: new TextEncoder().encode(name) }, key, b.slice(12))
  return new Response(new Blob([plain]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}
async function open() {
  me = await login()
  if (!me?.key || me.until < Date.now()) return null
  const box = await (await fetch(BOX + 'box.json', { cache: 'no-cache' })).json()
  try { return JSON.parse(new TextDecoder().decode(await unlock(me.key, box.list, 'list', 'no-cache'))) } catch (e) { if (e.name === 'OperationError') return null; throw e }
}
async function serve(req) {
  const page = req.mode === 'navigate'
  const gate = () => page ? Response.redirect(ROOT, 302) : new Response('', { status: 401 })
  try {
    if (page || !list) list = await open()
    if (!list) return gate()
    const path = decodeURIComponent(new URL(req.url).pathname.slice(new URL(APP).pathname.length)) || 'index.html'
    const f = list[path]
    if (!f) return new Response('Not found', { status: 404 })
    return new Response(await unlock(me.key, f.file, path, 'default'), { headers: { 'Content-Type': f.type, 'Cache-Control': 'no-store' } })
  } catch (e) {
    list = null
    return new Response(page ? "Go Timber didn't load. Check your connection, then reload." : '', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
  }
}
self.addEventListener('fetch', (e) => { if (e.request.method === 'GET' && e.request.url.startsWith(APP)) e.respondWith(serve(e.request)) })
