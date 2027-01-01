// The moving parts. Each one starts on its own, so a fault in one leaves the others working.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)]
  const press = (list, on) => list.forEach(b => b.setAttribute('aria-pressed', String(b === on)))
  const usd = n => '$' + Math.round(n).toLocaleString('en-US')
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const start = f => { try { f() } catch (e) { console.error(e) } }

  // In the single file every film is packed as text at the end of the page, after this script. filmIn says that one has
  // arrived in full. A film is unpacked when it comes near the screen, and what has to follow waits for it.
  const here = new Set(), waiting = new Map()
  window.filmIn = name => { here.add(name); const go = waiting.get(name); waiting.delete(name); if (go) go() }
  const packed = v => !v.hasAttribute('src') && !v.firstElementChild
  const unpack = (v, then = () => {}) => {
    const name = v.dataset.film; if (!packed(v)) return then()
    if (!here.has(name)) { waiting.set(name, () => unpack(v, then)); return }
    const box = document.getElementById('film-' + name), s = atob(box.textContent.trim()), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i)
    box.remove(); v.src = URL.createObjectURL(new Blob([b], { type: 'video/mp4' })); then()
  }

  // What a reader sees first is loaded first. All the rest waits until the film of the opening picture has arrived or the reader
  // has moved past it. after(f) runs f then. nearby(...) runs f for each element that is on the screen, and after that moment
  // also for those that come within the margin.
  let free = false; const queue = [], after = f => { free ? f() : queue.push(f) }, release = () => { if (free) return; free = true; queue.splice(0).forEach(start) }
  const nearby = (all, margin, f) => { const left = new Set(all), look = m => { const o = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { o.unobserve(e.target); if (left.delete(e.target)) f(e.target) } }), { rootMargin: m }); left.forEach(v => o.observe(v)) }; look('0px'); after(() => look(margin)) }
  start(() => {
    const v = $('.hero video'), full = () => { const b = v.buffered; if (v.duration && b.length && b.end(b.length - 1) > v.duration - .3) release() }
    for (const e of ['progress', 'suspend', 'canplaythrough', 'timeupdate']) v.addEventListener(e, full)
    new IntersectionObserver((l, o) => { if (!l.at(-1).isIntersecting) { o.disconnect(); release() } }).observe(v)
    const last = () => setTimeout(release, calm || packed(v) ? 0 : 12000); document.readyState === 'complete' ? last() : addEventListener('load', last)
  })
  // a film that is stopped with the button, or because the film with sound is open, leaves the line to the others
  const idle = v => { v.pause(); if (v.preload === 'auto') v.preload = 'metadata' }
  nearby($$('video[data-poster]'), '1400px', v => { v.poster = v.dataset.poster })
  // a browser that stumbles over a newer format gets the old one, and goes on if the film was playing (by then it counts as paused)
  $$('video').forEach(v => { let on = false; v.addEventListener('play', () => { on = true }); v.addEventListener('pause', () => { on = false }); v.addEventListener('error', () => { const s = v.lastElementChild, go = on; if (!s || v.hasAttribute('src')) return; v.src = s.src; if (go) v.play().catch(() => {}) }) })

  // Drawing one recorded run on the picture of its house. Used by the build for the still picture, and by the page for the moving one.
