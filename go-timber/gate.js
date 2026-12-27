// Copyright (c) 2026 Anndy Johnson, operating as Altamar Digital Studio. All rights reserved.
// The app's files are encrypted. The password makes the key that opens them; it is never saved or sent.
const $ = (id) => document.getElementById(id)
const say = (t, calm) => { $('say').textContent = t; $('say').className = calm ? 'calm' : '' }
const DAYS = 30
const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))

const db = () => new Promise((ok, no) => {
  const r = indexedDB.open('go-timber', 1)
  r.onupgradeneeded = () => r.result.createObjectStore('login')
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error)
})
async function store(mode, use) {
  const d = await db()
  return new Promise((ok, no) => {
    const t = d.transaction('login', mode), q = use(t.objectStore('login'))
    t.oncomplete = () => { d.close(); ok(q && q.result) }; t.onerror = () => { d.close(); no(t.error) }
  })
}

/** Turns on the part that unlocks files as the app asks for them, and waits until it is running. */
async function ready() {
  if (!('serviceWorker' in navigator) || !window.crypto?.subtle) throw new Error('browser')
  await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
  await navigator.serviceWorker.ready
}
const enter = () => location.replace('./app/' + location.hash)

$('f').addEventListener('submit', async (e) => {
  e.preventDefault()
  const email = $('email').value.trim(), pw = $('pw').value
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { say('Enter an email address, like name@example.com.'); $('email').focus(); return }
  if (!pw) { say('Enter the password.'); $('pw').focus(); return }
  $('go').disabled = true; say('Checking…', true)
  try {
    const box = await (await fetch('./box/box.json', { cache: 'no-cache' })).json()
    const raw = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey'])
    const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: b64(box.salt), iterations: box.rounds }, raw, { name: 'AES-GCM', length: 256 }, false, ['decrypt'])
    const list = new Uint8Array(await (await fetch('./box/' + box.list, { cache: 'no-cache' })).arrayBuffer())
    try { await crypto.subtle.decrypt({ name: 'AES-GCM', iv: list.slice(0, 12), additionalData: new TextEncoder().encode('list') }, key, list.slice(12)) } catch { say("That password isn't right. Check it and try again."); $('pw').select(); return }
    await store('readwrite', (s) => s.put({ key, email, until: Date.now() + DAYS * 864e5 }, 'me'))
    await ready()
    sessionStorage.removeItem('gt-back')
    enter()
  } catch (x) {
    say(x.message === 'browser' ? "This browser can't open the app. Use an up-to-date Chrome, Safari, Edge or Firefox, outside a private window." : "The app didn't load. Check your connection and try again.")
  } finally { $('go').disabled = false }
})

;(async () => {
  const q = new URLSearchParams(location.search)
  if (q.has('out')) { await store('readwrite', (s) => s.delete('me')); history.replaceState(null, '', './'); say('You are logged out.', true); return }
  const me = await store('readonly', (s) => s.get('me')).catch(() => null)
  if (me?.email) $('email').value = me.email
  if (!me?.key || me.until < Date.now()) return
  // The app sends people back here after a forced reload. Try again, but never loop.
  const tries = +(sessionStorage.getItem('gt-back') || 0)
  if (tries > 2) { sessionStorage.removeItem('gt-back'); say('Please log in again.', true); return }
  if (q.has('back')) sessionStorage.setItem('gt-back', String(tries + 1))
  await ready().then(enter, () => {})
})()
