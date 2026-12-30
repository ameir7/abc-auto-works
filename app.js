(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const menu = $('.menu'), nav = $('.nav');
  const setMenu = o => { nav.classList.toggle('open', o); menu.setAttribute('aria-expanded', o); menu.textContent = o ? 'Close' : 'Menu'; };
  menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menu.focus(); } });

  // Regular hours, in shop time. Minutes from midnight.
  const status = $('[data-status]');
  if (status) {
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

  // The written request stays in this tab only, so the thank-you page can show it.
  const KEY = 'abc-request';
  const save = v => { try { sessionStorage.setItem(KEY, v); } catch { window.name = KEY + v; } };
  const load = () => { try { return sessionStorage.getItem(KEY); } catch { return window.name.startsWith(KEY) ? window.name.slice(KEY.length) : null; } };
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
})();
