/* CentroFisio · interações */
(() => {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const WA_NUMBER = '5561991727640';

  /* ---------- Abertura ---------- */
  const loader = $('.loader');
  const start = performance.now();
  const ready = () => {
    const wait = Math.max(0, (reduce ? 200 : 1500) - (performance.now() - start));
    setTimeout(() => { loader.classList.add('is-done'); document.body.classList.add('is-ready'); }, wait);
  };
  if (document.readyState === 'complete') ready(); else addEventListener('load', ready);
  setTimeout(ready, 2600); // segurança caso alguma imagem demore

  $('#year').textContent = new Date().getFullYear();

  /* ---------- Header + menu ---------- */
  const nav = $('#nav');
  const burger = $('.burger');
  const menu = $('#menu');
  const setMenu = (open) => {
    burger.setAttribute('aria-expanded', open);
    menu.classList.toggle('is-open', open);
    menu.setAttribute('aria-hidden', !open);
    document.body.classList.toggle('is-locked', open);
  };
  burger.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
  $$('a, button', menu).forEach(el => el.addEventListener('click', () => setMenu(false)));

  /* ---------- Reveal ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: .14, rootMargin: '0px 0px -6% 0px' });
  $$('.rv').forEach(el => io.observe(el));

  /* ---------- Coluna de progresso ---------- */
  const sections = $$('[data-spine]');
  const spine = $('.spine');
  sections.forEach(s => {
    const a = document.createElement('a');
    a.href = '#' + s.id; a.dataset.label = s.dataset.spine; a.setAttribute('aria-label', s.dataset.spine);
    spine.appendChild(a);
  });
  const dots = $$('a', spine);

  /* ---------- Scroll único ---------- */
  let lastY = scrollY, scrollVel = 0;
  const scrub = $('#scrub');
  const onScroll = () => {
    const y = scrollY;
    scrollVel = y - lastY; lastY = y;
    nav.classList.toggle('is-scrolled', y > 30);

    let idx = 0;
    sections.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * .5) idx = i; });
    dots.forEach((d, i) => { d.classList.toggle('is-past', i < idx); d.classList.toggle('is-current', i === idx); });

    if (scrub && words.length) {
      const r = scrub.getBoundingClientRect();
      const p = clamp((innerHeight * .88 - r.top) / (r.height + innerHeight * .3), 0, 1);
      const n = Math.round(p * words.length);
      words.forEach((w, i) => w.classList.toggle('on', i < n));
    }
  };

  /* ---------- Texto do propósito: palavra a palavra ---------- */
  const words = [];
  if (scrub) {
    const wrapWords = (node, isKey) => {
      const frag = document.createDocumentFragment();
      node.textContent.split(/(\s+)/).forEach(part => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
        const s = document.createElement('span');
        s.className = 'w' + (isKey ? ' key' : ''); s.textContent = part;
        words.push(s); frag.appendChild(s);
      });
      return frag;
    };
    [...scrub.childNodes].forEach(n => {
      if (n.nodeType === 3) scrub.replaceChild(wrapWords(n, false), n);
      else if (n.nodeType === 1) scrub.replaceChild(wrapWords(n, true), n);
    });
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* ---------- Fio de prumo (pêndulo com física) ---------- */
  const cv = $('#plumb');
  const stage = $('#heroStage');
  if (cv) {
    const ctx = cv.getContext('2d');
    const readout = $('#readout'), degEl = $('#deg'), statusEl = $('#degStatus');
    let W = 0, H = 0, L = 0, th = .34, om = 0, running = true, prev = performance.now();
    let px = null, py = null, pvx = 0, dragging = false;
    const K = 7.5, C = .42;

    const size = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      const r = cv.getBoundingClientRect();
      W = r.width; H = r.height; L = H * .74;
      cv.width = W * dpr; cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size(); addEventListener('resize', size);

    const local = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.addEventListener('pointermove', (e) => {
      const [x, y] = local(e);
      if (px !== null) pvx = x - px;
      px = x; py = y;
      const ax = W / 2;
      const lineX = ax + Math.tan(th) * y;
      if (dragging) {
        th = clamp(Math.atan2(x - ax, Math.max(y, 40)), -.7, .7); om = 0;
      } else if (y > 0 && y < L + 30 && Math.abs(x - lineX) < 42) {
        om += pvx * .012;
      }
    });
    cv.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') { dragging = true; } else { om += (Math.random() > .5 ? 1 : -1) * 1.2; } });
    addEventListener('pointerup', () => { dragging = false; });
    cv.addEventListener('pointerleave', () => { px = null; dragging = false; });
    addEventListener('scroll', () => { om += clamp(scrollVel, -40, 40) * .0025; }, { passive: true });

    const drawBob = (x, y, a) => {
      ctx.save(); ctx.translate(x, y); ctx.rotate(-a);
      ctx.shadowColor = 'rgba(11,42,41,.45)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 8;
      const g = ctx.createLinearGradient(-12, 0, 12, 0);
      g.addColorStop(0, '#9DBA2A'); g.addColorStop(.5, '#D3EB6A'); g.addColorStop(1, '#8FAA22');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-6, 0); ctx.lineTo(6, 0); ctx.lineTo(13, 12); ctx.lineTo(0, 40); ctx.lineTo(-13, 12); ctx.closePath();
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = 'rgba(11,42,41,.55)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.restore();
    };

    const labels = [['C1', .1], ['C7', .3], ['T12', .58], ['L5', .82], ['S1', .96]];
    const frame = (t) => {
      const dt = Math.min(.033, (t - prev) / 1000); prev = t;
      if (!dragging) {
        om += (-K * Math.sin(th) - C * om) * dt;
        th += om * dt;
        th = clamp(th, -.75, .75);
      }
      ctx.clearRect(0, 0, W, H);
      const ax = W / 2;
      // linha de referência (eixo ideal)
      ctx.save();
      ctx.setLineDash([3, 7]); ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(ax, 0); ctx.lineTo(ax, H); ctx.stroke(); ctx.restore();
      // marcas vertebrais
      if (W > 360) {
        ctx.font = '600 12px "Schibsted Grotesk", sans-serif'; ctx.fillStyle = 'rgba(255,255,255,.8)';
        labels.forEach(([txt, f]) => {
          const y = L * f + 0;
          ctx.fillRect(ax - 5, y, 10, 1);
          ctx.fillText(txt, ax + 10, y + 4);
        });
      }
      // fio
      const bx = ax + Math.sin(th) * L, by = Math.cos(th) * L;
      ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(ax, 0); ctx.lineTo(bx, by); ctx.stroke();
      // suporte
      ctx.fillStyle = '#B7D63B'; ctx.beginPath(); ctx.arc(ax, 3, 6, 0, Math.PI * 2); ctx.fill();
      drawBob(bx, by, th);

      const deg = Math.abs(th * 180 / Math.PI);
      degEl.textContent = deg.toFixed(1).replace('.', ',') + '°';
      const aligned = deg < .4 && Math.abs(om) < .02;
      readout.classList.toggle('is-aligned', aligned);
      statusEl.textContent = aligned ? 'Alinhado' : 'Em ajuste';
      if (running) requestAnimationFrame(frame);
    };
    new IntersectionObserver(([e]) => {
      const was = running; running = e.isIntersecting;
      if (running && !was) { prev = performance.now(); requestAnimationFrame(frame); }
    }).observe(stage);
    requestAnimationFrame(frame);
  }

  /* ---------- Quanto pesa a sua cabeça ---------- */
  const tilt = $('#tilt');
  if (tilt) {
    const NS = 'http://www.w3.org/2000/svg';
    const cerv = $('#cervical'), thor = $('#thoracic'), head = $('#head'), arc = $('#arc'), load = $('#load'), phone = $('#phone');
    const kgEl = $('#kg'), kgLabel = $('#kgLabel'), degBadge = $('#degBadge');
    const mk = (parent, fill) => {
      const r = document.createElementNS(NS, 'rect');
      r.setAttribute('x', -15); r.setAttribute('y', -6); r.setAttribute('width', 30); r.setAttribute('height', 11); r.setAttribute('rx', 5.5);
      r.setAttribute('fill', fill); parent.appendChild(r); return r;
    };
    for (let i = 0; i < 9; i++) { const r = mk(thor, '#6E9A72'); r.setAttribute('transform', `translate(200 ${318 + i * 16})`); r.setAttribute('opacity', .55 + i * .03); }
    const verts = Array.from({ length: 7 }, () => mk(cerv, '#0F7A70'));
    const pts = [[0, 5], [15, 12], [30, 18], [45, 22], [60, 27]];
    const kgFor = (d) => {
      for (let i = 1; i < pts.length; i++) {
        if (d <= pts[i][0]) { const [a0, k0] = pts[i - 1], [a1, k1] = pts[i]; return k0 + (k1 - k0) * (d - a0) / (a1 - a0); }
      }
      return 27;
    };
    const mix = (a, b, t) => {
      const h = (c) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
      const A = h(a), B = h(b);
      return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`;
    };
    const labelFor = (d) =>
      d < 6 ? 'Postura neutra: o peso natural da cabeça.' :
      d < 22 ? 'Olhar rápido no celular. A musculatura já trabalha mais.' :
      d < 38 ? 'Horas no notebook: a carga mais do que triplica.' :
      d < 52 ? 'Pescoço de texto: tensão constante na nuca e nos ombros.' :
      'Como carregar uma criança de 8 anos apoiada no pescoço.';

    const draw = (d) => {
      const rad = d * Math.PI / 180;
      let x = 200, y = 306;
      const seg = 15.5;
      const col = mix('#0F7A70', '#C2703D', clamp((d - 10) / 45, 0, 1));
      verts.forEach((v, i) => {
        const a = rad * (i + 1) / 7;
        x += Math.sin(a) * seg; y -= Math.cos(a) * seg;
        v.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(a * 180 / Math.PI).toFixed(1)})`);
        v.setAttribute('fill', col);
      });
      const hx = x + Math.sin(rad) * 58, hy = y - Math.cos(rad) * 58;
      head.setAttribute('transform', `translate(${hx.toFixed(1)} ${hy.toFixed(1)}) rotate(${d})`);
      const R = 84, ex = 200 + Math.sin(rad) * R, ey = 306 - Math.cos(rad) * R;
      arc.setAttribute('d', d < .5 ? '' : `M200 ${306 - R} A${R} ${R} 0 0 1 ${ex.toFixed(1)} ${ey.toFixed(1)}`);
      const kg = kgFor(d);
      load.setAttribute('x1', hx); load.setAttribute('y1', hy + 10);
      load.setAttribute('x2', hx); load.setAttribute('y2', hy + 10 + kg * 4.2);
      load.setAttribute('opacity', clamp(d / 8, 0, 1));
      phone.setAttribute('opacity', clamp((d - 8) / 18, 0, 1));
      phone.setAttribute('transform', `translate(${(hx + 64).toFixed(1)} ${(hy + 96).toFixed(1)}) rotate(${-30 + d * .4})`);
      kgEl.textContent = Math.round(kg);
      kgEl.style.color = col;
      kgLabel.textContent = labelFor(d);
      degBadge.textContent = Math.round(d) + '°';
      tilt.style.setProperty('--p', (d / 60 * 100) + '%');
    };
    tilt.addEventListener('input', () => draw(+tilt.value));
    draw(0);

    // demonstração automática ao entrar na tela
    let demoed = false, touched = false;
    tilt.addEventListener('pointerdown', () => { touched = true; });
    new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || demoed || reduce) return;
      demoed = true;
      const t0 = performance.now(), dur = 2600;
      const run = (t) => {
        if (touched) return;
        const p = clamp((t - t0) / dur, 0, 1);
        const v = Math.sin(p * Math.PI) * 45 * (p < .5 ? 1 : 1) ;
        const val = p < 1 ? v : 0;
        tilt.value = Math.round(p > .5 ? Math.max(val, 0) : val);
        draw(+tilt.value);
        if (p < 1) requestAnimationFrame(run);
      };
      setTimeout(() => requestAnimationFrame(run), 500);
    }, { threshold: .5 }).observe($('.weight__figure'));
  }

  /* ---------- Especialidades: acordeão + imagem no cursor ---------- */
  const rows = $$('.vrow');
  rows.forEach(row => {
    const btn = $('.vrow__head', row);
    btn.addEventListener('click', () => {
      const open = !row.classList.contains('is-open');
      rows.forEach(r => { r.classList.remove('is-open'); $('.vrow__head', r).setAttribute('aria-expanded', 'false'); });
      if (open) { row.classList.add('is-open'); btn.setAttribute('aria-expanded', 'true'); }
      cursorBox.classList.remove('is-on');
    });
  });
  const cursorBox = $('.cursor-img');
  const cursorImg = $('img', cursorBox);
  if (matchMedia('(hover:hover)').matches) {
    let tx = 0, ty = 0, cx = 0, cy = 0, anim = false;
    const follow = () => {
      cx += (tx - cx) * .16; cy += (ty - cy) * .16;
      cursorBox.style.transform = `translate3d(${cx}px,${cy}px,0)`;
      if (Math.abs(tx - cx) > .3 || Math.abs(ty - cy) > .3) requestAnimationFrame(follow); else anim = false;
    };
    rows.forEach(row => {
      const head = $('.vrow__head', row);
      head.addEventListener('mouseenter', (e) => {
        if (row.classList.contains('is-open')) return;
        cursorImg.src = row.dataset.img;
        cx = tx = e.clientX + 40; cy = ty = e.clientY;
        cursorBox.classList.add('is-on');
      });
      head.addEventListener('mousemove', (e) => {
        tx = e.clientX + 40; ty = e.clientY;
        if (!anim) { anim = true; requestAnimationFrame(follow); }
      });
      head.addEventListener('mouseleave', () => cursorBox.classList.remove('is-on'));
    });
  }

  /* ---------- Convênios ---------- */
  const PLANS = ['Amil', 'ANASPS', 'Assefaz', 'BRB', 'Cassi', 'Life Empresarial', 'MedSênior', 'PF Saúde', 'Postal Saúde', 'Prevent Senior', 'Serpro', 'STJ', 'Plas/JMU (STM)', 'Proasa', 'Pró-Saúde Câmara', 'TJDFT', 'TRF', 'Saúde Caixa', 'Saúde Petrobras', 'SIS', 'STF', 'TRE', 'TRT', 'TST', 'Sesc', 'Bacen', 'Care Plus', 'Casec', 'Conab', 'E-Vida', 'NotreDame', 'Omint', 'Plan-Assiste'];
  const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const cloud = $('#planCloud');
  const input = $('#planInput');
  const result = $('#planResult');
  PLANS.forEach((p, i) => {
    const li = document.createElement('li'); li.textContent = p; li.dataset.k = norm(p);
    li.style.transitionDelay = (i * 22) + 'ms'; cloud.appendChild(li);
  });
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { cloud.classList.add('in'); o.disconnect(); setTimeout(() => $$('li', cloud).forEach(li => li.style.transitionDelay = '0ms'), 1400); } }, { threshold: .2 }).observe(cloud);
  const esc = (s) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  input.addEventListener('input', () => {
    const q = norm(input.value);
    const items = $$('li', cloud);
    if (q.length < 2) {
      cloud.classList.remove('is-filtering'); items.forEach(li => li.classList.remove('is-hit')); result.innerHTML = ''; return;
    }
    const hits = items.filter(li => li.dataset.k.includes(q));
    cloud.classList.add('is-filtering');
    items.forEach(li => li.classList.toggle('is-hit', hits.includes(li)));
    if (hits.length) {
      const names = hits.slice(0, 4).map(h => `<strong>${esc(h.textContent)}</strong>`).join(', ');
      result.innerHTML = `<span class="ok"><svg><use href="#i-check"/></svg></span><span>Atendemos ${names}${hits.length > 4 ? ' e outros' : ''}. Consulte a cobertura para a especialidade desejada.</span>`;
    } else {
      result.innerHTML = `<span class="no">?</span><span>Não encontramos “${esc(input.value.trim())}” na lista. <button type="button" class="js-open-form">Fale com a gente</button> e verificamos o seu plano.</span>`;
    }
  });
  const fPlano = $('#fPlano');
  [...PLANS, 'Outro convênio'].forEach(p => { const o = document.createElement('option'); o.value = p; o.textContent = p; fPlano.appendChild(o); });

  /* ---------- Depoimentos ---------- */
  const quotes = $$('.quote');
  const vbtns = $$('#voiceList button');
  const vlist = $('#voiceList');
  let vi = 0, vtimer;
  const DUR = 7000;
  vlist.style.setProperty('--dur', DUR / 1000 + 's');
  const showQuote = (i) => {
    vi = (i + quotes.length) % quotes.length;
    quotes.forEach((q, k) => q.classList.toggle('is-active', k === vi));
    vbtns.forEach((b, k) => {
      b.classList.toggle('is-active', k === vi);
      const bar = $('i', b); bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = '';
    });
    clearTimeout(vtimer); vtimer = setTimeout(() => showQuote(vi + 1), DUR);
  };
  vbtns.forEach((b, i) => b.addEventListener('click', () => showQuote(i)));
  const vstage = $('#voiceStage');
  vstage.addEventListener('mouseenter', () => { clearTimeout(vtimer); vlist.classList.add('is-paused'); });
  vstage.addEventListener('mouseleave', () => { vlist.classList.remove('is-paused'); showQuote(vi); });
  new IntersectionObserver(([e]) => { if (e.isIntersecting) showQuote(vi); else clearTimeout(vtimer); }, { threshold: .3 }).observe(vstage);

  /* ---------- Checklist da primeira sessão ---------- */
  const checks = $$('#checklist input');
  const prepBar = $('#prepBar'), prepStatus = $('#prepStatus');
  const updPrep = () => {
    const n = checks.filter(c => c.checked).length;
    prepBar.style.width = (n / checks.length * 100) + '%';
    prepStatus.textContent = n === checks.length ? 'Tudo pronto! Agora é só agendar.' : `${n} de ${checks.length} itens prontos`;
    prepStatus.classList.toggle('done', n === checks.length);
    try { sessionStorage.setItem('cf-prep', JSON.stringify(checks.map(c => c.checked))); } catch (e) {}
  };
  try { const saved = JSON.parse(sessionStorage.getItem('cf-prep') || '[]'); checks.forEach((c, i) => c.checked = !!saved[i]); } catch (e) {}
  checks.forEach(c => c.addEventListener('change', updPrep));
  updPrep();

  /* ---------- Aberto agora? (horário de Brasília) ---------- */
  const openStatus = $('#openStatus'), openText = $('#openText');
  const updOpen = () => {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(new Date());
    const get = (t) => parts.find(p => p.type === t)?.value;
    const wd = get('weekday'); const h = (+get('hour')) % 24 + (+get('minute')) / 60;
    const weekday = !['Sat', 'Sun'].includes(wd);
    const open = weekday && h >= 8 && h < 18;
    openStatus.classList.toggle('is-open', open);
    if (open) openText.textContent = `Aberto agora · fecha às 18h`;
    else if (weekday && h < 8) openText.textContent = 'Fechado agora · abrimos hoje às 8h';
    else if (wd === 'Fri' || wd === 'Sat' || wd === 'Sun') openText.textContent = 'Fechado agora · abrimos segunda às 8h';
    else openText.textContent = 'Fechado agora · abrimos amanhã às 8h';
  };
  updOpen(); setInterval(updOpen, 60000);

  /* =========================================================
     Pop-up de qualificação → WhatsApp
     ========================================================= */
  const modal = $('#modal');
  const form = $('#leadForm');
  const steps = $$('.step', form);
  const prevBtn = $('#prevBtn'), nextBtn = $('#nextBtn'), formNav = $('.form__nav');
  const err = $('#formErr');
  const success = $('#success');
  const msteps = $$('#msteps li');
  const mbar = $('#mbar');
  const fNome = $('#fNome'), fWhats = $('#fWhats');
  const planField = $('#planField');
  let cur = 0, lastFocus = null, waURL = '#';

  const goStep = (i) => {
    cur = i;
    steps.forEach((s, k) => s.classList.toggle('is-active', k === i));
    msteps.forEach((s, k) => { s.classList.toggle('is-on', k === i); s.classList.toggle('is-done', k < i); });
    mbar.style.width = ((i + 1) / steps.length * 100) + '%';
    formNav.classList.toggle('has-prev', i > 0);
    nextBtn.innerHTML = i === steps.length - 1
      ? '<svg aria-hidden="true"><use href="#i-wa"/></svg> Enviar e abrir WhatsApp'
      : 'Continuar <svg aria-hidden="true"><use href="#i-arrow"/></svg>';
    err.textContent = '';
    const first = $('input:not([type=radio]), input[type=radio]', steps[i]);
    if (first && modal.classList.contains('is-open') && matchMedia('(hover:hover)').matches) setTimeout(() => first.focus({ preventScroll: true }), 60);
  };

  const openModal = (service) => {
    lastFocus = document.activeElement;
    if (service) { const r = $(`input[name="servico"][value="${CSS.escape(service)}"]`, form); if (r) r.checked = true; }
    success.hidden = true; form.hidden = false;
    modal.classList.add('is-open'); modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('is-locked');
    goStep(0);
    setTimeout(() => { if (matchMedia('(hover:hover)').matches) fNome.focus({ preventScroll: true }); }, 350);
  };
  const closeModal = () => {
    modal.classList.remove('is-open'); modal.setAttribute('aria-hidden', 'true');
    if (!menu.classList.contains('is-open')) document.body.classList.remove('is-locked');
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  };
  document.addEventListener('click', (e) => {
    const t = e.target.closest('.js-open-form');
    if (t) { e.preventDefault(); openModal(t.dataset.service); }
  });
  $$('[data-close]', modal).forEach(el => el.addEventListener('click', closeModal));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('is-open')) closeModal();
    if (e.key === 'Escape' && menu.classList.contains('is-open')) setMenu(false);
    if (e.key === 'Enter' && modal.classList.contains('is-open') && e.target.matches('#fNome, #fWhats, select')) { e.preventDefault(); nextBtn.click(); }
  });

  // máscara de telefone
  fWhats.addEventListener('input', () => {
    let d = fWhats.value.replace(/\D/g, '').slice(0, 11);
    if (d.length > 10) d = d.replace(/(\d{2})(\d{5})(\d{0,4})/, '($1) $2-$3');
    else if (d.length > 6) d = d.replace(/(\d{2})(\d{4})(\d{0,4})/, '($1) $2-$3');
    else if (d.length > 2) d = d.replace(/(\d{2})(\d{0,5})/, '($1) $2');
    else if (d.length) d = '(' + d;
    fWhats.value = d;
  });

  // convênio: mostrar seleção só se escolher "Convênio"
  $$('input[name="tipo"]', form).forEach(r => r.addEventListener('change', () => { planField.hidden = r.value !== 'Convênio' || !r.checked; }));

  // avança automaticamente nas etapas de escolha única (exceto quando há duas perguntas)
  $$('input[name="servico"]', form).forEach(r => r.addEventListener('change', () => setTimeout(() => { if (cur === 1) nextBtn.click(); }, 280)));

  const val = (n) => (form.elements[n] && form.elements[n].value) || '';
  const fail = (msg, el) => {
    err.textContent = msg;
    const tgt = el || steps[cur];
    tgt.classList.remove('shake'); void tgt.offsetWidth; tgt.classList.add('shake');
    return false;
  };
  const validate = () => {
    $$('.field', steps[cur]).forEach(f => f.classList.remove('is-error'));
    if (cur === 0) {
      if (fNome.value.trim().length < 3) { fNome.closest('.field').classList.add('is-error'); return fail('Informe o seu nome.', fNome.closest('.field')); }
      if (fWhats.value.replace(/\D/g, '').length < 10) { fWhats.closest('.field').classList.add('is-error'); return fail('Informe um WhatsApp válido com DDD.', fWhats.closest('.field')); }
    }
    if (cur === 1 && !val('servico')) return fail('Escolha uma especialidade, ou “Ainda não sei”.');
    if (cur === 2) {
      if (!val('objetivo')) return fail('Conte o que traz você até nós.');
      if (!val('tempo')) return fail('Informe há quanto tempo.');
    }
    if (cur === 3) {
      if (!val('tipo')) return fail('Escolha convênio ou particular.');
      if (val('tipo') === 'Convênio' && !val('plano')) { planField.classList.add('is-error'); return fail('Selecione o seu convênio.', planField); }
      if (!val('periodo')) return fail('Escolha o melhor período.');
    }
    return true;
  };

  prevBtn.addEventListener('click', () => { if (cur > 0) goStep(cur - 1); });
  nextBtn.addEventListener('click', () => {
    if (!validate()) return;
    if (cur < steps.length - 1) { goStep(cur + 1); return; }
    finish();
  });

  const finish = () => {
    const nome = fNome.value.trim();
    const atendimento = val('tipo') === 'Convênio' ? `Convênio (${val('plano')})` : 'Particular';
    const msg =
`Olá, CentroFisio! Vim pelo site e gostaria de agendar uma avaliação.

• Nome: ${nome}
• WhatsApp: ${fWhats.value}
• Especialidade: ${val('servico')}
• Objetivo: ${val('objetivo')}
• Há quanto tempo: ${val('tempo')}
• Atendimento: ${atendimento}
• Melhor período: ${val('periodo')}`;
    waURL = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(msg)}`;
    $('#waAgain').href = waURL;
    $('#okName').textContent = nome.split(' ')[0];
    form.hidden = true;
    success.hidden = false;
    msteps.forEach(s => { s.classList.remove('is-on'); s.classList.add('is-done'); });
    mbar.style.width = '100%';
    $('.modal__panel').scrollTop = 0;
    window.open(waURL, '_blank', 'noopener');
  };

  $('#redo').addEventListener('click', () => {
    form.reset();
    planField.hidden = true;
    $$('.field', form).forEach(f => f.classList.remove('is-error'));
    success.hidden = true; form.hidden = false;
    goStep(0);
    if (matchMedia('(hover:hover)').matches) fNome.focus({ preventScroll: true });
  });
})();
