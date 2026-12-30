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
    if (close) status.textContent = m < 480 ? 'Today, opens at 8:00 am' : m < close ? `Today until ${close === 780 ? '1:00' : '5:00'} pm` : 'Closed for today. After-hours key drop at the front door.';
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

  const form = $('#request');
  if (form) {
    const ready = $('#ready');
    form.addEventListener('submit', e => {
      e.preventDefault(); let first;
      form.querySelectorAll('[required]').forEach(el => {
        const bad = !el.value.trim() || (el.type === 'tel' && el.value.replace(/\D/g, '').length < 10);
        el.setAttribute('aria-invalid', bad); $('#' + el.id + '-e').hidden = !bad; if (bad && !first) first = el;
      });
      if (first) return first.focus();
      const d = new FormData(form), L = ['Appointment request for ABC Auto Works'];
      for (const [k, l] of [['name', 'Name'], ['phone', 'Phone'], ['vehicle', 'Vehicle'], ['service', 'Service'], ['when', 'Preferred time'], ['note', 'Details']]) { const v = d.get(k).trim(); if (v) L.push(`${l}: ${v}`); }
      const msg = L.join('\n'), q = encodeURIComponent(msg);
      $('pre', ready).textContent = msg;
      $('#sms').href = 'sms:+16178662826?&body=' + q;
      $('#mail').href = 'mailto:info@abcautowork.com?subject=' + encodeURIComponent('Appointment request: ' + d.get('vehicle')) + '&body=' + q;
      form.hidden = true; ready.hidden = false; ready.focus();
    });
    $('#edit').onclick = () => { ready.hidden = true; form.hidden = false; $('#name').focus(); };
    $('#copy').onclick = async e => {
      try { await navigator.clipboard.writeText($('pre', ready).textContent); e.target.textContent = 'Copied'; }
      catch { const r = document.createRange(); r.selectNodeContents($('pre', ready)); getSelection().removeAllRanges(); getSelection().addRange(r); e.target.textContent = 'Selected, press copy'; }
    };
  }
})();
