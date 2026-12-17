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

  /* ---- felt: a displacement filter gives patches a fuzzy, hand-cut edge ---- */
  (() => {
    const box = document.createElement('div');
    box.innerHTML = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
      <filter id="fuzz" x="-4%" y="-4%" width="108%" height="108%"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="7" xChannelSelector="R" yChannelSelector="G"/></filter>
    </defs></svg>`;
    document.body.append(box.firstChild);
    const st = document.createElement('style');
    st.textContent = '.panel::before,.trio figure::before,.feat .media::before,.hero-art .blob::before{filter:url(#fuzz)}';
    document.head.append(st);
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
  const plyLine = path.cloneNode(), plyFill = path.cloneNode();
  plyLine.setAttribute('class', 'ply'); plyFill.setAttribute('class', 'ply-fill'); svg.append(plyLine, plyFill);
  const strands = [path, plyLine, plyFill];
  const setD = d => strands.forEach(p => p.setAttribute('d', d));
  const setOffset = o => strands.forEach(p => { p.style.strokeDashoffset = o; });
  const NS = 'http://www.w3.org/2000/svg';
  // the yarn is a braid: one soft, puffy link (two plies meeting in a V) repeated along the path,
  // each link overlapping the one before it, and shown as the yarn is drawn
  const twistG = document.createElementNS(NS, 'g');
  twistG.setAttribute('class', 'twist');
  twistG.innerHTML = `<defs>
    <radialGradient id="plyU" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(0 .19) rotate(-35) scale(.43 .185)"><stop offset="0" class="y0"/><stop offset=".55" class="y1"/><stop offset=".88" class="y2"/><stop offset="1" class="y3"/></radialGradient>
    <radialGradient id="plyL" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(0 -.19) rotate(35) scale(.43 .185)"><stop offset="0" class="y0"/><stop offset=".55" class="y1"/><stop offset=".88" class="y2"/><stop offset="1" class="y3"/></radialGradient>
    <g id="yarnLink"><ellipse cx="0" cy=".19" rx=".43" ry=".185" transform="rotate(-35 0 .19)" fill="url(#plyU)"/><ellipse cx="0" cy="-.19" rx=".43" ry=".185" transform="rotate(35 0 -.19)" fill="url(#plyL)"/></g>
  </defs>`;
  svg.append(twistG);
  const f1 = v => v.toFixed(1);
  let marks = [], markN = 0, linkEls = [], rwNow = 30, tailMarks = null;
  const ctl = (P, i) => {
    const p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || p2, k = 1 / 5;
    return [p1, [p1[0] + (p2[0] - p0[0]) * k, p1[1] + (p2[1] - p0[1]) * k], [p2[0] - (p3[0] - p1[0]) * k, p2[1] - (p3[1] - p1[1]) * k], p2];
  };
  function layMarks(P, from, to, len0) {
    const out = [], step = rwNow * .4, N = 60; let len = len0, next = (Math.floor(len0 / step) + 1) * step;
    for (let i = from; i < to; i++) {
      const [a, b, c, d] = ctl(P, i); let px = a[0], py = a[1];
      for (let s = 1; s <= N; s++) {
        const t = s / N, u = 1 - t, w0 = u * u * u, w1 = 3 * u * u * t, w2 = 3 * u * t * t, w3 = t * t * t;
        const x = w0 * a[0] + w1 * b[0] + w2 * c[0] + w3 * d[0], y = w0 * a[1] + w1 * b[1] + w2 * c[1] + w3 * d[1];
        const dl = Math.hypot(x - px, y - py);
        while (dl > 0 && len + dl >= next) {
          const f = (next - len) / dl;
          out.push({ l: next, tf: `translate(${f1(px + (x - px) * f)} ${f1(py + (y - py) * f)}) rotate(${f1(Math.atan2(y - py, x - px) * 57.2958)}) scale(${f1(rwNow)})` });
          next += step;
        }
        len += dl; px = x; py = y;
      }
    }
    return { out, len };
  }
  function setMarks(list, keep) {
    marks = list;
    while (linkEls.length < marks.length) {
      const u = document.createElementNS(NS, 'use'); u.setAttribute('href', '#yarnLink'); u.style.display = 'none';
      twistG.append(u); linkEls.push(u);
    }
    for (let i = keep || 0; i < marks.length; i++) linkEls[i].setAttribute('transform', marks[i].tf);
    for (let i = marks.length; i < markN; i++) linkEls[i].style.display = 'none';
    markN = Math.min(markN, marks.length);
  }
  function showMarks(len) {
    const lim = len - rwNow * .2; let n = markN;
    while (n < marks.length && marks[n].l <= lim) linkEls[n++].style.display = '';
    while (n > 0 && marks[n - 1].l > lim) linkEls[--n].style.display = 'none';
    markN = n;
  }
  let samples = [], total = 0, shown = 0, ribbonTail = null, tailDrawn = 0;
  const SLACK = 600; // spare dash length, so a stretched string is never cut short
  const docTop = el => el.getBoundingClientRect().top + scrollY;
  function buildRibbon() {
    const W = page.offsetWidth, H = page.offsetHeight;
    svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const rw = clamp(W * 0.034, 20, 50);
    path.style.strokeWidth = rw * .5 + 'px'; rwNow = rw;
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
      const end = [yarn.left + yarn.width / 2 - yarnX, yarn.top + scrollY + yarn.height / 2];
      if (end[1] - 330 > pts[pts.length - 1][1] + 60) pts.push([W * .2, end[1] - 330]);
      pts.push([W * .78, end[1] - 190], end);
    } else {
      pts.push([W * .5, H - 120], [W * .2, H + 80]);
    }
    // Catmull-Rom -> cubic Bézier
    const seg = (P, i) => { const c = ctl(P, i); return ` C${c[1]} ${c[2]} ${c[3]}`; };
    const split = Math.max(0, pts.length - 3);
    let d = `M${pts[0][0]},${pts[0][1]}`;
    for (let i = 0; i < split; i++) d += seg(pts, i);
    // the end of the ribbon is the yarn's string: it follows the ball when it rolls
    const head = d;
    ribbonTail = yarnEl ? dx => {
      const P = pts.slice(); P[P.length - 1] = [pts[pts.length - 1][0] + dx, pts[pts.length - 1][1]];
      let t = ''; for (let i = split; i < P.length - 1; i++) t += seg(P, i);
      return head + t;
    } : null;
    for (let i = split; i < pts.length - 1; i++) d += seg(pts, i);
    setD(d); tailDrawn = 0;
    const headM = layMarks(pts, 0, split, 0);
    tailMarks = (dx, all) => {
      const P = pts.slice(); P[P.length - 1] = [pts[pts.length - 1][0] + dx, pts[pts.length - 1][1]];
      setMarks(headM.out.concat(layMarks(P, split, P.length - 1, headM.len).out), all ? 0 : headM.out.length);
    };
    tailMarks(0, true);
    total = path.getTotalLength();
    strands.forEach(p => { p.style.strokeDasharray = total + SLACK; });
    samples = []; let maxY = -1e9;
    for (let i = 0; i <= 400; i++) { const l = total * i / 400; maxY = Math.max(maxY, path.getPointAtLength(l).y); samples.push([l, maxY]); }
    if (reduce) { shown = total + SLACK; setOffset(0); }
    showMarks(shown);
  }
  function ribbonTarget() {
    const maxScroll = document.documentElement.scrollHeight - innerHeight;
    if (scrollY >= maxScroll - 4) return total + SLACK;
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

  /* ---- tap a pet (or the ball) and the yarn ball rolls ---- */
  const yarnBall = $('#yarn'), petBox = $('.cats');
  let yarnX = 0, yarnV = 0;
  function yarnLimit() {
    const b = petBox.getBoundingClientRect(), y = yarnBall.getBoundingClientRect(), home = y.left - yarnX;
    return { min: b.left - home - y.width * .2, max: b.right - home - y.width * .8 };
  }
  function kick(dir, power) { yarnV += dir * power * Math.max(13, innerWidth / 60); }
  if (yarnBall && petBox) {
    $$('.cat', petBox).forEach(pet => {
      pet.addEventListener('click', () => {
        const p = pet.getBoundingClientRect(), y = yarnBall.getBoundingClientRect();
        const dir = (y.left + y.width / 2) >= (p.left + p.width / 2) ? 1 : -1;
        pet.style.setProperty('--dir', dir);
        pet.classList.toggle('pounce', false); void pet.offsetWidth; pet.classList.add('pounce');
        setTimeout(() => kick(dir, 1), 160);
      });
      pet.addEventListener('animationend', e => { if (e.animationName === 'pounce') pet.classList.toggle('pounce', false); });
    });
    yarnBall.addEventListener('click', e => {
      const y = yarnBall.getBoundingClientRect();
      kick(e.clientX < y.left + y.width / 2 ? 1 : -1, .8);
    });
  }
  function tick() {
    if (!reduce) {
      const tgt = ribbonTarget(); shown += (tgt - shown) * .12;
      setOffset(Math.max(0, total + SLACK - shown));
      showMarks(shown);
    }
    arcs.forEach(g => {
      const b = g.ownerSVGElement.getBoundingClientRect();
      const t = clamp((b.top + b.height / 2 - innerHeight / 2) / innerHeight, -1, 1);
      g.style.transform = reduce ? '' : `rotate(${t * 5}deg)`;
    });
    yarnRot += (scrollY - lastY) * .25; lastY = scrollY;
    if (yarnBall) {
      // the ball rolls when a pet bats it, then drifts back along its string
      yarnV += -yarnX * .006; yarnV *= .93; yarnX += yarnV;
      const lim = yarnLimit();
      if (yarnX > lim.max) { yarnX = lim.max; yarnV *= -.55; }
      if (yarnX < lim.min) { yarnX = lim.min; yarnV *= -.55; }
      if (Math.abs(yarnV) < .02 && Math.abs(yarnX) < .3) { yarnV = 0; yarnX = 0; }
      yarnRot += yarnV / (yarnBall.clientWidth / 2 || 40) * 57.3;
      yarnBall.style.transform = `translateX(${yarnX.toFixed(2)}px)`;
      if (ribbonTail && yarnX !== tailDrawn) { setD(ribbonTail(yarnX)); tailMarks(yarnX); showMarks(shown); tailDrawn = yarnX; }
    }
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
  const hBall = hBar && (() => {
    const b = document.createElementNS(NS, 'svg'); b.setAttribute('class', 'hball'); b.setAttribute('viewBox', '0 0 100 100');
    b.innerHTML = '<g><circle cx="50" cy="50" r="45"/><path d="M10 44 C22 66 44 80 70 84 M14 30 C28 58 54 74 82 74 M24 20 C36 46 60 62 88 60 M30 14 C46 22 60 38 66 58 M58 8 C70 16 80 28 83 42 M50 18 C42 28 38 40 40 52 M78 56 C80 64 76 74 68 80"/></g>';
    hBar.parentNode.append(b); return b;
  })();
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
    const w = hBar.parentNode.offsetWidth;
    hBall.style.transform = `translateX(${(p * w).toFixed(1)}px) rotate(${(p * w / 13 * 57.3).toFixed(1)}deg)`;
  }
  if (hs) $$('img', hs).forEach(i => i.addEventListener('load', () => { sizeHScroll(); buildRibbon(); }));

  /* ---- project pages: video loads only when asked for ---- */
  $$('.yt').forEach(b => b.addEventListener('click', () => {
    const src = b.dataset.vimeo
      ? `https://player.vimeo.com/video/${b.dataset.vimeo}?autoplay=1&title=0`
      : `https://www.youtube-nocookie.com/embed/${b.dataset.youtube}?autoplay=1`;
    b.innerHTML = `<iframe src="${src}" title="Project video" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
  }, { once: true }));

  /* ---- project pages: screen recordings play only while they are in view ---- */
  const clips = $$('video.clip');
  if (reduce) clips.forEach(v => { v.controls = true; });
  else if (clips.length) {
    const vo = new IntersectionObserver(es => es.forEach(e => { e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause(); }), { rootMargin: '150px' });
    clips.forEach(v => vo.observe(v));
  }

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
