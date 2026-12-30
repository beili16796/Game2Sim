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
  const unpack = (v, then = () => {}) => {
    const name = v.dataset.film; if (v.hasAttribute('src')) return then()
    if (!here.has(name)) { waiting.set(name, () => unpack(v, then)); return }
    const box = document.getElementById('film-' + name), s = atob(box.textContent.trim()), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i)
    box.remove(); v.src = URL.createObjectURL(new Blob([b], { type: 'video/mp4' })); then()
  }

  // Silent loops play while they are on the screen. One button in the opening picture stops everything that moves.
  let still = calm
  start(() => {
    const films = $$('video.loop'), seen = new Set(), sync = v => { if (seen.has(v) && !still && document.visibilityState === 'visible') { v.preload = 'auto'; v.play().catch(() => {}) } else v.pause() }
    films.forEach(v => { v.controls = false; v.muted = true; v.addEventListener('click', () => { if (still) v.paused ? v.play().catch(() => {}) : v.pause() }) })
    const near = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { near.unobserve(e.target); unpack(e.target, () => sync(e.target)) } }), { rootMargin: '600px' })
    const on = new IntersectionObserver(l => l.forEach(e => { e.isIntersecting ? seen.add(e.target) : seen.delete(e.target); sync(e.target) }), { threshold: .15 })
    films.forEach(v => { near.observe(v); on.observe(v) })
    document.addEventListener('visibilitychange', () => films.forEach(sync))
    const b = $('#still'), set = v => { still = v; b.setAttribute('aria-pressed', String(v)); b.setAttribute('aria-label', v ? 'Play all moving pictures' : 'Pause all moving pictures'); document.documentElement.classList.toggle('still', v); films.forEach(sync) }
    b.hidden = false; b.addEventListener('click', () => set(!still)); set(still)
    // the columns of screenshots run on without a seam
    $$('.col').forEach(c => c.append(...[...c.children].map(i => { const k = i.cloneNode(); k.setAttribute('aria-hidden', 'true'); return k }))); $('.cols').classList.add('run')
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
      if (D.claim && !g.status) { const a = el('a', '', 'Claim a task in this game'); a.href = D.claim + '&title=' + encodeURIComponent('[Proposal] ' + g.name); words.append(a) }
      card.replaceChildren(pic, words); card.setAttribute('aria-label', g.name); card.hidden = false
      const r = b.getBoundingClientRect(), o = root.getBoundingClientRect(), w = card.offsetWidth; card.style.left = clamp(r.left - o.left + r.width / 2 - w / 2, 0, o.width - w) + 'px'; card.style.top = r.bottom - o.top + 12 + 'px'
    }
    games.forEach(b => { const name = D.cards[b.dataset.i].name; b.removeAttribute('title'); b.addEventListener('click', e => { e.stopPropagation(); b === open ? shut() : show(b) }); b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && b !== open) label(b, name) }); b.addEventListener('pointerleave', hide); b.addEventListener('focus', () => { if (b !== open && b.matches(':focus-visible')) label(b, name) }); b.addEventListener('blur', hide) })
    document.addEventListener('click', e => { if (open && !card.contains(e.target)) shut() }); document.addEventListener('keydown', e => { if (e.key === 'Escape') shut(true) })
    let wide = innerWidth; addEventListener('resize', () => { if (innerWidth !== wide) { wide = innerWidth; shut() } }) // a phone also reports a new height while it scrolls
    $$('.out img').forEach(i => { const name = i.title; i.removeAttribute('title'); for (const e of ['pointerenter', 'click']) i.addEventListener(e, () => label(i, name)); i.addEventListener('pointerleave', hide) })
    document.addEventListener('click', e => { if (!e.target.closest('.out img, .pole')) hide() }) // on a phone the name stays until the next tap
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
    const bar = $('.bar'), links = $$('.bar nav a'), parts = links.map(a => $(a.getAttribute('href'))); let last = null
    const mark = () => { bar.classList.toggle('lined', scrollY > 8); const y = innerHeight * .4; let n = -1; parts.forEach((p, i) => { if (p.getBoundingClientRect().top <= y) n = i }); if (n === last) return; last = n; links.forEach((a, i) => i === n ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')) }
    addEventListener('scroll', mark, { passive: true }); addEventListener('resize', mark); mark()
    const burger = $('#burger'), menu = v => { bar.classList.toggle('open', v); burger.setAttribute('aria-expanded', String(v)); burger.setAttribute('aria-label', v ? 'Close the menu' : 'Menu') }, open = () => bar.classList.contains('open')
    burger.hidden = false; burger.addEventListener('click', () => menu(!open())); links.forEach(a => a.addEventListener('click', () => menu(false)))
    document.addEventListener('click', e => { if (open() && !bar.contains(e.target)) menu(false) }); document.addEventListener('keydown', e => { if (e.key === 'Escape' && open()) { menu(false); burger.focus() } })
    const copy = $('#copy'); copy.addEventListener('click', async () => { const pre = $('#bib'); try { await navigator.clipboard.writeText(pre.textContent); copy.textContent = 'Copied' } catch { const r = document.createRange(); r.selectNodeContents(pre); const s = getSelection(); s.removeAllRanges(); s.addRange(r); copy.textContent = 'Selected' } setTimeout(() => { copy.textContent = 'Copy' }, 1800) })
  })
})()
