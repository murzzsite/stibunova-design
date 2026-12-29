(() => {
  // ===== CONFIG =====
  const LEAD_ENDPOINT = 'https://lead-relay.leestygpt.workers.dev/lead/JJT9KG9HYU';

  // ===== UTILS =====
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // Sticky header
  const header = document.getElementById('header');
  const onScroll = () => header?.classList.toggle('scrolled', window.scrollY > 8);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Burger
  const burger = document.getElementById('burger');
  const nav = document.getElementById('nav');
  burger?.addEventListener('click', () => {
    burger.classList.toggle('is-open');
    nav.classList.toggle('is-open');
  });
  nav?.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
    burger.classList.remove('is-open');
    nav.classList.remove('is-open');
  }));

  // Phone mask
  document.querySelectorAll('input[type="tel"]').forEach(input => {
    input.addEventListener('input', e => {
      let v = e.target.value.replace(/\D/g, '');
      if (v.startsWith('8')) v = '7' + v.slice(1);
      if (!v.startsWith('7')) v = '7' + v;
      v = v.slice(0, 11);
      let out = '+7';
      if (v.length > 1) out += ' (' + v.slice(1, 4);
      if (v.length >= 4) out += ') ' + v.slice(4, 7);
      if (v.length >= 7) out += '-' + v.slice(7, 9);
      if (v.length >= 9) out += '-' + v.slice(9, 11);
      e.target.value = out;
    });
  });

  const options = [...document.querySelectorAll('#plan-options button')];
  const note = document.querySelector('#plan-note');
  const next = document.querySelector('#plan-next');
  const notes = [note.textContent,
    'Отметьте путь от входной двери до места, где оставляете обувь, сумку, коляску или велосипед. Откройте на плане двери шкафа. Не перекрывают ли они проход к ванной или в комнату?',
    'Сначала расставьте кровать, рабочий стол и диван. Отметьте места, где вы обычно читаете, работаете и заряжаете телефон. Проверьте, не окажется ли нужная розетка за изголовьем или спинкой дивана.'];
  const titles = ['Обсудить кухню с Викторией ↓','Обсудить хранение с Викторией ↓','Обсудить мебель и свет с Викторией ↓'];
  let choice=0, lastDraft='';
  options.forEach((button,i)=>button.addEventListener('click',()=>{
    choice=i;
    options.forEach((item,j)=>item.setAttribute('aria-pressed',String(j===i)));
    note.textContent=notes[i];
    next.textContent=titles[i];
  }));
  next.addEventListener('click',()=>{
    const field=document.querySelector('#leadForm textarea[name="comment"]');
    if (!field || (field.value.trim() && field.value!==lastDraft)) return;
    lastDraft='Хочу обсудить планировку квартиры. Меня интересует тема «'+options[choice].textContent+'».';
    field.value=lastDraft;
  });
  function buildingSource(search) {
    const codes=new URLSearchParams(search).getAll('utm_content');
    if(codes.length !== 1) return '';
    return new Map([['buninskie7','Бунинские кварталы, дом 7'],['vereyskaya41','Верейская 41'],['kvartal_voda','Квартал на воде']]).get(codes[0])||'';
  }

  // ===== FORM SUBMIT → CLOUDFLARE WORKER → TELEGRAM =====
  const form = document.getElementById('leadForm');
  form?.addEventListener('submit', async e => {
    e.preventDefault();
    const btn = form.querySelector('button[type="submit"]');
    const orig = btn.textContent;

    const fd = new FormData(form);
    const payload = {};
    fd.forEach((v, k) => { payload[k] = v; });

    if (payload._gotcha) return;
    const source = buildingSource(window.location.search);
    if (source) payload['Ссылка перехода']=source;

    if (!payload.name || (!payload.phone && !payload.contact)) {
      alert('Заполните имя и контактные данные');
      return;
    }

    btn.disabled = true;
    btn.textContent = 'Отправляем...';

    try {
      const resp = await fetch(LEAD_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      btn.textContent = 'Заявка отправлена ✓';
      form.reset();
    } catch (err) {
      console.error(err);
      btn.textContent = 'Ошибка, попробуйте ещё раз';
    } finally {
      setTimeout(() => { btn.textContent = orig; btn.disabled = false; }, 3000);
    }
  });

  // Smooth scroll
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const href = a.getAttribute('href');
      if (href.length <= 1) return;
      const target = document.querySelector(href);
      if (!target) return;
      e.preventDefault();
      const top = target.getBoundingClientRect().top + window.scrollY - 72;
      window.scrollTo({ top, behavior: 'smooth' });
    });
  });

  // Reveal on scroll
  const targets = document.querySelectorAll(
    '.adv, .srv, .step, .fit, .style-card, .faq__item, .form, .hero__card, .hero__text, .form-col, .form-side, .shot, .about__photos, .about__text, .tile'
  );
  targets.forEach(el => el.classList.add('reveal'));
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); } });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  targets.forEach(el => io.observe(el));

  // Counters
  const counters = document.querySelectorAll('[data-target]');
  const countIO = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target;
      const target = parseInt(el.dataset.target, 10);
      if (Number.isNaN(target)) return;
      const dur = 1100, start = performance.now();
      const tick = t => {
        const p = Math.min(1, (t - start) / dur);
        el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      countIO.unobserve(el);
    });
  }, { threshold: 0.4 });
  counters.forEach(el => countIO.observe(el));
})();

