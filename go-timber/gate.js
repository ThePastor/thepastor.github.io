// Copyright (c) 2026 Anndy Johnson, operating as Altamar Digital Studio. All rights reserved.
// The app's files are encrypted. The team password opens them once; after that each person's own password does.
// Passwords are never saved. The map key kept on the server is locked with your own password, so the server can't read it.
// The app opens on this same page: no redirects and no background helper.
const $ = (id) => document.getElementById(id)
const say = (t, calm) => { $('say').textContent = t; $('say').className = calm ? 'calm' : '' }
const NAME = 'go-timber-login', DAYS = 30, SERVER = window.GT_SERVER
const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
const b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b)))
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('')
const text = new TextEncoder()
const fail = (code, message) => Object.assign(new Error(message || code), { code })

// Remembering the login is optional: if the browser refuses, the app still opens.
let mine = null
const remembered = () => { if (mine) return mine; try { return JSON.parse(localStorage.getItem(NAME)) } catch { return null } }
const remember = (v) => { mine = v; try { v ? localStorage.setItem(NAME, JSON.stringify(v)) : localStorage.removeItem(NAME) } catch {} }

// ---- The locked map files ----
async function get(file, fresh) {
  let r
  try { r = await fetch('./box/' + file, fresh ? { cache: 'no-cache' } : {}) } catch { throw fail('network') }
  if (!r.ok) throw fail('network')
  return r
}
/** Gives the unlocked file, or null when the key is wrong. */
async function unlock(key, file, name) {
  const b = new Uint8Array(await (await get(file)).arrayBuffer())
  let plain
  try { plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12), additionalData: text.encode(name) }, key, b.slice(12)) } catch { return null }
  return new Response(new Blob([plain]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}
async function stretch(password, salt, rounds) {
  const raw = await crypto.subtle.importKey('raw', text.encode(password), 'PBKDF2', false, ['deriveBits'])
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: rounds }, raw, 256))
}
const aes = (raw, use) => crypto.subtle.importKey('raw', raw, 'AES-GCM', false, [use])
const box = async () => (await get('box.json', true)).json()
/** The list of files, or null when this key doesn't open them. */
async function listFor(raw, b) {
  const first = await unlock(await aes(raw, 'decrypt'), b.list, 'list')
  return first && JSON.parse(new TextDecoder().decode(first))
}
/** Locks the map key with someone's own password, and opens it again. */
async function wrap(raw, password) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), rounds = 1000000
  return { salt: b64(salt), iv: b64(iv), rounds, data: b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aes(await stretch(password, salt, rounds), 'encrypt'), raw)) }
}
async function unwrap(w, password) {
  try { return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(w.iv) }, await aes(await stretch(password, bytes(w.salt), w.rounds), 'decrypt'), bytes(w.data))) } catch { return null }
}
/** Proves someone has the team password without sending it. */
async function proof(raw) {
  const k = await crypto.subtle.importKey('raw', raw, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return hex(await crypto.subtle.sign('HMAC', k, text.encode('go-timber-join')))
}

// ---- The account server ----
let session = null, refreshing = null
async function send(path, method = 'GET', body, token, extra) {
  let r
  try {
    r = await fetch(SERVER.url + path, { method, headers: { apikey: SERVER.key, ...(token ? { Authorization: 'Bearer ' + token } : {}), ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...extra }, body: body === undefined ? undefined : JSON.stringify(body) })
  } catch { throw fail('network') }
  const t = await r.text(); let d = null
  try { d = t ? JSON.parse(t) : null } catch {}
  if (r.ok) return d
  throw Object.assign(fail(d?.error_code || d?.code || String(r.status), d?.msg || d?.message || d?.error_description || 'Error ' + r.status), { status: r.status })
}
const keep = (d) => {
  session = { access: d.access_token, refresh: d.refresh_token, ends: Date.now() + (d.expires_in - 60) * 1000 }
  const me = remembered(); if (me?.key) remember({ ...me, session })
  return session
}
async function token() {
  if (!session) throw fail('signed-out')
  if (session.ends > Date.now()) return session.access
  refreshing ??= send('/auth/v1/token?grant_type=refresh_token', 'POST', { refresh_token: session.refresh }).then(keep)
    .catch((e) => { if (e.code !== 'network' && e.status < 500) { session = null; throw fail('signed-out') } throw e })
    .finally(() => { refreshing = null })
  return (await refreshing).access
}
/** Used by the app for the shared shortlist, listings and settings. */
async function api(path, method, body, extra) { return send('/rest/v1/' + path, method, body, await token(), extra) }
const rpc = (name, args = {}) => api('rpc/' + name, 'POST', args)

const signIn = (email, password) => send('/auth/v1/token?grant_type=password', 'POST', { email, password }).then(keep)
async function signUp(email, password, name) {
  const d = await send('/auth/v1/signup', 'POST', { email, password, data: { name, last_app: 'Go Timber' } })
  if (d?.access_token) return keep(d)
  return signIn(email, password)
}
function logout() {
  const s = session; session = null
  const done = () => { remember({ email: remembered()?.email }); location.reload() }
  s ? send('/auth/v1/logout?scope=local', 'POST', undefined, s.access).catch(() => {}).then(done) : done()
}

// ---- Opening the app ----
/** Unlocks every file, then swaps the login page for the app. */
async function openApp(raw, list, me) {
  const key = await aes(raw, 'decrypt'), late = (n) => /^data\/(parcels-(far|small)|haul)/.test(n)
  const names = Object.keys(list).filter((n) => n !== 'index.html' && !late(n))
  let done = 0
  const load = async (n) => {
    const data = await unlock(key, list[n].file, n)
    if (!data) throw fail('network')
    return { data, url: URL.createObjectURL(new Blob([data], { type: list[n].type })) }
  }
  const files = Object.fromEntries(await Promise.all(names.map(async (n) => {
    const f = await load(n)
    say(`Opening the map, ${Math.round(++done / names.length * 100)}%`, true)
    return [n, f]
  })))
  const sheets = names.filter((n) => n.endsWith('.css')).map((n) => new TextDecoder().decode(files[n].data)
    .replace(/url\((['"]?)(?!data:|https?:|#)([^'")]+)\1\)/g, (all, _, u) => { const f = files['assets/' + u.split('/').pop()]; return f ? `url(${f.url})` : all }))
  for (const n of names) files[n].data = null
  const start = names.find((n) => /^assets\/index-.*\.js$/.test(n))
  window.gtFile = (n) => files[n]?.url ?? ''
  window.gtGet = async (n) => { if (!files[n]) { const f = await load(n); files[n] = { url: f.url } } return files[n].url }
  window.gtLogout = logout
  window.gtTeam = { api, rpc, me }

  const app = document.createElement('div'); app.id = 'app'
  const look = document.createElement('style'); look.textContent = sheets.join('\n')
  document.querySelectorAll('.gate, #gate-style').forEach((e) => e.remove())
  document.head.append(look); document.body.append(app)
  document.title = 'Go Timber'
  await import(files[start].url)
}

// ---- The form ----
let key = null, step = 'login'
const busy = (on) => { $('go').disabled = on; $('swap').disabled = on }
function show(next, note, calm) {
  step = next
  $('team-row').hidden = next !== 'join' || !!key
  $('name-row').hidden = next !== 'join'
  $('pw-label').textContent = next === 'join' ? 'Your own password' : 'Password'
  $('pw').autocomplete = next === 'join' ? 'new-password' : 'current-password'
  $('pw-note').hidden = next !== 'join'
  $('go').textContent = next === 'join' ? 'Set up my login' : 'Log in'
  $('swap').textContent = next === 'join' ? 'I already have my own login' : 'First time? Set up your login'
  busy(false); say(note ?? '', calm)
}
const trouble = (e) => {
  if (!$('say')) { document.body.textContent = 'Go Timber didn’t start. Reload the page. If it happens again, tell Anndy: ' + e.message; return }
  busy(false)
  say(!window.crypto?.subtle || !window.DecompressionStream ? 'This browser is too old to open the app. Update it, then try again.'
    : e.code === 'network' ? "The app didn't load. Check your connection and try again."
    : /rate_limit/.test(e.code) ? 'Too many tries. Wait a few minutes, then try again.'
    : `The app didn't open (${e.message}). Reload the page and try again.`)
}
const save = (email, raw) => remember({ email, key: b64(raw), until: Date.now() + DAYS * 864e5, session })

async function logIn(email, password) {
  const b = await box(), raw = await stretch(password, bytes(b.salt), b.rounds)
  if (await listFor(raw, b)) { // The team password: use it once to set up a personal login.
    key = raw; $('pw').value = ''
    show('join', "That's the team password. Now choose your own name and password. You'll use those from now on.", true); $('name').focus(); return
  }
  try { await signIn(email, password) } catch (e) {
    if (e.status === 400) { busy(false); say("That email or password isn't right. First time here? Set up your login below."); $('pw').select(); return }
    throw e
  }
  const me = await rpc('gt_me')
  if (!me) { show('join', "That login isn't on the Go Timber team yet. Enter the team password to join.", true); $('team').focus(); return }
  const own = me.box && await unwrap(me.box, password), list = own && await listFor(own, b)
  if (!list) { show('join', 'The team password has changed. Enter the new one with your own password.', true); $('name').value = me.name; $('team').focus(); return }
  save(email, own); await openApp(own, list, me)
}
async function join(email, password) {
  const name = $('name').value.trim(), b = await box()
  if (!name) { busy(false); say('Enter your name, so your partner can see who added what.'); $('name').focus(); return }
  if (password.length < 10) { busy(false); say('Use 10 or more characters for your own password.'); $('pw').focus(); return }
  let raw = key
  if (!raw) {
    const team = $('team').value
    if (!team) { busy(false); say('Enter the team password.'); $('team').focus(); return }
    raw = await stretch(team, bytes(b.salt), b.rounds)
  }
  const list = await listFor(raw, b)
  if (!list) { key = null; show('join', "That team password isn't right."); $('team').focus(); return }
  if (!key && password === $('team').value || await listFor(await stretch(password, bytes(b.salt), b.rounds), b)) { busy(false); say('Choose a password that is different from the team password.'); $('pw').select(); return }
  say('Setting up your login…', true)
  try { await signIn(email, password) } catch (e) {
    if (e.status !== 400) throw e
    try { await signUp(email, password, name) } catch (x) {
      if (/already|exists|invalid_credentials/.test(x.code)) { busy(false); say('This email already has an Altamar account. Enter the password you use for it.'); $('pw').select(); return }
      if (/weak_password/.test(x.code)) { busy(false); say('Choose a stronger password.'); $('pw').select(); return }
      if (/email.*invalid|validation_failed/.test(x.code)) { busy(false); say("That email address wasn't accepted. Check it and try again."); $('email').focus(); return }
      if (/not_confirmed/.test(x.code)) { busy(false); say('Open the confirmation link in your email, then log in.', true); return }
      throw x
    }
  }
  const p = await proof(raw), locked = await wrap(raw, password), had = await rpc('gt_me')
  if (had?.owner) await rpc('gt_rotate', { p_hash: hex(await crypto.subtle.digest('SHA-256', text.encode(p))) })
  try { await rpc('gt_join', { p_proof: p, p_name: name, p_box: locked }) } catch (e) {
    if (e.code === '28000') { busy(false); say('The team password was changed recently. The owner needs to log in once before you can join.'); return }
    throw e
  }
  save(email, raw); await openApp(raw, list, await rpc('gt_me'))
}

$('f').addEventListener('submit', async (e) => {
  e.preventDefault()
  const email = $('email').value.trim().toLowerCase(), password = $('pw').value
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { say('Enter an email address, like name@example.com.'); $('email').focus(); return }
  if (!password) { say('Enter your password.'); $('pw').focus(); return }
  busy(true); say('Checking…', true)
  try { await (step === 'join' ? join : logIn)(email, password) } catch (x) { trouble(x) }
})
$('swap').addEventListener('click', () => show(step === 'join' ? 'login' : 'join'))

;(async () => {
  // Clear away the background helper from version 0.1.1.
  try { for (const r of await navigator.serviceWorker?.getRegistrations() ?? []) if (new URL(r.scope).pathname === new URL('./', location.href).pathname) await r.unregister(); indexedDB.deleteDatabase('go-timber') } catch {}
  if (location.search) history.replaceState(null, '', './' + location.hash)
  const me = remembered()
  if (me?.email) $('email').value = me.email
  if (!me?.key || !(me.until > Date.now())) return
  busy(true); say('Opening the map…', true)
  try {
    const raw = bytes(me.key), list = await listFor(raw, await box())
    if (!list) { remember({ email: me.email }); busy(false); say('The team password has changed. Log in again.', true); return }
    if (!me.session) { key = raw; show('join', 'Go Timber now has a login for each person. Choose your own name and password.', true); return }
    session = me.session
    let who
    try { who = await rpc('gt_me') } catch (e) { if (e.code !== 'signed-out') throw e; remember({ email: me.email }); busy(false); say('Please log in again.', true); return }
    if (!who) { remember({ email: me.email }); session = null; busy(false); say('This login is no longer on the team.'); return }
    await openApp(raw, list, who)
  } catch (x) { trouble(x) }
})()
