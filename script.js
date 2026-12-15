/* SESI Run — interações · by @riquelme.dev */
(() => {
  // ===== Calendário oficial (horário de Recife, UTC-3) =====
  const RUN_HOUR = 19, RUN_MIN = 30, RUN_DURATION_MIN = 120;
  const EVENTS = [
    { date: '2026-12-01', label: 'Corrida Sesi Run' },
    { date: '2026-12-15', label: 'Corrida Sesi Run' },
    { date: '2026-12-22', label: 'Sesi Run natalino', note: 'Todo mundo de camisa vermelha 🎅' },
    { date: '2026-12-28', label: 'Corrida Sesi Run' },
  ];
  const OFF_DAYS = ['2026-12-08']; // feriado: sem corrida

  const at = (iso) => new Date(`${iso}T${String(RUN_HOUR).padStart(2,'0')}:${String(RUN_MIN).padStart(2,'0')}:00-03:00`);
  const isoRecife = (d) => new Date(d.getTime() - 3 * 3600e3).toISOString().slice(0, 10);

  function nextRun(now = new Date()) {
    const endOf = (d) => new Date(d.getTime() + RUN_DURATION_MIN * 60e3);
    for (const ev of EVENTS) {
      const start = at(ev.date);
      if (endOf(start) > now) return { ...ev, start };
    }
    // depois do calendário: toda terça às 19h30
    let d = new Date(now.getTime());
    for (let i = 0; i < 14; i++) {
      const iso = isoRecife(d);
      const start = at(iso);
      const weekday = new Date(`${iso}T12:00:00-03:00`).getUTCDay();
      if (weekday === 2 && !OFF_DAYS.includes(iso) && endOf(start) > now) return { date: iso, label: 'Corrida Sesi Run', start };
      d = new Date(d.getTime() + 86400e3);
    }
    return null;
  }

  const $ = (id) => document.getElementById(id);
  const pad = (n) => String(n).padStart(2, '0');
  const dias = ['domingo','segunda','terça','quarta','quinta','sexta','sábado'];

  let current = nextRun();
  function paintNext() {
    if (!current) return;
    const [y, m, d] = current.date.split('-');
    const wd = dias[new Date(`${current.date}T12:00:00-03:00`).getUTCDay()];
    const today = isoRecife(new Date()) === current.date;
    $('nextLabel').textContent = current.label;
    $('nextDate').textContent = today ? `Hoje · ${RUN_HOUR}h${pad(RUN_MIN)}` : `${wd} ${d}/${m} · ${RUN_HOUR}h${pad(RUN_MIN)}`;
    const note = $('nextNote');
    if (current.note) { note.textContent = current.note; note.hidden = false; } else note.hidden = true;

    document.querySelectorAll('#calList .row').forEach((row) => {
      const iso = row.dataset.date;
      row.classList.toggle('is-past', at(iso).getTime() + RUN_DURATION_MIN * 60e3 < Date.now());
      row.classList.toggle('is-next', iso === current.date);
    });
  }

  function tick() {
    if (!current) return;
    const now = new Date();
    let diff = current.start - now;
    const live = diff <= 0;
    $('countdown').hidden = live;
    $('nextLive').hidden = !live;
    if (live) {
      if (now - current.start > RUN_DURATION_MIN * 60e3) { current = nextRun(now); paintNext(); }
      return;
    }
    const s = Math.floor(diff / 1000);
    $('cdD').textContent = pad(Math.floor(s / 86400));
    $('cdH').textContent = pad(Math.floor((s % 86400) / 3600));
    $('cdM').textContent = pad(Math.floor((s % 3600) / 60));
    $('cdS').textContent = pad(s % 60);
  }
  paintNext(); tick(); setInterval(tick, 1000);

  // ===== Salvar na agenda (.ics) =====
  $('addCal').addEventListener('click', () => {
    if (!current) return;
    const f = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const end = new Date(current.start.getTime() + RUN_DURATION_MIN * 60e3);
    const ics = [
      'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//SESI Run//PT-BR','BEGIN:VEVENT',
      `UID:${current.date}@sesirun`,`DTSTAMP:${f(new Date())}`,`DTSTART:${f(current.start)}`,`DTEND:${f(end)}`,
      `SUMMARY:🏁 ${current.label}`,
      `DESCRIPTION:Corrida, amizade e superação! ${current.note || ''}`,
      'LOCATION:Rua Ribeirão das Neves\\, 502 - em frente à Padaria Raquel\\, Ibura\\, Recife - PE',
      'BEGIN:VALARM','TRIGGER:-PT1H','ACTION:DISPLAY','DESCRIPTION:Corrida SESI Run em 1 hora!','END:VALARM',
      'END:VEVENT','END:VCALENDAR'
    ].join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    a.download = `sesi-run-${current.date}.ics`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });

  // ===== Topo sólido + dock mobile =====
  const top = $('topo'), dock = $('dock');
  const onScroll = () => {
    const y = window.scrollY;
    top.classList.toggle('is-solid', y > 40);
    const nearEnd = window.innerHeight + y > document.body.scrollHeight - 260;
    dock.classList.toggle('is-on', y > window.innerHeight * 0.7 && !nearEnd);
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // ===== Revelar ao rolar =====
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.reveal').forEach((el, i) => { el.style.transitionDelay = `${(i % 4) * 70}ms`; io.observe(el); });

  // pausa o vídeo do hero quando sai da tela (economiza bateria)
  const hv = document.querySelector('.hero__video');
  new IntersectionObserver(([e]) => { e.isIntersecting ? hv.play().catch(() => {}) : hv.pause(); }).observe(hv);

  $('year').textContent = new Date().getFullYear();
})();