const trip = (() => {
  const along = (p, f) => { const d = []; let all = 0; for (let i = 2; i < p.length; i += 2) { const l = Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); d.push(l); all += l } let left = all * f, k = 0; while (k < d.length - 1 && left > d[k]) left -= d[k++]; const u = d[k] ? Math.min(1, left / d[k]) : 1, i = k * 2; return { x: p[i] + (p[i + 2] - p[i]) * u, y: p[i + 1] + (p[i + 3] - p[i + 1]) * u, k, far: all, way: Math.atan2(p[i + 1] - p[i + 3], p[i + 2] - p[i]) * 180 / Math.PI } }
  const near = (a, b) => a + ((b - a + 540) % 360 + 360) % 360 - 180 // the same turn, counted so that it is less than half a turn from a
  const line = (p, f) => { const e = along(p, f); let s = `M${p[0]} ${p[1]}`; for (let j = 1; j <= e.k; j++) s += `L${p[j * 2]} ${p[j * 2 + 1]}`; return s + `L${e.x.toFixed(1)} ${e.y.toFixed(1)}` }
  // where everything is after n - 1 whole calls and the share f of call n
  const state = (L, n, f) => {
    let [x, y, a, cx, cy, ca] = L.start; const s = { seen: new Set([0]), alone: '', pushed: '', paid: [], load: [], hand: -1, taken: new Set(), money: 0, cartMoney: 0, clock: 22 }
    for (let i = 0; i < n; i++) {
      const [tool, end, way, turn, cart, item, , seen, paid, inCart] = L.calls[i], g = i === n - 1 ? f : 1, before = i ? L.calls[i - 1][1] : 22, p = along(way, g)
      if (p.far > 3) { if (cart) s.pushed += line(way, g); else s.alone += line(way, g) }
      x = p.x; y = p.y
      if (cart) { const t = near(ca, cart[4]), h = Math.min(1, g * 2.2); cx = cart[0] + (cart[2] - cart[0]) * g; cy = cart[1] + (cart[3] - cart[1]) * g; a = ca + (t - ca) * h; if (g === 1) ca = t; else s.turn = a } else a = g === 1 || p.far < 24 ? near(a, turn) : near(a, g > .92 ? turn : p.way)
      if (g > .4) seen.forEach(r => s.seen.add(r)); s.clock = before + (end - before) * g
      if (g === 1) { if (item >= 0) { if (s.hand === item) { s.load.push(item); s.hand = -1 } else { s.hand = item; s.taken.add(item) } } if (paid) { s.money = paid[0]; s.paid.push(paid[1]); s.load = [] } s.cartMoney = inCart }
    }
    return Object.assign(s, { x, y, a, cx, cy, ca: s.turn ?? ca })
  }
  const spot = i => [[-12, -6], [0, -6], [12, -6], [-12, 6], [0, 6], [12, 6]][i % 6]
  const scene = (L, s) => `<g class="fog">${L.rooms.map(([x, y], i) => `<rect x="${x}" y="${y}" width="${L.size}" height="${L.size}"${s.seen.has(i) ? ' class="lit"' : ''}/>`).join('')}</g><path class="under" d="${s.alone + s.pushed}"/><path class="alone" d="${s.alone}"/><path class="pushed" d="${s.pushed}"/><g class="things">${L.items.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="9"${s.taken.has(i) ? ' class="off"' : ''}/>`).join('')}</g><g class="paid">${L.rooms.map(([x, y, p], i) => p ? `<g transform="translate(${x + L.size * .74} ${y + L.size * .26})"${s.paid.includes(i) ? '' : ' class="off"'}><circle r="30"/><path d="M-13 1l9 10 18-21"/></g>` : '').join('')}</g><g class="wagon" transform="translate(${s.cx.toFixed(1)} ${s.cy.toFixed(1)}) rotate(${(-s.ca).toFixed(1)})"><rect x="-25" y="-16" width="50" height="32" rx="5"/>${s.load.map((_, i) => `<circle cx="${spot(i)[0]}" cy="${spot(i)[1]}" r="5"/>`).join('')}</g><g class="bot" transform="translate(${s.x.toFixed(1)} ${s.y.toFixed(1)}) rotate(${(-s.a).toFixed(1)})"><path d="M31 0L12-15V15z"/><circle r="18"/></g>`
  const strip = (L, group, most) => { const p = group.map(() => ''), n = L.calls.length; L.calls.forEach((c, i) => { p[group[c[0]]] += `M${i + .07} 0h.86v10h-.86z` }); return `<svg viewBox="0 0 ${n} 10" preserveAspectRatio="none" aria-hidden="true">${p.filter(Boolean).map((d, i) => `<path class="t${i}" d="${d}"/>`).join('')}</svg>` }
  const clock = t => `${Math.floor(t / 600)}:${String(Math.floor(t / 10) % 60).padStart(2, '0')}`
  return { along, state, scene, strip, clock, spot }
})()


  // What the score board shows at one picture of the opening film. Used where the page is written and where it moves.
const reel = (() => {
  const usd = n => '$' + Math.round(n).toLocaleString('en-US'), clock = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0')
  const sign = ([, kind, n]) => kind === 'paid' ? '+' + usd(n) : kind === 'lost' ? '−' + usd(n) : '−' + n + ' health'
  const at = (R, i, whole) => { // whole: no counting up
    let k = R.shots.length - 1; while (k && R.shots[k][2] > i) k--
    const [level, view, first, , moving, from, to, words] = R.shots[k], L = R.levels[level], rate = (moving - 1) / (to - from), time = from + Math.min(i - first, moving - 1) / rate
    // the picture at which something happens; what comes right after the last one still belongs to the shot
    const when = e => first + Math.min(Math.ceil((e[0] - from) * rate), moving - 1), here = L.events.filter(e => e[0] > from && e[0] < to + .1 && when(e) <= i), past = L.events.filter(e => e[0] <= from)
    // new money counts up for a moment
    const sum = kind => past.filter(e => e[1] === kind).reduce((a, e) => a + e[2], 0) + here.filter(e => e[1] === kind).reduce((a, e) => a + e[2] * (whole ? 1 : Math.min(1, (i - when(e) + 1) / (R.fps * .4))), 0)
    return { shot: k, level, view, words, time, here, paid: sum('paid'), lost: sum('lost'), health: Math.max(0, Math.round(100 - sum('hurt'))), over: i >= first + moving - 1 && L.seconds - to < .2 }
  }
  // what pops up on the picture, as [class, words]
  const pops = (L, s) => [...s.here.map(e => [e[1], sign(e)]), ...(s.over ? [[L.won ? 'won' : 'over', L.won ? 'Level won' : 'Level lost']] : [])]
  return { usd, clock, at, pops }
})()


  // Silent loops play while they are on the screen. One button in the opening picture stops everything that moves.
  let still = calm, hush = () => {}; const onStill = []
  start(() => {
    // the columns of screenshots run on without a seam, the middle one downwards. Those that show now, or will soon, are loaded first
    const cols = $('.cols'), get = i => { if (i.dataset.src) { i.src = i.dataset.src; delete i.dataset.src } }
    $$('.col').forEach(c => c.append(...[...c.children].map(i => { const k = i.cloneNode(); k.setAttribute('aria-hidden', 'true'); return k }))); cols.classList.add('run'); const box = cols.getBoundingClientRect()
    $$('img', cols).filter(i => { const r = i.getBoundingClientRect(); return r.bottom > box.top - 180 && r.top < box.bottom + 180 }).forEach(get); after(() => $$('img', cols).forEach(get))
    // the opening film comes after them; its picture stands there until then
    let go = false; const shots = Promise.race([Promise.all($$('.cols img[src]').map(i => i.decode().catch(() => {}))), new Promise(r => setTimeout(r, 2500))]).then(() => { go = true })
    const films = $$('video.loop'), seen = new Set(), sync = v => { if (go && seen.has(v) && !still && document.visibilityState === 'visible') { v.preload = 'auto'; v.play().catch(() => {}) } else still ? idle(v) : v.pause() }
    films.forEach(v => { v.controls = false; v.muted = true; v.addEventListener('click', () => { if (still) v.paused ? v.play().catch(() => {}) : v.pause() }) })
    nearby(films, '900px', v => unpack(v, () => shots.then(() => { if (!still) v.preload = 'auto'; sync(v) })))
    const on = new IntersectionObserver(l => l.forEach(e => { e.isIntersecting ? seen.add(e.target) : seen.delete(e.target); sync(e.target) }), { threshold: .15 })
    films.forEach(v => on.observe(v))
    document.addEventListener('visibilitychange', () => films.forEach(sync))
    const b = $('#still'), set = v => { still = v; b.setAttribute('aria-pressed', String(v)); b.setAttribute('aria-label', v ? 'Play all moving pictures' : 'Pause all moving pictures'); document.documentElement.classList.toggle('still', v); films.forEach(sync); onStill.forEach(f => f(v)) }
    b.hidden = false; b.addEventListener('click', () => set(!still)); set(still); hush = set
  })

  // The film, with its sound. It opens over the page, and everything behind it stands still until it is closed. #watch opens it too.
  start(() => {
    const box = $('#cinema'), film = $('video', box), link = $('#watch'); if (!box.showModal) return // then the link opens the file itself
    let was = still, from = null
    // a phone or a slow line gets the lighter film
    const net = navigator.connection; if (!packed(film) && (Math.min(screen.width, screen.height) <= 500 || net?.saveData || net?.downlink < 5)) film.src = film.dataset.light
    // load() inside the click lets Safari play a packed film that arrives later
    const open = () => { if (box.open) return; was = still; hush(true); box.showModal(); film.poster ||= film.dataset.poster; if (packed(film)) film.load(); unpack(film, () => { film.preload = 'auto'; if (box.open) film.play().catch(() => {}) }) }
    link.setAttribute('aria-haspopup', 'dialog'); link.addEventListener('pointerenter', () => { if (!packed(film) && film.preload === 'none') film.preload = 'metadata' }, { once: true }); link.addEventListener('click', e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); open() })
    $('.shut', box).addEventListener('click', () => box.close()); box.addEventListener('pointerdown', e => { from = e.target }); box.addEventListener('click', e => { if (e.target === box && from === box) box.close() }) // a drag on the time line may end beside the film
    film.addEventListener('play', () => { if (!box.open && document.pictureInPictureElement !== film) film.pause() }) // the play key of a keyboard
    box.addEventListener('close', () => { film.pause(); hush(was); if (location.hash === '#watch') history.replaceState(null, '', location.pathname + location.search) })
    const hash = () => { location.hash === '#watch' ? open() : box.close() }; addEventListener('hashchange', hash); hash()
  })

  // From a motion to the score: three games
  start(() => { const root = $('#chain'), b = $$('.pick button', root), l = $$('ol', root); b.forEach(x => x.addEventListener('click', () => { press(b, x); l.forEach(o => { o.hidden = o.dataset.i !== x.dataset.i }) })) })

  // A label at the thing under the pointer
  const tip = $('#tip'), hide = () => { tip.hidden = true }
  const label = (el, text) => { const r = el.getBoundingClientRect(); tip.textContent = text; tip.hidden = false; const w = tip.offsetWidth, h = tip.offsetHeight; tip.style.transform = `translate(${clamp(r.left + r.width / 2 - w / 2, 8, document.documentElement.clientWidth - w - 8)}px, ${r.top - h - 8 < 72 ? r.bottom + 8 : r.top - h - 8}px)` }
  addEventListener('scroll', hide, { passive: true })

  // 53 games: the numbers pick out one kind of robot, a game opens a card
  start(() => {
    const root = $('#shelf'), card = $('#card'), games = $$('.game', root), kinds = $$('.robots button', root), D = JSON.parse($('#card-data').textContent); let kind = '', open = null
    kinds.forEach(b => b.addEventListener('click', () => { kind = kind === b.dataset.k ? '' : b.dataset.k; press(kinds, kind ? b : null); games.forEach(g => g.classList.toggle('dim', !!kind && !g.dataset.r.split(' ').includes(kind))); shut() }))
    const shut = back => { if (!open) return; open.removeAttribute('aria-expanded'); if (back) open.focus(); open = null; card.hidden = true }
    const show = b => {
      const g = D.cards[b.dataset.i], el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; n.textContent = x; return n }
      shut(); open = b; b.setAttribute('aria-expanded', 'true'); hide(); const pic = $('img', b).cloneNode(); pic.alt = ''; pic.loading = 'eager'
      const words = document.createElement('div'); words.append(el('b', '', g.name), el('span', '', g.skill), el('span', '', g.body)); if (g.status) words.append(el('em', g.status.toLowerCase(), g.status))
      if (D.claim && g.status !== 'Built') { const a = el('a', '', 'Claim a task in this game'); a.href = D.claim + '&title=' + encodeURIComponent('[Proposal] ' + g.name); words.append(a) }
      card.replaceChildren(pic, words); card.setAttribute('aria-label', g.name); card.hidden = false
      const r = b.getBoundingClientRect(), o = root.getBoundingClientRect(), w = card.offsetWidth; card.style.left = clamp(r.left - o.left + r.width / 2 - w / 2, 0, o.width - w) + 'px'; card.style.top = r.bottom - o.top + 12 + 'px'
    }
    games.forEach(b => { const name = D.cards[b.dataset.i].name; b.removeAttribute('title'); b.addEventListener('click', e => { e.stopPropagation(); if (b === open) return shut(); show(b); if (!e.detail) $('a', card)?.focus() }); b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && b !== open) label(b, name) }); b.addEventListener('pointerleave', hide); b.addEventListener('focus', () => { if (b !== open && b.matches(':focus-visible')) label(b, name) }); b.addEventListener('blur', hide) })
    document.addEventListener('click', e => { if (open && !card.contains(e.target)) shut() }); document.addEventListener('keydown', e => { if (e.key === 'Escape') shut(true) })
    let wide = innerWidth; addEventListener('resize', () => { if (innerWidth !== wide) { wide = innerWidth; shut() } }) // a phone also reports a new height while it scrolls
    $$('.out img').forEach(i => { const name = i.title; i.removeAttribute('title'); for (const e of ['pointerenter', 'click']) i.addEventListener(e, () => label(i, name)); i.addEventListener('pointerleave', hide) })
    document.addEventListener('click', e => { if (!e.target.closest('.out img, .pole')) hide() }) // on a phone the name stays until the next tap
  })

    // A long band of generated houses, 160 for one level. Each is drawn from the plan of the generator, with floors and furniture cut from the rendered houses.
  start(() => {
    const root = $('#wall'); if (!root) return
    const band = $('.band', root), move = $('.move', root), sheet = $('#wall-sheet'), card = $('#house'), big = $('canvas', card), text = $('p', card); let D = null, atlas = null, at = 4, on = -1, turn = 0, x = 0, way = -1, seen = false, over = false, q = 0
    const read = (s, code) => { const [r, t] = s.split(' '), rooms = [], items = []; let i = 0; const next = () => code[r[i++]]; while (i < r.length) { const c = next(), room = { x: Math.floor(c / 6) - 3, y: c % 6 - 1, kind: next(), doors: next(), pieces: [] }; for (let n = next(); n > 0; n--) room.pieces.push([next(), next() * Math.PI / 4, next() / 88 - .5, next() / 88 - .5]); rooms.push(room) } for (i = 0; i < t.length; i += 2) items.push([code[t[i]] / 88 * 7 - 3.5, code[t[i + 1]] / 88 * 6 - 1.5]); const x = rooms.map(r => r.x), y = rooms.map(r => r.y); const deep = new Map(), line = rooms.filter(r => r.y === -1); line.forEach(r => deep.set(r, 0)); while (line.length) { const r = line.shift(); [[0, 1], [1, 0], [0, -1], [-1, 0]].forEach(([a, b], k) => { const o = r.doors >> k & 1 && rooms.find(o => o.x === r.x + a && o.y === r.y + b); if (o && !deep.has(o)) { deep.set(o, deep.get(r) + 1); line.push(o) } }) }
      return { rooms, items, deep: Math.max(...deep.values()), doors: rooms.reduce((n, r) => n + [0, 1, 2, 3].filter(k => r.doors >> k & 1).length, 0) / 2, span: [Math.min(...x) - .5, Math.max(...x) + .5, Math.min(...y) - .5, Math.max(...y) + .5] } }
    const draw = (g, h, cx, cy, s, r, items) => { // the middle of the picture, pixels per room, pixels of the screen per pixel
      const T = D.atlas.tile, [x0, x1, y0, y1] = h.span, ox = cx - (x0 + x1) / 2 * s, oy = cy + (y0 + y1) / 2 * s
      for (const m of h.rooms) g.drawImage(atlas, m.kind * T + 1, 1, T - 2, T - 2, ox + (m.x - .5) * s, oy - (m.y + .5) * s, s + .3, s + .3)
      for (const m of h.rooms) for (const [n, a, x, y] of m.pieces) { const [u, v, w, d, wide, deep] = D.atlas.pieces[n], c = Math.cos(a) * r, k = Math.sin(a) * r; g.setTransform(c, -k, -k, -c, (ox + (m.x + x) * s) * r, (oy - (m.y + y) * s) * r); g.drawImage(atlas, u, v, w, d, -(wide + .06) / 12 * s, -.005 * s, (wide + .06) / 6 * s, (deep + .06) / 6 * s) } // from the wall into the room
      g.setTransform(r, 0, 0, r, 0, 0); g.strokeStyle = '#0a0d12'; g.lineWidth = Math.max(.7, s * .034); g.lineCap = 'butt'; g.beginPath()
      for (const m of h.rooms) [[-.5, .5, .5, .5], [.5, -.5, .5, .5], [-.5, -.5, .5, -.5], [-.5, -.5, -.5, .5]].forEach(([a, b, c, d], i) => { const p = t => [ox + (m.x + a + (c - a) * t) * s, oy - (m.y + b + (d - b) * t) * s]; if (m.doors >> i & 1) { g.moveTo(...p(0)); g.lineTo(...p(.4)); g.moveTo(...p(.6)); g.lineTo(...p(1)) } else { g.moveTo(...p(0)); g.lineTo(...p(1)) } })
      g.stroke()
      if (items) for (const [x, y] of h.items) { g.beginPath(); g.arc(ox + x * s, oy - y * s, Math.max(2.2, s * .055), 0, 7); g.fillStyle = '#ffd23f'; g.fill(); g.lineWidth = 1; g.strokeStyle = 'rgba(0,0,0,.6)'; g.stroke() }
    }
    const fit = (c, w, h, most = 2) => { const r = Math.min(most, devicePixelRatio || 1); c.width = Math.round(w * r); c.height = Math.round(h * r); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.setTransform(r, 0, 0, r, 0, 0); return [g, r] }
    const level = () => D.levels[at], house = i => { const H = level().houses; return H[i].rooms ? H[i] : H[i] = read(H[i], D.code) }, rows = () => +getComputedStyle(root).getPropertyValue('--rows') || 4, cols = () => Math.ceil(160 / rows()), put = () => { move.style.transform = `translateX(${x.toFixed(2)}px)` }, least = () => Math.min(0, band.clientWidth - cols() * q)
    const all = () => { // a few houses at a time, so that the page stays quick
      const n = rows(), mine = ++turn, L = level(), order = [...Array(160).keys()]; q = band.clientHeight / n; const w = q * cols(); sheet.style.width = w + 'px'; const [g, r] = fit(sheet, w, q * n, Math.min(2, 8000 / w)), s = q * .9 / 7.4; const spot = i => [Math.floor(i / n), i % n]
      const [a, b] = spot(L.pick); x = clamp(band.clientWidth * .5 - (a + .5) * q, least(), 0); way = -1; put(); order.sort((i, j) => Math.abs(spot(i)[0] - a) - Math.abs(spot(j)[0] - a))
      const go = () => { if (mine !== turn) return; for (const t = performance.now(); order.length && performance.now() - t < 20;) { const i = order.shift(), [c, d] = spot(i); draw(g, house(i), (c + .5) * q, (d + .5) * q, s, r) } if (order.length) requestAnimationFrame(go) }; go(); root.classList.add('ready')
    }
    const show = i => {
      if (i === on) return; on = i; const h = house(i), n = rows(); card.hidden = false; const w = big.clientWidth, [g, r] = fit(big, w, w, 3), [x0, x1, y0, y1] = h.span; draw(g, h, w / 2, w / 2, Math.min(w / (x1 - x0 + .1), w / (y1 - y0 + .1)), r, true)
      text.textContent = `Seed ${i}\n${h.doors} doorways, ${h.deep} rooms deep`
      const W = card.offsetWidth, H = card.offsetHeight, a = x + (Math.floor(i / n) + .5) * q, b = i % n * q, room = band.clientWidth
      const side = a + q / 2 + 14 + W < room - 12 ? a + q / 2 + 14 : a - q / 2 - 14 - W; card.style.left = clamp(room < 700 ? a - W / 2 : side, 12, room - W - 12) + 'px'; card.style.top = (room < 700 ? (i % n < n / 2 ? b + q + 8 : b - H - 8) : clamp(b + q / 2 - H / 2, 0, band.clientHeight - H)) + 'px'
    }
    const hide = () => { on = -1; card.hidden = true }, which = e => { const r = band.getBoundingClientRect(), n = rows(), i = Math.floor((e.clientX - r.left - x) / q) * n + clamp(Math.floor((e.clientY - r.top) / q), 0, n - 1); return i >= 0 && i < 160 ? i : -1 }
    let last = 0; const drift = t => { if (!seen || still || over || on >= 0 || !q) { last = 0; return } if (last) { x += way * Math.min(100, t - last) / 1000 * 16; if (x <= least()) { x = least(); way = 1 } else if (x >= 0) { x = 0; way = -1 } put() } last = t; requestAnimationFrame(drift) }, wake = () => { if (!last) requestAnimationFrame(t => { last = t; requestAnimationFrame(drift) }) }
    const ready = () => {
      let from = null
      band.addEventListener('pointerdown', e => { if (e.button) return; from = [e.clientX, x, false]; over = true })
      band.addEventListener('pointermove', e => { if (from && Math.abs(e.clientX - from[0]) > 6) { if (!from[2]) { from[2] = true; hide(); band.setPointerCapture(e.pointerId) } x = clamp(from[1] + e.clientX - from[0], least(), 0); put() } else if (!from && e.pointerType === 'mouse') { over = true; const i = which(e); i < 0 ? hide() : show(i) } })
      band.addEventListener('pointerup', e => { if (from && !from[2]) { const i = which(e); if (i >= 0) { if (i === on && e.pointerType !== 'mouse') hide(); else show(i) } } from = null; if (e.pointerType !== 'mouse' && on < 0) { over = false; wake() } })
      band.addEventListener('pointercancel', () => { from = null; over = false; wake() }); band.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !from) { over = false; hide(); wake() } })
      const bring = i => { const c = Math.floor(i / rows()) * q; if (x + c < 0 || x + c + q > band.clientWidth) { x = clamp(band.clientWidth / 2 - c - q / 2, least(), 0); put() } hide(); show(i) }
      sheet.tabIndex = 0; sheet.addEventListener('focus', () => { if (sheet.matches(':focus-visible')) bring(level().pick) }); sheet.addEventListener('blur', () => { hide(); over = false; wake() }); sheet.addEventListener('keydown', e => { const n = rows(), d = { ArrowLeft: -n, ArrowRight: n, ArrowUp: -1, ArrowDown: 1 }[e.key]; if (!d || on < 0) return; e.preventDefault(); bring(clamp(on + d, 0, 159)) })
      document.addEventListener('pointerdown', e => { if (on >= 0 && !band.contains(e.target)) { hide(); over = false; wake() } }); document.addEventListener('keydown', e => { if (e.key === 'Escape') { hide(); wake() } })
      let w = innerWidth; addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; hide(); all() } }); all()
      new IntersectionObserver(e => { seen = e.at(-1).isIntersecting; if (seen) wake() }).observe(band); onStill.push(v => { if (!v) wake() })
    }
    // the plans come when the wall is near
    let asked = false
    const fetchAll = () => { if (asked) return; asked = true; const inside = $('#houses-data'); Promise.all([inside ? Promise.resolve(JSON.parse(inside.textContent)) : fetch('houses.json').then(r => r.json()), new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = root.dataset.atlas })]).then(([d, i]) => { D = d; atlas = i; D.code = Object.fromEntries([...D.letters].map((c, j) => [c, j])); ready() }).catch(e => console.error(e)) }
    // the houses are there before a reader scrolls to them: shortly after the opening picture, or at once when the wall is on the screen
    nearby([root], '900px', fetchAll); after(() => setTimeout(fetchAll, 300))
  })


  // The short film. Its picture says which moment of which run it shows, and the board and the numbers on the film follow.
  start(() => {
    const root = $('#reel'), R = JSON.parse($('#reel-data').textContent), film = $('#show'), eye = $('.eye', root), toggle = $('#show-play'), acts = $$('.acts button', root), bars = acts.map(b => $('s', b)), box = k => $('.' + k, root), say = box('say'), pops = box('pops'), clock = box('clock'), paid = $('.tally .paid', root), lost = $('.tally .lost', root), health = box('health'), life = box('life'), due = box('quota'), [fill, blood] = $$('.gauge i', root), place = $('.board h3', root)
    const spans = R.levels.map((_, i) => { const s = R.shots.filter(v => v[0] === i); return [s[0][2], s.at(-1)[2] + s.at(-1)[3]] }), put = (el, t) => { if (el.textContent !== t) el.textContent = t }
    const line = (tag, k, t) => { const n = document.createElement(tag); n.className = k; n.textContent = t; return n }
    let key = '', seen = false, ended = false, want = null
    const paint = i => {
      const s = reel.at(R, i, film.paused), L = R.levels[s.level], now = [s.shot, s.here.length, s.over].join()
      if (now !== key) {
        const list = reel.pops(L, s), same = key.split(',')[0] === String(s.shot); key = now; put(say, s.words); put(place, L.place); put(due, 'of ' + usd(L.quota))
        const had = same ? pops.childElementCount : 0; if (!same) pops.replaceChildren(); list.slice(had).forEach(([k, t]) => pops.append(line('b', k, t)))
        if (list.slice(had).some(p => p[0] === 'lost' || p[0] === 'hurt') && !calm) { $('.hit', eye)?.remove(); eye.append(line('i', 'hit', '')) }
        acts.forEach((b, k) => k === s.level ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'))
      }
      put(clock, reel.clock(s.time)); put(paid, usd(s.paid)); put(lost, (s.lost ? '−' : '') + usd(s.lost)); put(health, String(s.health)); fill.style.width = Math.min(1, s.paid / L.quota) * 100 + '%'; blood.style.width = s.health + '%'; life.classList.toggle('low', s.health < 35); paid.classList.toggle('none', !s.paid); lost.classList.toggle('none', !s.lost)
      bars.forEach((b, k) => { b.style.transform = `scaleX(${clamp((i - spans[k][0]) / (spans[k][1] - spans[k][0]), 0, 1)})` })
    }
    const picture = () => clamp(Math.floor((want ?? film.currentTime) * R.fps + .01), 0, R.count - 1), smooth = () => { paint(picture()); if (!film.paused) requestAnimationFrame(smooth) }
    const play = () => unpack(film, () => { film.preload = 'auto'; film.play().catch(() => {}) }), label = () => { toggle.setAttribute('aria-pressed', String(film.paused)); toggle.setAttribute('aria-label', film.paused ? 'Play the film' : 'Pause the film') }
    film.controls = false; film.muted = true; toggle.hidden = false; label()
    film.addEventListener('play', () => { label(); requestAnimationFrame(smooth) }); film.addEventListener('pause', label); film.addEventListener('seeked', () => { want = null; if (film.paused) paint(picture()) })
    const flip = () => { ended = !film.paused; film.paused ? play() : film.pause() }; toggle.addEventListener('click', flip); film.addEventListener('click', flip)
    acts.forEach((b, k) => b.addEventListener('click', () => { want = (spans[k][0] + .5) / R.fps; ended = false; paint(picture()); const go = () => { if (want === null) return; film.currentTime = want; play() }; unpack(film, () => { film.readyState >= 1 ? go() : (film.addEventListener('loadedmetadata', go, { once: true }), film.preload = 'auto', film.load()) }) }))
    after(() => nearby([film], '1200px', () => unpack(film, () => { if (!still) film.preload = 'auto' })))
    new IntersectionObserver(e => { seen = e.at(-1).isIntersecting; if (seen && !still && !ended) play(); else if (!seen && !film.paused) film.pause() }, { threshold: .35 }).observe(film)
    document.addEventListener('visibilitychange', () => { if (document.hidden) film.pause(); else if (seen && !still && !ended) play() })
    onStill.push(v => { if (v) idle(film); else if (seen && !ended) play() })
  })

  // One long run. The film is the clock: its picture gives the time in the run and the call, and the map, the words, and the strip follow.
  start(() => {
    const root = $('#trip'), D = JSON.parse($('#runs-data').textContent), F = JSON.parse($('#first-data').textContent), L = D.levels[4], calls = L.calls, eye = $('#eye'), svg = $('.ground svg', root), strip = $('#strip'), rest = $('.rest', strip), toggle = $('#eye-play'), now = $('.now', root), clock = $('.clock', root), nth = $('.nth', root), money = $('.money', root)
    const last = F.t.length - 1, first = calls.map(() => -1), NS = 'http://www.w3.org/2000/svg', set = (c, on) => { if (c.classList.contains('off') === on) c.classList.toggle('off', !on) }; F.call.forEach((c, i) => { if (first[c] < 0) first[c] = i }); for (let c = calls.length - 1, i = last; c >= 0; c--) first[c] < 0 ? first[c] = i : i = first[c]
    const until = c => c + 1 < calls.length ? Math.max(first[c], first[c + 1] - 1) : last, spotAt = i => [F.robot[i * 3], F.robot[i * 3 + 1]]
    // a film that stays paused shows the calmest picture of a call, because motion blurs the others
    const stir = i => { const a = Math.max(0, i - 1) * 3, b = Math.min(last, i + 1) * 3; return 3 * Math.abs(((F.robot[b + 2] - F.robot[a + 2]) % 360 + 540) % 360 - 180) + Math.hypot(F.robot[b] - F.robot[a], F.robot[b + 1] - F.robot[a + 1]) }
    const calmest = c => { let best = first[c], least = 1e9; for (let i = first[c]; i <= until(c); i++) { const v = stir(i); if (v <= least) { least = v; best = i } } return best }
    const way = (c, to) => { let [x, y] = spotAt(Math.max(0, first[c] - 1)), s = `M${x} ${y}`; for (let i = first[c]; i <= to; i++) { const [a, b] = spotAt(i); if (i === to || Math.hypot(a - x, b - y) > 5) { s += `L${a} ${b}`; x = a; y = b } } return s }, done = []
    const whole = c => done[c] ??= way(c, until(c))
    let N = null, at = -1, half = false, want = null, fresh = true, ended = false, seen = false, old = ['', '']
    const build = () => { svg.innerHTML = trip.scene(L, trip.state(L, 1, 0)); N = { fog: $$('.fog rect', svg), under: $('.under', svg), alone: $('.alone', svg), pushed: $('.pushed', svg), things: $$('.things circle', svg), paid: $$('.paid g', svg), rooms: L.rooms.flatMap((r, i) => r[2] ? [i] : []), wagon: $('.wagon', svg), bot: $('.bot', svg), load: 0 }; const h = document.createElementNS(NS, 'circle'); h.setAttribute('cx', 34); h.setAttribute('r', 8); h.setAttribute('class', 'held off'); N.bot.append(h); N.held = h; root.classList.add('moving') }
    const paint = i => {
      if (!N) build(); const c = F.call[i], begin = c ? calls[c - 1][1] : 22, f = clamp((F.t[i] - begin) / Math.max(1, calls[c][1] - begin), 0, 1)
      if (c !== at || (f > .4) !== half) {
        if (c !== at) { old = ['', '']; for (let k = 0; k < c; k++) old[calls[k][4] ? 1 : 0] += whole(k); const code = document.createElement('code'), words = document.createElement('span'); code.textContent = D.tools[calls[c][0]]; words.textContent = (calls[c][0] < 2 ? 'at ' : '') + calls[c][6]; now.replaceChildren(code, words); nth.textContent = `${c + 1} of ${calls.length}`; strip.setAttribute('aria-valuenow', c + 1); strip.setAttribute('aria-valuetext', `Call ${c + 1}: ${code.textContent} ${words.textContent}`) }
        at = c; half = f > .4; const s = trip.state(L, c + 1, half ? .5 : 0); N.fog.forEach((r, k) => r.classList.toggle('lit', s.seen.has(k))); N.things.forEach((x, k) => set(x, !s.taken.has(k))); N.paid.forEach((x, k) => set(x, s.paid.includes(N.rooms[k]))); set(N.held, s.hand >= 0); money.textContent = usd(s.money)
        if (N.load !== s.load.length) { $$('circle', N.wagon).forEach(x => x.remove()); s.load.forEach((_, k) => { const x = document.createElementNS(NS, 'circle'), [a, b] = trip.spot(k); x.setAttribute('cx', a); x.setAttribute('cy', b); x.setAttribute('r', 5); N.wagon.append(x) }); N.load = s.load.length }
      }
      const line = way(c, i), push = calls[c][4] ? 1 : 0; N.alone.setAttribute('d', old[0] + (push ? '' : line)); N.pushed.setAttribute('d', old[1] + (push ? line : '')); N.under.setAttribute('d', old[0] + old[1] + line)
      const put = (el, a, k) => el.setAttribute('transform', `translate(${a[k]} ${a[k + 1]}) rotate(${-a[k + 2]})`); put(N.bot, F.robot, i * 3); put(N.wagon, F.cart, i * 3); clock.textContent = trip.clock(F.t[i]); rest.style.left = (c + f) / calls.length * 100 + '%'
    }
    const picture = () => clamp(Math.floor((want ?? eye.currentTime) * F.fps + .01), 0, last)
    const smooth = () => { paint(picture()); if (!eye.paused) requestAnimationFrame(smooth) }
    const play = () => unpack(eye, () => { fresh = false; eye.preload = 'auto'; eye.play().catch(() => {}) }), shown = () => { toggle.setAttribute('aria-pressed', String(eye.paused)); toggle.setAttribute('aria-label', eye.paused ? 'Play the run' : 'Pause the run') }
    const seek = (c, stay) => { c = clamp(c, 0, calls.length - 1); want = ((stay ? calmest(c) : first[c]) + .5) / F.fps; paint(picture()); const go = () => { if (want === null) return; eye.currentTime = want }; unpack(eye, () => { eye.readyState >= 1 ? go() : (eye.addEventListener('loadedmetadata', go, { once: true }), eye.preload = 'auto', eye.load()) }) }
    eye.controls = false; eye.muted = true; toggle.hidden = false; shown(); eye.addEventListener('play', () => { shown(); requestAnimationFrame(smooth) }); eye.addEventListener('pause', shown); eye.addEventListener('seeked', () => { want = null; if (eye.paused) paint(picture()) })
    const flip = () => { ended = !eye.paused; eye.paused ? play() : eye.pause() }; toggle.addEventListener('click', flip); eye.addEventListener('click', flip)
    // the strip: a click or a drag goes to a call, and the arrow keys go from call to call
    const call = e => { const r = strip.getBoundingClientRect(); return Math.floor(clamp((e.clientX - r.left) / r.width, 0, .9999) * calls.length) }; let drag = false, held = false
    strip.addEventListener('pointerdown', e => { if (e.button) return; drag = true; held = !eye.paused || fresh; eye.pause(); hide(); strip.setPointerCapture(e.pointerId); seek(call(e), !held) })
    strip.addEventListener('pointermove', e => { const c = call(e); if (drag) { if (c !== at) seek(c, !held) } else if (e.pointerType === 'mouse') { const r = strip.getBoundingClientRect(); label({ getBoundingClientRect: () => ({ left: e.clientX, width: 0, top: r.top, bottom: r.bottom }) }, `Call ${c + 1}: ${D.tools[calls[c][0]]} ${calls[c][0] < 2 ? 'at ' : ''}${calls[c][6]}`) } })
    for (const v of ['pointerup', 'pointercancel']) strip.addEventListener(v, () => { if (drag) { drag = false; if (held) play() } }); strip.addEventListener('pointerleave', hide)
    strip.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -20, PageUp: 20 }[e.key], to = e.key === 'Home' ? 0 : e.key === 'End' ? calls.length - 1 : d ? Math.max(0, at) + d : null; if (to === null) return; e.preventDefault(); ended = true; eye.pause(); seek(to, true) })
    after(() => nearby([eye], '900px', () => unpack(eye, () => { if (!still) eye.preload = 'auto' })))
    new IntersectionObserver(e => { seen = e.at(-1).isIntersecting; if (seen && !still && !ended) play(); else if (!seen && !eye.paused) eye.pause() }, { threshold: .35 }).observe(eye)
    document.addEventListener('visibilitychange', () => { if (document.hidden) eye.pause(); else if (seen && !still && !ended && !fresh) play() })
    onStill.push(v => { if (v) idle(eye); else if (seen && !ended) play() })
  })

  // The example opens with a button, with a link into it, and when the browser finds a word inside
  start(() => {
    const box = $('#details'), more = $('#more'), less = $('#less'), text = $('span', more), closed = text.textContent, found = 'onbeforematch' in box
    const set = v => { v ? box.hidden = false : box.setAttribute('hidden', found ? 'until-found' : ''); more.setAttribute('aria-expanded', String(v)); text.textContent = v ? 'Close the example' : closed; more.classList.toggle('up', v) }
    const go = (el, how = 'start') => el.scrollIntoView({ block: how, behavior: calm ? 'auto' : 'smooth' })
    more.hidden = less.hidden = false; set(false)
    more.addEventListener('click', () => { const v = more.getAttribute('aria-expanded') !== 'true'; set(v); if (v) go(box) })
    less.addEventListener('click', () => { set(false); $('#example').scrollIntoView({ block: 'start', behavior: 'instant' }); more.focus({ preventScroll: true }) })
    box.addEventListener('beforematch', () => set(true))
    const hash = () => { let t = null; try { t = location.hash.length > 1 && $(location.hash) } catch {} if (t && box.contains(t)) { set(true); t.scrollIntoView({ behavior: 'instant' }) } }
    addEventListener('hashchange', hash); hash()
    let was = false; addEventListener('beforeprint', () => { was = more.getAttribute('aria-expanded') === 'true'; set(true) }); addEventListener('afterprint', () => { if (!was) set(false) })
  })

  // Before and after: the 2 between Game and Sim is the handle
  start(() => {
    const box = $('#cmp'), knob = $('#knob'), rest = JSON.parse($('#cmp-data').textContent); let x = parseFloat(box.style.getPropertyValue('--x')), sweep = 0
    const set = v => { x = clamp(v, 0, 100); box.style.setProperty('--x', x.toFixed(2) + '%'); knob.setAttribute('aria-valuenow', Math.round(x)); knob.setAttribute('aria-valuetext', `${Math.round(x)}% game, ${100 - Math.round(x)}% simulation`) }
    const stop = () => { cancelAnimationFrame(sweep); sweep = 0 }, from = e => { const r = box.getBoundingClientRect(); set((e.clientX - r.left) / r.width * 100) }
    box.addEventListener('pointerdown', e => { if (e.button) return; stop(); box.setPointerCapture(e.pointerId); from(e); if (e.pointerType === 'mouse') e.preventDefault(); knob.focus({ preventScroll: true }) })
    box.addEventListener('pointermove', e => { if (box.hasPointerCapture(e.pointerId)) from(e) })
    knob.addEventListener('keydown', e => { const d = { ArrowLeft: -3, ArrowDown: -3, ArrowRight: 3, ArrowUp: 3, PageDown: -15, PageUp: 15 }[e.key], to = e.key === 'Home' ? 0 : e.key === 'End' ? 100 : d ? x + d : null; if (to === null) return; e.preventDefault(); stop(); set(to) })
    const glide = (a, b, ms) => { const t0 = performance.now(), ease = u => u < .5 ? 4 * u ** 3 : 1 - (2 - 2 * u) ** 3 / 2; set(a); const tick = t => { const u = clamp((t - t0) / ms, 0, 1); set(a + (b - a) * ease(u)); if (u < 1) sweep = requestAnimationFrame(tick) }; sweep = requestAnimationFrame(tick) }
    const b = $$('#compare .chips button'); b.forEach(k => k.addEventListener('click', () => { press(b, k); $$('.pair', box).forEach(p => { p.hidden = p.dataset.k !== k.dataset.k }); stop(); const r = rest[k.dataset.k]; calm ? set(r) : glide(88, r, 950) }))
  })

  // The full run
  start(() => {
    const root = $('#run-box'), D = JSON.parse(root.dataset.film), film = $('#film'), clock = $('#clock'), toggle = $('#toggle'), cover = $('#cover'), full = $('#full'); let want = null
    new IntersectionObserver((e, o) => { if (e.some(x => x.isIntersecting)) { o.disconnect(); setTimeout(() => unpack(film), 60) } }, { rootMargin: '400px' }).observe(film)
    const time = t => { const c = D.clock; let i = c.findIndex(p => p[0] > t); if (i < 0) return c[c.length - 1][1]; if (!i) return c[0][1]; const [a, b] = [c[i - 1], c[i]]; return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]) }
    const draw = t => { const g = Math.floor(time(t)); clock.textContent = `${Math.floor(g / 60)}:${String(g % 60).padStart(2, '0')}` }
    const flip = () => { if (!film.paused) return film.pause(); unpack(film, () => film.play().catch(() => {})) }
    const label = () => { toggle.textContent = film.paused ? 'Play' : 'Pause'; cover.hidden = !film.paused || film.currentTime > 0 }
    film.controls = false; toggle.hidden = false; full.hidden = !(film.requestFullscreen || film.webkitEnterFullscreen); label()
    toggle.addEventListener('click', flip); cover.addEventListener('click', flip); film.addEventListener('click', () => { if (!film.controls) flip() }); full.addEventListener('click', () => { film.requestFullscreen ? film.requestFullscreen() : film.webkitEnterFullscreen() })
    ;['play', 'pause', 'ended', 'seeked'].forEach(e => film.addEventListener(e, label)); document.addEventListener('fullscreenchange', () => { film.controls = document.fullscreenElement === film })
    const seek = t => { draw(t); want = t; const put = () => { if (want === null) return; film.currentTime = want; want = null; film.play().catch(() => {}) }; unpack(film, () => { film.readyState >= 1 ? put() : (film.addEventListener('loadedmetadata', put, { once: true }), film.preload = 'metadata', film.load()) }) }
    film.addEventListener('timeupdate', () => { if (want === null) draw(film.currentTime) }); const smooth = () => { if (film.paused) return; if (want === null) draw(film.currentTime); requestAnimationFrame(smooth) }; film.addEventListener('play', () => requestAnimationFrame(smooth))
    $$('[data-t]', root).forEach(b => b.addEventListener('click', () => { seek(Math.max(0, +b.dataset.t - 1.6)); $('.screen', root).scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }) }))
  })

  start(() => { $$('.pole').forEach(b => { const show = () => label(b, b.dataset.tip); b.addEventListener('pointerenter', show); b.addEventListener('focus', show); b.addEventListener('click', show); b.addEventListener('pointerleave', hide); b.addEventListener('blur', hide) }) })

  // The impact rule of the paper, without its random part
  start(() => {
    const root = $('#knock'), G = JSON.parse(root.dataset.goods), cards = $$('.good', root), input = $('#speed'), out = $('#speed-out'), tries = $$('[data-v]', root), max = +input.max
    const loss = (g, v) => { const felt = v * g.g / 50, share = felt >= 1.25 ? .1 : felt >= 1 ? .05 : felt >= .75 ? .01 : 0; return Math.min(1, share * (1 + 9 * (100 - g.d) / 100)) }
    const set = v => {
      v = clamp(Math.round(v * 100) / 100, 0, max); input.value = v; out.textContent = v.toFixed(2) + '\u00a0m/s'; root.style.setProperty('--v', v / max); input.setAttribute('aria-valuetext', v.toFixed(2) + ' meters per second')
      cards.forEach((r, i) => { const g = G[i], l = loss(g, v), rest = 1 - l, gone = l > 0 && rest < .15 - 1e-9; r.classList.toggle('gone', gone); r.classList.toggle('hurt', l > 0); $('.left b', r).textContent = gone ? '$0' : usd(g.price * rest); $('.left span', r).textContent = gone ? 'Destroyed' : l ? `−${usd(g.price * l)}` : 'No loss' })
      tries.forEach(b => b.setAttribute('aria-pressed', String(Math.abs(b.dataset.v - v) < .005)))
    }
    input.addEventListener('input', () => set(+input.value)); tries.forEach(b => b.addEventListener('click', () => set(+b.dataset.v))); set(+input.value)
  })

  // The bar at the top, copying the citation
  start(() => {
    const bar = $('.bar'), links = $$('.bar nav a[href^="#"]'), parts = links.map(a => $(a.getAttribute('href'))); let last = null
    const mark = () => { bar.classList.toggle('lined', scrollY > 8); const y = innerHeight * .4; let n = -1; parts.forEach((p, i) => { if (p.getBoundingClientRect().top <= y) n = i }); if (n === last) return; last = n; links.forEach((a, i) => i === n ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')) }
    addEventListener('scroll', mark, { passive: true }); addEventListener('resize', mark); mark()
    const burger = $('#burger'), menu = v => { bar.classList.toggle('open', v); burger.setAttribute('aria-expanded', String(v)); burger.setAttribute('aria-label', v ? 'Close the menu' : 'Menu') }, open = () => bar.classList.contains('open')
    burger.hidden = false; burger.addEventListener('click', () => menu(!open())); links.forEach(a => a.addEventListener('click', () => menu(false)))
    document.addEventListener('click', e => { if (open() && !bar.contains(e.target)) menu(false) }); document.addEventListener('keydown', e => { if (e.key === 'Escape' && open()) { menu(false); burger.focus() } })
    $$('[data-copy]').forEach(copy => copy.addEventListener('click', async () => { const pre = $('#' + copy.dataset.copy); try { await navigator.clipboard.writeText(pre.textContent); copy.textContent = 'Copied' } catch { const r = document.createRange(); r.selectNodeContents(pre); const s = getSelection(); s.removeAllRanges(); s.addRange(r); copy.textContent = 'Selected' } setTimeout(() => { copy.textContent = 'Copy' }, 1800) }))
  })
})()
