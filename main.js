(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---- speckled paper background, in the spirit of the current site ---- */
  (() => {
    const c = document.createElement('canvas'); c.width = c.height = 520;
    const g = c.getContext('2d'); g.fillStyle = document.body.dataset.paper || '#fffaf8'; g.fillRect(0, 0, 520, 520);
    let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 150; i++) {
      const x = rnd() * 520, y = rnd() * 520, a = rnd() * Math.PI, l = 2 + rnd() * 5;
      g.strokeStyle = `rgba(${document.body.dataset.speck || '217,138,161'},${0.10 + rnd() * 0.22})`; g.lineWidth = 0.8 + rnd();
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
    document.body.style.backgroundImage = `url(${c.toDataURL()})`;
  })();

  /* ---- marquees ---- */
  $$('.marquee .track').forEach(t => {
    const html = t.dataset.words.split('|').map(w => `<span>${w}</span><span><i>✿</i></span>`).join('');
    t.innerHTML = html + html + html + html;
  });

  /* ---- reveal on scroll ---- */
  const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && e.target.classList.add('in')), { threshold: .12 });
  $$('.reveal').forEach(el => io.observe(el));

  /* ---- ribbon: one path through the whole page, drawn as you scroll ---- */
  const svg = $('#ribbon'), path = $('path', svg), page = $('.page');
  let samples = [], total = 0, shown = 0;
  const docTop = el => el.getBoundingClientRect().top + scrollY;
  function buildRibbon() {
    const W = page.offsetWidth, H = page.offsetHeight;
    svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    path.style.strokeWidth = clamp(W * 0.034, 20, 50) + 'px';
    const hero = $('.hero'), narrow = W < 820;
    let pts;
    if (hero) {
      const hb = docTop(hero) + hero.offsetHeight;
      pts = [[W * 1.06, hb - (narrow ? 120 : hero.offsetHeight * .42)], [W * (narrow ? .7 : .6), hb - 40], [W * .12, hb + 120]];
    } else {
      pts = [[W * .86, -60], [W * .5, 150]];
    }
    let prevBottom = null;
    $$('.panel, [data-ribbon]').forEach(p => {
      const top = docTop(p), h = p.offsetHeight, right = (p.dataset.side || p.dataset.ribbon) === 'right';
      if (prevBottom !== null && top - prevBottom < 400) pts.push([W * .5, (prevBottom + top) / 2 - 20]);
      pts.push([right ? W * .97 : W * .03, top + h * .5]);
      prevBottom = top + h;
    });
    const yarnEl = $('#yarn');
    if (yarnEl) {
      const yarn = yarnEl.getBoundingClientRect();
      const end = [yarn.left + yarn.width / 2, yarn.top + scrollY + yarn.height / 2];
      if (end[1] - 330 > pts[pts.length - 1][1] + 60) pts.push([W * .2, end[1] - 330]);
      pts.push([W * .78, end[1] - 190], end);
    } else {
      pts.push([W * .5, H - 120], [W * .2, H + 80]);
    }
    // Catmull-Rom -> cubic Bézier
    let d = `M${pts[0][0]},${pts[0][1]}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2, k = 1 / 5;
      d += ` C${p1[0] + (p2[0] - p0[0]) * k},${p1[1] + (p2[1] - p0[1]) * k} ${p2[0] - (p3[0] - p1[0]) * k},${p2[1] - (p3[1] - p1[1]) * k} ${p2[0]},${p2[1]}`;
    }
    path.setAttribute('d', d);
    total = path.getTotalLength();
    path.style.strokeDasharray = total;
    samples = []; let maxY = -1e9;
    for (let i = 0; i <= 400; i++) { const l = total * i / 400; maxY = Math.max(maxY, path.getPointAtLength(l).y); samples.push([l, maxY]); }
    if (reduce) { shown = total; path.style.strokeDashoffset = 0; }
  }
  function ribbonTarget() {
    const maxScroll = document.documentElement.scrollHeight - innerHeight;
    if (scrollY >= maxScroll - 4) return total;
    const y = scrollY + innerHeight * (.78 + .22 * clamp(scrollY / maxScroll, 0, 1));
    for (let i = 0; i < samples.length; i++) if (samples[i][1] > y) return samples[Math.max(0, i - 1)][0];
    return total;
  }

  /* ---- arcs sway with scroll ---- */
  const arcs = $$('.arc g');

  /* ---- per-section frame colour ---- */
  const root = document.documentElement;

  /* ---- main loop ---- */
  let yarnRot = 0, lastY = scrollY; const yarnG = $('#yarn g');
  function tick() {
    if (!reduce) {
      const tgt = ribbonTarget(); shown += (tgt - shown) * .12;
      path.style.strokeDashoffset = Math.max(0, total - shown);
    }
    arcs.forEach(g => {
      const b = g.ownerSVGElement.getBoundingClientRect();
      const t = clamp((b.top + b.height / 2 - innerHeight / 2) / innerHeight, -1, 1);
      g.style.transform = reduce ? '' : `rotate(${t * 5}deg)`;
    });
    yarnRot += (scrollY - lastY) * .25; lastY = scrollY;
    if (yarnG) yarnG.style.transform = `rotate(${yarnRot}deg)`;
    updateHScroll();
    requestAnimationFrame(tick);
  }

  /* ---- pointer: hero parallax, card tilt, cat eyes ---- */
  const heroImg = $('#heroArt img') || $('[data-parallax]');
  addEventListener('pointermove', e => {
    if (reduce) return;
    const nx = e.clientX / innerWidth - .5, ny = e.clientY / innerHeight - .5;
    if (heroImg) heroImg.style.transform = `translate(${nx * -18}px, ${ny * -12}px) rotate(${nx * 3}deg)`;
    $$('.eye').forEach(eye => {
      const b = eye.getBoundingClientRect(), dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height / 2);
      const d = Math.hypot(dx, dy) || 1, m = Math.min(3, d / 30);
      $('.pupil', eye).setAttribute('transform', `translate(${dx / d * m} ${dy / d * m})`);
    });
  });
  $$('.card').forEach(card => {
    const inner = $('.inner', card);
    card.addEventListener('pointermove', e => {
      if (reduce) return;
      const b = card.getBoundingClientRect(), x = (e.clientX - b.left) / b.width - .5, y = (e.clientY - b.top) / b.height - .5;
      inner.style.transform = `rotateY(${x * 10}deg) rotateX(${-y * 10}deg) translateY(-6px)`;
    });
    card.addEventListener('pointerleave', () => inner.style.transform = '');
  });

  /* ---- project pages: vertical scroll drives a horizontal gallery ---- */
  const hs = $('#hscroll'), hTrack = hs && $('.track', hs), hBar = hs && $('.hbar b', hs);
  let hMax = 0; const hSpeed = .6;
  function sizeHScroll() {
    if (!hs) return;
    if (reduce) { hs.classList.add('static'); return; }
    hMax = Math.max(0, hTrack.scrollWidth - innerWidth);
    hs.style.height = (innerHeight + hMax * hSpeed) + 'px';
  }
  function updateHScroll() {
    if (!hs || reduce) return;
    const r = hs.getBoundingClientRect(), p = hMax ? clamp(-r.top / (hMax * hSpeed), 0, 1) : 0;
    hTrack.style.transform = `translateX(${-p * hMax}px)`;
    hBar.style.width = p * 100 + '%';
  }
  if (hs) $$('img', hs).forEach(i => i.addEventListener('load', () => { sizeHScroll(); buildRibbon(); }));

  /* ---- project pages: video loads only when asked for ---- */
  $$('.yt').forEach(b => b.addEventListener('click', () => {
    const src = b.dataset.vimeo
      ? `https://player.vimeo.com/video/${b.dataset.vimeo}?autoplay=1&title=0`
      : `https://www.youtube-nocookie.com/embed/${b.dataset.youtube}?autoplay=1`;
    b.innerHTML = `<iframe src="${src}" title="Project video" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
  }, { once: true }));

  /* ---- project pages: click an image to enlarge ---- */
  const lb = $('#lightbox');
  if (lb) {
    $$('[data-zoom]').forEach(i => i.addEventListener('click', () => { $('img', lb).src = i.currentSrc || i.src; $('img', lb).alt = i.alt; lb.showModal(); }));
    lb.addEventListener('click', () => lb.close());
  }

  /* ---- boot ---- */
  let rz;
  const rebuild = () => { sizeHScroll(); buildRibbon(); };
  addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(rebuild, 150); });
  addEventListener('load', rebuild);
  if (document.fonts) document.fonts.ready.then(rebuild);
  new ResizeObserver(() => { clearTimeout(rz); rz = setTimeout(buildRibbon, 150); }).observe(page);
  rebuild(); requestAnimationFrame(tick);
})();
