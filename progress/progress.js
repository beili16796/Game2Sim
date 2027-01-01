{
  const $ = id => document.getElementById(id), data = id => JSON.parse($(id).textContent), pics = data('pics'), facts = data('facts'), saved = data('saved')
  const items = new Map(saved.items.map(i => [i.number, i])), notes = new Map(saved.notes.map(c => [c.id, c])), seen = new Set(), sent = new Set()
  let kind = '', was = null, groups = []
  const show = () => { for (const li of document.querySelectorAll('.entry li')) li.hidden = !!kind && !li.dataset.pills.split(' ').includes(kind); for (const g of document.querySelectorAll('.entry')) g.hidden = !g.querySelector('li:not([hidden])') }
  const tick = () => { for (const t of document.querySelectorAll('time')) { const at = Date.parse(t.dateTime), s = board.ago(Date.now() - at); if (t.textContent !== s) t.textContent = s; if (!t.title) t.title = new Date(at).toLocaleString('en-US', { dateStyle: 'long', timeStyle: 'short' }) } }
  const mark = x => [(x.closest('li') && x.closest('li').querySelector('.is, b a') || {}).href, x.className, x.dataset.k, x.href].join() // so that the keyboard stays where it is after a redraw
  const put = (id, html) => { const on = document.activeElement, k = $(id).contains(on) && mark(on); $(id).innerHTML = html; const x = k && [...$(id).querySelectorAll('a, button')].find(x => mark(x) === k); if (x) x.focus({ preventScroll: true }) }
  const draw = () => {
    const all = board.parts({ items: [...items.values()], notes: [...notes.values()] }, facts, pics, seen, kind), now = all.html; groups = all.groups
    if (was) for (const id in now) if (now[id] !== was[id]) put(id, now[id]) // what has not changed is left alone, and the first time everything is in the page already
    was = now; show(); tick(); $('all').hidden = $('points').children.length < 13; later()
  }
  // Small copies come first, so that they are there soon. What is larger waits until the page has loaded: the pictures at the top again, for a screen that can show more, and new ones from where their authors put them
  const sharpen = img => { const had = img.getAttribute('src'), large = had.replace(/^small\//, 'shots/'); if (large === had) return; const i = new Image(); i.onload = () => { if (img.getAttribute('src') === had) img.src = large }; i.src = large }
  const later = () => {
    if (document.readyState !== 'complete') return
    for (const i of $('shots').querySelectorAll('img')) if (i.width * devicePixelRatio > 600) sharpen(i)
    for (const { url } of board.wanted(groups)) if (!sent.has(url)) { sent.add(url); const i = new Image(); i.onload = () => { seen.add(url); draw() }; i.src = url }
  }
  addEventListener('load', later)
  $('chips').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; kind = b.dataset.k; for (const x of $('chips').querySelectorAll('button')) x.setAttribute('aria-pressed', x === b); was.chips = ''; show() })
  $('all').addEventListener('click', () => { const on = $('feed').classList.toggle('every'); $('all').textContent = on ? 'Show less' : 'Show all'; $('all').setAttribute('aria-expanded', on); if (!on) $('feed').scrollIntoView() })
  // a click on a picture shows it large
  const big = $('big')
  document.addEventListener('click', e => {
    const a = e.target.closest('a.view'), img = a && a.querySelector('img'); if (!img || e.ctrlKey || e.metaKey || e.shiftKey) return
    e.preventDefault(); const li = a.closest('li'), of = li.closest('.entry') || li
    $('big-picture').innerHTML = `<img src="${board.esc(img.getAttribute('src'))}" alt="${board.esc(img.alt)}">`; sharpen($('big-picture').firstChild); $('big-game').textContent = (of.querySelector('h3') || of.querySelector('b')).textContent; $('big-part').textContent = li.querySelector('p').textContent
    $('big-by').innerHTML = (li.querySelector('.pic') || li.querySelector('.by .face')).outerHTML.replace(/^<a [^>]*>|<\/a>$/g, '') + `<span>${board.esc((li.querySelector('.name') || li.querySelector('.by > span')).textContent)}</span>`; $('big-link').href = a.href; big.showModal()
  })
  big.addEventListener('click', e => { if (e.target === big || e.target.closest('button')) big.close() })
  document.addEventListener('error', e => { if (e.target.matches && e.target.matches('.face img, .view img')) e.target.remove() }, true) // the letter under a face stays, and a picture leaves its gray box
  for (const i of document.querySelectorAll('.face img, .view img:not([loading])')) if (i.complete && !i.naturalWidth) i.remove() // those that were lost before this script ran
  draw()

  // The news from GitHub since the saved copy: when the page opens, and then again and again while somebody looks. One small request asks what has changed, and a second one brings the new comments if something has.
  // GitHub answers 60 an hour to everybody behind one address. The page spreads what is left over the hour, every minute at most, and keeps 20 for the next visitors. Without an answer it keeps what it has, and says from when it is.
  const f = $('fresh'), last = l => l.map(i => i.updated_at).sort().pop()
  const born = Date.now()
  let good = Date.parse(saved.at), tried = 0, wait = 6e5, behind = false, heard = saved.heard, around = ''
  const say = live => { f.classList.toggle('on', live); f.textContent = live ? 'Live from GitHub' : 'As of ' + new Date(good).toLocaleString('en-US', { month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).replace(' at ', ', ') }
  const ask = async (what, since, each) => {
    for (let n = 1; n < 20; n++) {
      const r = await fetch(`https://api.github.com/repos/primorLee/Game2Sim/${what}?state=all&sort=updated&direction=asc&per_page=100&since=${since}&page=${n}`, { signal: AbortSignal.timeout(3e4) })
      if (!r.ok) throw r
      const left = r.headers.get('x-ratelimit-remaining') - 20, over = r.headers.get('x-ratelimit-reset') * 1e3 - Date.now(); wait = left > 0 && over > 0 ? Math.min(6e5, Math.max(6e4, over / left)) : 6e5
      const got = await r.json(); got.forEach(each); if (got.length < 100) break
    }
  }
  const load = async () => {
    const start = tried = Date.now(); const r = board.rounds(facts.when, start); if (r !== around) put('rounds', around = r); if (start - good > 9e5) say(false)
    try {
      await ask('issues', last([...items.values()]), i => { const had = items.get(i.number); if (!had || had.updated_at !== i.updated_at) behind = true; items.set(i.number, { ...i, posted: board.posted(i, had) }) })
      if (behind) await ask('issues/comments', heard, c => { notes.set(c.id, board.note(c)); if (c.updated_at > heard) heard = c.updated_at })
      behind = false; good = start; draw(); say(true)
    } catch (e) { say(false); wait = e instanceof Response ? 6e5 : 6e4 } // GitHub says no: later. No network: again in a minute
  }
  const check = () => { if (document.hidden) return; tick(); if (Date.now() - tried > wait) load() }
  load(); setInterval(check, 15e3)
  // the pictures we save come with the page, so a tab that somebody comes back to after an hour loads it again, if it can be reached
  document.addEventListener('visibilitychange', () => { if (document.hidden || Date.now() - born < 36e5) check(); else fetch(location.href).then(r => r.ok ? location.reload() : check(), check) })
}
