// Navigation stays expanded if scripts are unavailable.
(() => {
  const bar = document.querySelector('.mast');
  const menu = bar.querySelector('.menu');
  const links = bar.querySelector('nav');
  const narrow = matchMedia('(max-width: 820px)');

  function setMenu(open) {
    menu.hidden = !narrow.matches;
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    links.hidden = narrow.matches && !open;
  }

  setMenu(false);
  narrow.addEventListener('change', () => setMenu(false));
  menu.addEventListener('click', () => setMenu(links.hidden));
  bar.addEventListener('click', event => {
    if (event.target.closest('a')) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !menu.hidden && !links.hidden) {
      setMenu(false);
      menu.focus();
    }
  });
  for (const type of ['focusin', 'pointerdown']) {
    document.addEventListener(type, event => {
      if (narrow.matches && !links.hidden && !bar.contains(event.target)) setMenu(false);
    });
  }
})();

// Allow the author note to be dismissed without moving focus or the pointer.
for (const authors of document.querySelectorAll('.shared-authors')) {
  for (const type of ['focus', 'pointerenter', 'pointerdown']) {
    authors.addEventListener(type, () => authors.classList.remove('dismissed'));
  }
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && authors.matches(':hover, :focus')) {
      authors.classList.add('dismissed');
    }
  });
}

// MP4 links remain usable without the dialog. Only request a film on activation.
(() => {
  const dialog = document.getElementById('player');
  const video = dialog.querySelector('video');
  if (!dialog.showModal || !video.canPlayType('video/mp4')) return;

  const play = document.querySelector('.play');
  const clips = [...document.querySelectorAll('.reel a')];
  const error = dialog.querySelector('.error');
  const title = dialog.querySelector('h2');
  const count = dialog.querySelector('.count');
  const two = n => String(n).padStart(2, '0');
  let index = 0;
  let request = 0;

  function load(next) {
    const token = ++request;
    index = (next + clips.length) % clips.length;
    const clip = clips[index];
    const { name, duration } = clip.dataset;
    for (const other of clips) other.removeAttribute('aria-current');
    clip.setAttribute('aria-current', 'true');
    play.href = clip.href;
    play.querySelector('.runtime').textContent = duration;
    play.setAttribute('aria-label', 'Play film · ' + name + ', ' + duration);
    title.textContent = name;
    count.textContent = two(index + 1) + ' / ' + two(clips.length);
    error.hidden = true;
    error.querySelector('a').href = clip.href;
    if (!dialog.open) dialog.showModal();
    video.src = clip.href;
    video.play().catch(reason => {
      if (token === request && reason.name !== 'AbortError' && reason.name !== 'NotAllowedError') {
        error.hidden = false;
      }
    });
  }

  for (const link of [play, ...clips]) {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      load(link === play ? index : clips.indexOf(link));
    });
  }
  dialog.querySelector('.next').addEventListener('click', () => load(index + 1));
  dialog.querySelector('.prev').addEventListener('click', () => load(index - 1));
  dialog.querySelector('.close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('keydown', event => {
    // When focused, the native video control uses arrow keys for seeking.
    if (event.target === video || event.altKey || event.metaKey || event.ctrlKey) return;
    if (event.key === 'ArrowLeft') load(index - 1);
    if (event.key === 'ArrowRight') load(index + 1);
  });
  video.addEventListener('error', () => {
    if (dialog.open && video.error) error.hidden = false;
  });
  dialog.addEventListener('close', () => {
    ++request;
    video.pause();
    video.removeAttribute('src');
    video.load();
  });
})();

