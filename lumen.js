(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const languages = all('.langs button');
  const key = 'lumen-site-language';
  const valid = value => value === 'ru' || value === 'en';
  const baseTitle = document.title;
  const description = $('meta[name="description"]');
  const baseDescription = description.content;
  const translations = [
    ['data-ru', 'textContent'],
    ['data-alt-ru', 'alt'],
    ['data-label-ru', 'aria-label'],
    ['data-title-ru', 'title']
  ].flatMap(([source,target]) => all('[' + source + ']').map(element => ({
      element, target, ru: element.getAttribute(source),
      en: target === 'textContent' ? element.textContent : element.getAttribute(target)
  })));
  let language;
  function setLanguage(lang) {
    language = lang === 'ru' ? 'ru' : 'en';
    document.documentElement.lang = language;
    document.title = language === 'ru' ? 'LUMEN · Соедини весь мир · Luminovex' : baseTitle;
    description.content = language === 'ru'
      ? 'Построй свою интернет-сеть в LUMEN, стратегии для Android. Соединяй города и запускай спутники. Смотри трейлер и скачивай игру в Google Play.'
      : baseDescription;
    for (const t of translations) {
      if (t.target === 'textContent') t.element.textContent = t[language];
      else t.element.setAttribute(t.target, t[language]);
    }
    for (const link of all('.legal')) link.hash = language;
    for (const button of languages) button.setAttribute('aria-pressed', String(button.lang === language));
    try { localStorage.setItem(key, language); } catch { /* Storage may be disabled. */ }
  }
  const routeLanguage = () => location.hash.slice(1);
  let saved;
  try { saved = localStorage.getItem(key); } catch { /* Fall back to browser language. */ }
  setLanguage(valid(routeLanguage()) ? routeLanguage() : valid(saved) ? saved :
    /^ru\b/i.test(navigator.language) ? 'ru' : 'en');
  for (const button of languages) button.addEventListener('click', () => {
    setLanguage(button.lang);
    if (valid(routeLanguage())) history.replaceState(null, '', '#' + language);
  });
  function followAnchor() {
    const anchor = routeLanguage();
    if (valid(anchor)) setLanguage(anchor);
    if (anchor === 'campaign-preview') {
      const campaign = $('#campaign-preview');
      campaign.open = true;
      campaign.scrollIntoView({block:'start'});
    }
  }
  addEventListener('hashchange', followAnchor);
  if (routeLanguage() === 'campaign-preview') followAnchor();

  const strip = $('#shots');
  const shots = all('.shot');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  function slide(by) {
    const step = shots[1].offsetLeft - shots[0].offsetLeft;
    const end = strip.scrollWidth - strip.clientWidth;
    const position = strip.scrollLeft;
    let left = (Math.round(position / step) + by) * step;
    if (by === 1 && position >= end - 2) left = 0;
    if (by === -1 && position <= 2) left = end;
    strip.scrollTo({left,behavior:reduce.matches ? 'instant' : 'smooth'});
  }
  $('.controls .prev').addEventListener('click', () => slide(-1));
  $('.controls .next').addEventListener('click', () => slide(1));

  // Without dialog support all links keep their direct destinations.
  const dialog = $('#media');
  if (typeof dialog.showModal !== 'function') return;
  const video = $('video');
  const movie = $('.movie');
  const still = $('.still');
  const image = $('.still img');
  const label = $('#media-heading');
  const status = $('.movie-state');
  const plainClick = e => !e.ctrlKey && !e.altKey && !e.metaKey && !e.shiftKey && e.button === 0;
  const contact = $('#contact-form');
  const frame = contact.querySelector('iframe');
  for (const trigger of all('[data-feedback]')) trigger.addEventListener('click', event => {
    if (!plainClick(event)) return;
    event.preventDefault();
    if (!frame.hasAttribute('src')) frame.src = trigger.href + '?embedded=true&hl=' + language;
    contact.showModal();
  });
  $('.dismiss').addEventListener('click', () => contact.close());
  contact.addEventListener('close', () => frame.removeAttribute('src'));
  addEventListener('pagehide', () => { if (contact.open) contact.close(); });
  let current = 0;
  function openMedia(isMovie) {
    movie.hidden = !isMovie;
    still.hidden = isMovie;
    if (!dialog.open) dialog.showModal();
  }
  function showFrame(index) {
    current = (index + shots.length) % shots.length;
    const target = shots[current];
    image.src = target.href;
    image.alt = target.querySelector('img').alt;
    label.textContent = target.querySelector('span').textContent;
    $('.position').textContent = (current + 1) + ' / ' + shots.length;
    openMedia(false);
  }
  shots.forEach((shot, index) => shot.addEventListener('click', e => {
    if (!plainClick(e)) return;
    e.preventDefault();
    showFrame(index);
  }));
  $('.still .prev').addEventListener('click', () => showFrame(current - 1));
  $('.still .next').addEventListener('click', () => showFrame(current + 1));
  dialog.addEventListener('keydown', e => {
    if (still.hidden) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      showFrame(current + (e.key === 'ArrowRight' ? 1 : -1));
    }
  });
  function unavailable() {
    if (movie.hidden || !dialog.open) return;
    status.textContent = language === 'ru' ? 'Не удалось загрузить видео.' : 'The video could not load.';
  }
  video.addEventListener('error', unavailable);
  video.addEventListener('playing', () => { status.textContent = '0:33'; });
  $('[data-movie]').addEventListener('click', e => {
    if (!plainClick(e)) return;
    e.preventDefault();
    label.textContent = language === 'ru' ? 'Трейлер LUMEN' : 'LUMEN trailer';
    status.textContent = '0:33';
    openMedia(true);
    for (const track of all('video track')) {
      if (!track.hasAttribute('src')) track.src = track.dataset.src;
    }
    if (!video.hasAttribute('src')) video.src = 'assets/lumen.mp4';
    video.play().catch(error => {
      if (error.name === 'NotSupportedError') unavailable();
    });
  });
  $('.close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    video.pause();
    if (video.hasAttribute('src')) {
      video.removeAttribute('src');
      video.load();
    }
    image.removeAttribute('src');
    movie.hidden = still.hidden = true;
  });
  addEventListener('pagehide', () => { if (dialog.open) dialog.close(); });
})();
