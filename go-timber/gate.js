// Copyright (c) 2026 Anndy Johnson, operating as Altamar Digital Studio. All rights reserved.
// The app's files are encrypted. The password makes the key that opens them. The password is never saved or sent.
// The app opens on this same page: no redirects and no background helper.
const $ = (id) => document.getElementById(id)
const say = (t, calm) => { $('say').textContent = t; $('say').className = calm ? 'calm' : '' }
const NAME = 'go-timber-login', DAYS = 30
const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
const text = new TextEncoder()

// Remembering the login is optional: if the browser refuses, the app still opens.
const remembered = () => { try { return JSON.parse(localStorage.getItem(NAME)) } catch { return null } }
const remember = (v) => { try { v ? localStorage.setItem(NAME, JSON.stringify(v)) : localStorage.removeItem(NAME) } catch {} }

async function get(file, fresh) {
  const r = await fetch('./box/' + file, fresh ? { cache: 'no-cache' } : {})
  if (!r.ok) throw new Error('network')
  return r
}
/** Gives the unlocked file, or null when the key is wrong. */
async function unlock(key, file, name) {
  const b = new Uint8Array(await (await get(file)).arrayBuffer())
  let plain
  try { plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12), additionalData: text.encode(name) }, key, b.slice(12)) } catch { return null }
  return new Response(new Blob([plain]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}
async function keyFrom(password, box) {
  const raw = await crypto.subtle.importKey('raw', text.encode(password), 'PBKDF2', false, ['deriveBits'])
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes(box.salt), iterations: box.rounds }, raw, 256))
}

/** Unlocks every file, then swaps the login page for the app. False when the key is wrong. */
async function openApp(raw, box) {
  const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt'])
  const first = await unlock(key, box.list, 'list')
  if (!first) return false
  const list = JSON.parse(new TextDecoder().decode(first)), names = Object.keys(list).filter((n) => n !== 'index.html')
  let done = 0
  const files = Object.fromEntries(await Promise.all(names.map(async (n) => {
    const data = await unlock(key, list[n].file, n)
    if (!data) throw new Error('network')
    say(`Opening the map, ${Math.round(++done / names.length * 100)}%`, true)
    return [n, { data, url: URL.createObjectURL(new Blob([data], { type: list[n].type })) }]
  })))
  const sheets = names.filter((n) => n.endsWith('.css')).map((n) => new TextDecoder().decode(files[n].data)
    .replace(/url\((['"]?)(?!data:|https?:|#)([^'")]+)\1\)/g, (all, _, u) => { const f = files['assets/' + u.split('/').pop()]; return f ? `url(${f.url})` : all }))
  for (const n of names) files[n].data = null
  const start = names.find((n) => /^assets\/index-.*\.js$/.test(n))
  window.gtFile = (n) => files[n]?.url ?? ''
  window.gtLogout = () => { remember({ email: remembered()?.email }); location.reload() }

  const app = document.createElement('div'); app.id = 'app'
  const look = document.createElement('style'); look.textContent = sheets.join('\n')
  document.querySelectorAll('.gate, #gate-style').forEach((e) => e.remove())
  document.head.append(look); document.body.append(app)
  document.title = 'Go Timber'
  await import(files[start].url)
  return true
}

const busy = (on) => { $('go').disabled = on }
const trouble = (e) => {
  if (!$('say')) { document.body.textContent = 'Go Timber didn’t start. Reload the page. If it happens again, tell Anndy: ' + e.message; return }
  busy(false)
  say(!window.crypto?.subtle || !window.DecompressionStream ? 'This browser is too old to open the app. Update it, then try again.' : e.message === 'network' ? "The app didn't load. Check your connection and try again." : `The app didn't open (${e.message}). Reload the page and try again.`)
}

$('f').addEventListener('submit', async (e) => {
  e.preventDefault()
  const email = $('email').value.trim(), password = $('pw').value
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { say('Enter an email address, like name@example.com.'); $('email').focus(); return }
  if (!password) { say('Enter the password.'); $('pw').focus(); return }
  busy(true); say('Checking…', true)
  try {
    const box = await (await get('box.json', true)).json(), raw = await keyFrom(password, box)
    remember({ email, key: btoa(String.fromCharCode(...raw)), until: Date.now() + DAYS * 864e5 })
    if (await openApp(raw, box)) return
    remember({ email }); busy(false)
    say("That password isn't right. Check it and try again."); $('pw').select()
  } catch (x) { trouble(x) }
})

;(async () => {
  // Clear away the background helper and saved login from version 0.1.1.
  try { for (const r of await navigator.serviceWorker?.getRegistrations() ?? []) if (new URL(r.scope).pathname === new URL('./', location.href).pathname) await r.unregister(); indexedDB.deleteDatabase('go-timber') } catch {}
  if (location.search) history.replaceState(null, '', './' + location.hash)
  const me = remembered()
  if (me?.email) $('email').value = me.email
  if (!me?.key || !(me.until > Date.now())) return
  busy(true); say('Opening the map…', true)
  try {
    if (await openApp(bytes(me.key), await (await get('box.json', true)).json())) return
    remember({ email: me.email }); busy(false); say('The password has changed. Enter the new one.', true)
  } catch (x) { trouble(x) }
})()
