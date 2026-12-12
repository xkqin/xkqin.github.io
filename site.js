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