// Live terrain and the original camera flight from the first homepage.
(() => {
  const root = document.documentElement;
  const cv = document.querySelector('.hero-cv');
  const ctx = cv.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const toggle = document.querySelector('.motion');
  const homeLink = document.querySelector('.mast h1 a');
  const player = document.getElementById('player');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  if (!ctx) {
    root.classList.remove('opening');
    return;
  }
  let W = 0, H = 0, s = 1, mx = 0, my = 0, ax = 0, ay = 0;
  const col = {};
  var HX = 17, HZ = 8, N = 11;
  function colors() {
    var cs = getComputedStyle(root);
    col.acc = cs.getPropertyValue('--accent').trim(); col.ink = cs.getPropertyValue('--ink').trim();
  }
  function size() {
    var d = Math.min(1.75, window.devicePixelRatio || 1);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = Math.round(W * d); cv.height = Math.round(H * d);
    ctx.setTransform(d, 0, 0, d, 0, 0);
    s = Math.max(W / 44, 8);
  }
  function hgt(x, z, t) { return 0.95 * Math.sin(x * 0.42 + t * 0.45) * Math.cos(z * 0.5 - t * 0.3) + 0.6 * Math.sin(x * 0.21 - z * 0.33 + 1.7 + t * 0.2) + 0.3 * Math.cos(z * 0.9 + x * 0.13); }
  function P(x, y, z) { return [W * 0.52 + (x + z * 0.55) * s + ax * (10 + z * 1.6), H * 0.6 + (z * 0.42 - x * 0.1) * s - y * s * 0.9 + ay * (6 + z * 0.8)]; }
  function edge(x, z) { return (1 - Math.pow(Math.abs(x) / HX, 2.4)) * (1 - Math.pow(Math.abs(z) / HZ, 2.4)); }
  function path(u, t) { var x = -15 + 30 * u, z = 5.2 * Math.sin(u * 5 + 0.4) - 0.6; return [x, hgt(x, z, t) * 0.35 + 3.3 + 1.7 * Math.sin(Math.PI * u), z]; }
  /* direction of travel at u; the two fixed cameras and the flying one all use it, so they coincide where they meet */
  function heading(u, t) { var a = path(Math.max(0, u - 0.012), t), b = path(Math.min(1, u + 0.012), t); return [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; }
  function dot(p, r) { ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 6.2832); ctx.fill(); }
  function frustum(o, d, alpha) {                        /* a little wire camera at o, looking along d */
    var l = Math.hypot(d[0], d[1], d[2]) || 1, dx = d[0] / l, dy = d[1] / l, dz = d[2] / l;
    var sl = Math.hypot(dz, dx) || 1, sx = dz / sl, sz = -dx / sl;                 /* side = d x up */
    var c = [o[0] + dx * 1.5, o[1] + dy * 1.5, o[2] + dz * 1.5], a = P(o[0], o[1], o[2]), q = [], i;
    [[1, 1], [1, -1], [-1, -1], [-1, 1]].forEach(function (k) { q.push(P(c[0] + sx * 0.75 * k[0], c[1] + 0.5 * k[1], c[2] + sz * 0.75 * k[0])); });
    ctx.globalAlpha = alpha; ctx.lineWidth = 1; ctx.beginPath();
    for (i = 0; i < 4; i++) { ctx.moveTo(a[0], a[1]); ctx.lineTo(q[i][0], q[i][1]); ctx.lineTo(q[(i + 1) % 4][0], q[(i + 1) % 4][1]); }
    ctx.stroke();
  }
  function frame(now) {
    var t = now / 1000, R = clamp((t - 0.6) / 2.6, 0, 1), i, k, x, z;
    ax += (mx - ax) * 0.06; ay += (my - ay) * 0.06;
    ctx.clearRect(0, 0, W, H); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.setLineDash([]);

    /* terrain: one projected point per vertex, lines sorted into five strengths so the patch fades out at its rim */
    var pt = [], buckets = [[], [], [], [], []];
    for (x = -HX; x <= HX; x++) { pt[x + HX] = []; for (z = -HZ; z <= HZ; z++) pt[x + HX][z + HZ] = P(x, hgt(x, z, t), z); }
    function seg(x1, z1, x2, z2) { var e = edge((x1 + x2) / 2, (z1 + z2) / 2); if (e > 0.02) buckets[Math.min(4, Math.floor(e * 5))].push(pt[x1 + HX][z1 + HZ], pt[x2 + HX][z2 + HZ]); }
    for (x = -HX; x <= HX; x++) for (z = -HZ; z <= HZ; z++) { if (x < HX) seg(x, z, x + 1, z); if (z < HZ) seg(x, z, x, z + 1); }
    ctx.strokeStyle = col.ink; ctx.lineWidth = 0.95;
    for (k = 0; k < 5; k++) {
      ctx.globalAlpha = 0.045 + k * 0.043; ctx.beginPath();
      for (i = 0; i < buckets[k].length; i += 2) { ctx.moveTo(buckets[k][i][0], buckets[k][i][1]); ctx.lineTo(buckets[k][i + 1][0], buckets[k][i + 1][1]); }
      ctx.stroke();
    }

    var ink = col.acc;
    ctx.strokeStyle = ink; ctx.fillStyle = ink;
    ctx.shadowColor = 'rgba(4, 7, 0, 0.8)';
    ctx.shadowBlur = 3;

    /* the nodes of the path, each dropped to the ground and tied into a small network there */
    var nodes = [];
    for (k = 0; k < N; k++) {
      var u = k / (N - 1), q = path(u, t), zs = q[2] + (k % 2 ? 3.4 : -3.2);
      nodes.push({ vis: clamp((R - u + 0.02) * 10, 0, 1), top: P(q[0], q[1], q[2]), bot: P(q[0], hgt(q[0], q[2], t), q[2]), side: P(q[0] + 1.6, hgt(q[0] + 1.6, zs, t), zs) });
    }
    ctx.lineWidth = 1;
    nodes.forEach(function (n, j) {
      if (n.vis <= 0) return;
      ctx.globalAlpha = 0.36 * n.vis; ctx.setLineDash([3, 5]);
      ctx.beginPath(); ctx.moveTo(n.top[0], n.top[1]); ctx.lineTo(n.bot[0], n.bot[1]); ctx.stroke(); ctx.setLineDash([]);
      ctx.globalAlpha = 0.26 * n.vis; ctx.beginPath(); ctx.moveTo(n.bot[0], n.bot[1]); ctx.lineTo(n.side[0], n.side[1]);
      if (j) { var m = nodes[j - 1]; ctx.moveTo(n.bot[0], n.bot[1]); ctx.lineTo(m.bot[0], m.bot[1]); ctx.moveTo(n.side[0], n.side[1]); ctx.lineTo(m.bot[0], m.bot[1]); }
      ctx.stroke();
      ctx.globalAlpha = 0.6 * n.vis; dot(n.bot, 2.6); dot(n.side, 2.1);
    });

    /* the path itself, drawn as far as it has got */
    ctx.globalAlpha = 0.95; ctx.lineWidth = 1.7; ctx.beginPath();
    for (i = 0; i <= 96; i++) { var c = path(i / 96 * R, t), p = P(c[0], c[1], c[2]); if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }
    ctx.stroke();
    nodes.forEach(function (n) { if (n.vis <= 0) return; ctx.globalAlpha = 0.18 * n.vis; dot(n.top, 8.5 * n.vis); ctx.globalAlpha = n.vis; dot(n.top, 3.6); });
    frustum(path(0, t), heading(0, t), 0.75);
    if (R >= 1) {
      frustum(path(1, t), heading(1, t), 0.75);
      /* the camera in flight, with a short fading wake: it leaves the first fixed camera, docks exactly on the last one, rests there, starts again */
      var ph = ((t - 3.2) * 0.07) % 1.16, uc = Math.min(1, ph), o = path(uc, t), po = P(o[0], o[1], o[2]), docked = ph >= 1;
      if (!docked) for (i = 1; i < 14; i++) { var ut = uc - i * 0.008; if (ut < 0) break; var w = path(ut, t); ctx.globalAlpha = 0.45 * (1 - i / 14); dot(P(w[0], w[1], w[2]), 4.4 * (1 - i / 16)); }
      ctx.globalAlpha = docked ? 0.3 * (1 - (ph - 1) / 0.16) : 0.22; dot(po, docked ? 13 + 60 * (ph - 1) : 13 + 3 * Math.sin(t * 4));
      ctx.globalAlpha = 1; dot(po, 5.4);
      frustum(o, heading(uc, t), 0.9);
    }
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }

  // Pause the clock when the film, another browser tab or the rest of the page is in view.
  let visible = true, paused = reduced.matches, elapsed = 0, lastTime = 0, raf = 0;
  const compact = matchMedia('(max-width: 680px)');
  function paint(now) {
    if (now - lastTime > (compact.matches ? 31 : 21) || !lastTime) {
      elapsed += lastTime ? Math.min(now - lastTime, 96) : 0;
      lastTime = now;
      frame(elapsed);
    }
    raf = requestAnimationFrame(paint);
  }
  function updateFlight() {
    cancelAnimationFrame(raf);
    lastTime = 0;
    if (paused || !visible || document.hidden || player.open || reduced.matches) return;
    raf = requestAnimationFrame(paint);
  }
  function resize() {
    size();
    frame(elapsed);
  }
  function displayControl() {
    const label = paused ? 'Resume camera animation' : 'Pause camera animation';
    toggle.hidden = reduced.matches;
    toggle.title = label;
    toggle.setAttribute('aria-label',label);
    toggle.classList.toggle('paused',paused);
  }
  function endOpening() {
    root.classList.remove('opening');
  }
  function replay() {
    if (reduced.matches) return;
    endOpening();
    void root.offsetWidth;
    elapsed = 0;
    lastTime = 0;
    paused = false;
    root.classList.add('opening');
    displayControl();
    frame(0);
    updateFlight();
  }

  // Let the city become interactive immediately, even during the name reveal.
  document.querySelector('.research').addEventListener('animationend', event => {
    if (event.animationName === 'research-in') endOpening();
  });
  let replayUntil = 0;
  homeLink.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (scrollY < 2) replay();
    else replayUntil = performance.now() + 1800;
  });
  document.querySelector('.scene').parentElement.addEventListener('click', event => {
    if (!event.target.closest('a,button')) endOpening();
  });
  toggle.addEventListener('click', () => {
    paused = !paused;
    displayControl();
    endOpening();
    if (elapsed < 3200 && paused) { elapsed = 3200; frame(elapsed); }
    updateFlight();
  });
  reduced.addEventListener('change', () => {
    paused = reduced.matches;
    endOpening();
    displayControl();
    updateFlight();
  });
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    addEventListener('pointermove', e => {
      mx = e.clientX / innerWidth * 2 - 1;
      my = e.clientY / innerHeight * 2 - 1;
    }, {passive:true});
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      updateFlight();
    }).observe(cv);
  }
  new MutationObserver(() => {
    if (player.open) endOpening();
    updateFlight();
  }).observe(player, {attributes:true, attributeFilter:['open']});
  document.addEventListener('visibilitychange',updateFlight);
  document.addEventListener('keydown',event => {
    if (event.key === 'Escape') endOpening();
  });
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(cv);
  else addEventListener('resize', resize);
  colors();
  resize();
  displayControl();
  updateFlight();

  // Original scroll progress, editorial reveals and pointer-responsive project stills.
  const progress = document.querySelector('.progress i');
  const stills = [...document.querySelectorAll('.still')];
  let scrollFrame = 0;
  function readPage() {
    scrollFrame = 0;
    const distance = root.scrollHeight - innerHeight;
    progress.style.transform = 'scaleX(' + (distance ? clamp(scrollY / distance,0,1) : 0) + ')';
    if (scrollY > 55) endOpening();
    if (scrollY < 2 && replayUntil > performance.now()) {
      replayUntil = 0;
      replay();
    }
    if (reduced.matches) return;
    for (const still of stills) {
      const view = still.getBoundingClientRect();
      if (view.bottom < 0 || view.top > innerHeight) continue;
      const offset = (view.top + view.height / 2) / innerHeight - .5;
      still.style.setProperty('--drift',clamp(-22 * offset,-9,9).toFixed(1) + 'px');
    }
  }
  function trackPage() {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(readPage);
  }
  addEventListener('scroll',trackPage,{passive:true});
  addEventListener('resize',trackPage);
  readPage();
  for (const still of stills) {
    still.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || reduced.matches) return;
      const b = still.getBoundingClientRect();
      still.style.setProperty('--ry', ((e.clientX-b.left)/b.width-.5)*6+'deg');
      still.style.setProperty('--rx', (.5-(e.clientY-b.top)/b.height)*5+'deg');
    });
    still.addEventListener('pointerleave', () => {
      still.style.removeProperty('--rx');
      still.style.removeProperty('--ry');
    });
  }
  if (!reduced.matches && 'IntersectionObserver' in window && Element.prototype.animate) {
    const quote = document.querySelector('.epigraph');
    const reveal = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const item = entry.target;
        reveal.unobserve(item);
        if (reduced.matches) continue;
        const timing = { duration: 840, easing:'cubic-bezier(.22,.72,.16,1)', fill:'backwards' };
        if (item === quote) {
          quote.setAttribute('aria-label',quote.textContent);
          quote.replaceChildren(...Array.from(quote.textContent,c => {
            const char = document.createElement('span');
            char.textContent = c;
            char.setAttribute('aria-hidden','true');
            return char;
          }));
          [...quote.children].forEach((ch,i) => {
            ch.animate([{opacity:0, transform:'translateY(.45em)'}, {opacity:1,transform:'none'}],
              {...timing,delay:55*i});
          });
        } else if (item.matches('.still')) {
          item.animate([{clipPath:'inset(0 0 100%)'}, {clipPath:'inset(0)'}],timing);
        } else {
          item.animate([{opacity:0,transform:'translateY(22px)'},{opacity:1,transform:'none'}],timing);
        }
      }
    },{threshold:.05});
    for (const el of document.querySelectorAll('.still,.section h2,.pubs li,.entries li,.news li,.epigraph')) {
      if (el.getBoundingClientRect().top > innerHeight-30) reveal.observe(el);
    }
  }
})();
