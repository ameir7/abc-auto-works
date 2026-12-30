(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const menu = $('.menu'), nav = $('.nav');
  const setMenu = o => { nav.classList.toggle('open', o); menu.setAttribute('aria-expanded', o); menu.textContent = o ? 'Close' : 'Menu'; };
  menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menu.focus(); } });

  // Regular hours, in shop time. Minutes from midnight.
  for (const status of document.querySelectorAll('[data-status]')) {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date()).map(x => [x.type, x.value]));
    const m = +p.hour * 60 + +p.minute, close = p.weekday === 'Sun' ? 0 : p.weekday === 'Sat' ? 780 : 1020;
    if (close) status.textContent = m < 480 ? 'Opens today at 8:00 am' : m < close ? `Open today until ${close === 780 ? '1:00' : '5:00'} pm` : 'Closed for today. After-hours key drop at the front door.';
    else status.textContent = 'Sundays by appointment only';
  }

  const dlg = $('#lightbox');
  if (dlg) {
    const items = [...document.querySelectorAll('.gal button')]; let i = 0;
    const show = n => { i = (n + items.length) % items.length; const im = $('img', items[i]); $('img', dlg).src = im.dataset.full; $('img', dlg).alt = im.alt; $('p', dlg).textContent = $('span', items[i]).textContent; };
    items.forEach((b, n) => b.addEventListener('click', () => { show(n); dlg.showModal(); }));
    $('[data-prev]').onclick = () => show(i - 1); $('[data-next]').onclick = () => show(i + 1); $('[data-close]').onclick = () => dlg.close();
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(i - 1); if (e.key === 'ArrowRight') show(i + 1); });
  }

  // Symptom picker: click or arrow keys.
  const tabs = [...document.querySelectorAll('[role=tab]')];
  const pick = n => tabs.forEach((t, i) => { const on = i === n; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; $('#' + t.getAttribute('aria-controls')).hidden = !on; });
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => { pick(i); if (innerWidth <= 860) $('.pans').scrollIntoView({ block: 'nearest' }); });
    t.addEventListener('keydown', e => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); const n = (i + d + tabs.length) % tabs.length; pick(n); tabs[n].focus(); } });
  });

  // Google Analytics loads only when config.js holds a Measurement ID. Personal details are never sent.
  const ga = (window.ABC || {}).ga || '';
  const track = (n, p) => { if (window.gtag) gtag('event', n, p); };
  if (/^G-[A-Z0-9]+$/.test(ga)) {
    window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments); };
    const s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ga; document.head.append(s);
    gtag('js', new Date()); gtag('config', ga, { page_location: location.origin + location.pathname });
  }
  document.addEventListener('click', e => { const h = e.target.closest('a')?.getAttribute('href') || ''; if (h.startsWith('tel:')) track('click_call'); else if (h.startsWith('sms:')) track('click_text'); else if (h.includes('google.com/maps')) track('click_directions'); });

  // The written request passes to the thank-you page in this tab, then is cleared.
  const KEY = 'abc-request';
  const save = v => { window.name = KEY + v; };
  const load = () => { const v = window.name; if (!v.startsWith(KEY)) return null; window.name = ''; return v.slice(KEY.length); };
  const links = msg => { const q = encodeURIComponent(msg); return { sms: 'sms:+16178662826?&body=' + q, mail: 'mailto:info@abcautowork.com?subject=' + encodeURIComponent('Estimate request') + '&body=' + q }; };

  const form = $('#request');
  if (form) {
    const u = new URLSearchParams(location.search);
    if (u.get('vehicle')) $('#vehicle').value = u.get('vehicle');
    if (u.get('service')) [...$('#service').options].forEach(o => { if (o.text === u.get('service')) o.selected = true; });
    form.addEventListener('submit', e => {
      e.preventDefault(); let first;
      form.querySelectorAll('[required]').forEach(el => {
        const bad = !el.value.trim() || (el.type === 'tel' && el.value.replace(/\D/g, '').length < 10);
        el.setAttribute('aria-invalid', bad); $('#' + el.id + '-e').hidden = !bad; if (bad && !first) first = el;
      });
      if (first) return first.focus();
      const d = new FormData(form), L = ['Estimate request for ABC Auto Works'];
      for (const [k, l] of [['name', 'Name'], ['phone', 'Phone'], ['vehicle', 'Vehicle'], ['service', 'Service'], ['when', 'Preferred time'], ['note', 'Details']]) { const v = d.get(k).trim(); if (v) L.push(`${l}: ${v}`); }
      const msg = L.join('\n'), how = e.submitter?.value === 'mail' ? 'mail' : 'sms';
      save(msg); track('generate_lead', { method: how });
      const a = document.createElement('a'); a.href = links(msg)[how]; a.click();
      setTimeout(() => { location.href = './thank-you.html'; }, 700);
    });
  }

  const ready = $('#ready'), msg = ready && load();
  if (msg) {
    $('pre', ready).textContent = msg; $('#sms').href = links(msg).sms; $('#mail').href = links(msg).mail; ready.hidden = false;
    $('#copy').onclick = async e => {
      try { await navigator.clipboard.writeText(msg); e.target.textContent = 'Copied'; }
      catch { const r = document.createRange(); r.selectNodeContents($('pre', ready)); getSelection().removeAllRanges(); getSelection().addRange(r); e.target.textContent = 'Selected, press copy'; }
    };
  }

  // Links such as services.html#brakes open the matching row.
  const openHash = () => { let t; try { t = location.hash && $(location.hash); } catch {} if (t && t.tagName === 'DETAILS') { t.open = true; t.scrollIntoView(); } };
  addEventListener('hashchange', openHash); openHash();

  // Motion: staggered reveal, scroll-linked photos and review, buttons that lean toward the cursor.
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  document.documentElement.classList.add('js');
  const groups = document.querySelectorAll('[role=tablist], .offers, .wall, .lines, .story li, .split > :last-child:not(form):has(> details), .pair, .page-hero .ph-text, .visit .txt');
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  groups.forEach(g => { g.dataset.r = ''; [...g.children].forEach((c, i) => c.style.setProperty('--i', Math.min(i, 8))); io.observe(g); });

  const words = [];
  document.querySelectorAll('.fill p').forEach(p => { const w = p.textContent.split(' '); p.textContent = ''; w.forEach((x, i) => { const s = document.createElement('span'); s.textContent = x; p.append(s, i < w.length - 1 ? ' ' : ''); }); words.push([p, [...p.children]]); });
  const drift = [...document.querySelectorAll('[data-par]')].map(e => [e, +e.dataset.par, e]).concat([...document.querySelectorAll('.ph-pic img')].map(e => [e, -.08, e.parentElement]));
  let queued = false;
  const move = () => { queued = false; const h = innerHeight;
    for (const [e, k, box] of drift) { const r = box.getBoundingClientRect(), base = box === e ? r.top - (e._y || 0) : r.top; if (r.bottom < -200 || r.top > h + 200) continue; let y = (base + r.height / 2 - h / 2) * k; if (box !== e) y = Math.max(-r.height * .06, Math.min(r.height * .06, y)); if (innerWidth <= 860 && box === e) y = 0; e._y = y; e.style.transform = `translate3d(0,${y.toFixed(1)}px,0)`; }
    for (const [p, ws] of words) { const r = p.getBoundingClientRect(), t = (h * .88 - r.top) / (h * .5); ws.forEach((w, i) => { w.style.opacity = Math.max(.22, Math.min(1, (t * (ws.length + 6) - i) / 6)); }); } };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(move); } };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); move();

  if (matchMedia('(hover:hover)').matches) document.querySelectorAll('.btn').forEach(b => {
    b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; b.style.setProperty('--x', x + 'px'); b.style.setProperty('--y', y + 'px'); b.style.setProperty('--mx', ((x / r.width - .5) * 14).toFixed(1) + 'px'); b.style.setProperty('--my', ((y / r.height - .5) * 10).toFixed(1) + 'px'); });
    b.addEventListener('pointerleave', () => { b.style.setProperty('--mx', '0px'); b.style.setProperty('--my', '0px'); });
  });
})();