/* cookie-плашка */
(function(){
  var K='sti_cookie',v=null;
  try{v=localStorage.getItem(K);}catch(e){}
  if(v)return;
  var b=document.createElement('div');
  b.className='ck';b.setAttribute('role','region');b.setAttribute('aria-label','Использование cookie');
  b.innerHTML='<p>Сайт использует cookie и данные браузера, чтобы работать корректно. Подробнее в <a href="privacy.html#cookie">политике конфиденциальности</a>.</p><button type="button" class="ck__btn">Понятно</button>';
  b.querySelector('button').addEventListener('click',function(){
    try{localStorage.setItem(K,'1');}catch(e){}
    if(b.parentNode)b.parentNode.removeChild(b);
  });
  document.body.appendChild(b);
})();

/* увеличение фото по клику */
(function(){
  var lb=document.getElementById('lightbox');
  var links=[].slice.call(document.querySelectorAll('.gallery .shot'));
  if(!lb||!links.length||typeof lb.showModal!=='function')return;
  var img=lb.querySelector('img'),cap=lb.querySelector('figcaption'),i=0,x0=null;
  function show(n){
    i=(n+links.length)%links.length;
    img.src=links[i].getAttribute('href');
    img.alt=links[i].querySelector('img').alt;
    cap.textContent=links[i].dataset.caption;
  }
  links.forEach(function(a,n){a.addEventListener('click',function(e){
    e.preventDefault();show(n);lb.showModal();document.documentElement.classList.add('lb-lock');
  });});
  lb.querySelector('.lb__close').addEventListener('click',function(){lb.close();});
  lb.querySelector('.lb__prev').addEventListener('click',function(){show(i-1);});
  lb.querySelector('.lb__next').addEventListener('click',function(){show(i+1);});
  lb.addEventListener('click',function(e){if(e.target===lb)lb.close();});
  lb.addEventListener('close',function(){document.documentElement.classList.remove('lb-lock');});
  lb.addEventListener('keydown',function(e){
    if(e.key==='ArrowLeft')show(i-1);
    if(e.key==='ArrowRight')show(i+1);
  });
  lb.addEventListener('touchstart',function(e){x0=e.touches[0].clientX;},{passive:true});
  lb.addEventListener('touchend',function(e){
    if(x0===null)return;
    var d=e.changedTouches[0].clientX-x0;x0=null;
    if(Math.abs(d)>50)show(i+(d<0?1:-1));
  });
})();
