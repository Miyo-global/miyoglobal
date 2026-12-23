(() => {
  const hero = document.querySelector('section[data-hero]');
  const photo = hero.querySelector('[data-hero-photo]');
  const footer = hero.querySelector('.content-frame.grid');
  hero.querySelector('h1').closest('.content-frame').parentElement.classList.add('hero-copy');
  footer.classList.add('hero-footer');

  // Keep the original image for reduced motion, loading and playback failures.
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.loop = true;
  video.autoplay = true;

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'hero-video-toggle';
  function updateControl() {
    toggle.setAttribute('aria-label', video.paused ? 'Play background video' : 'Pause background video');
    toggle.classList.toggle('is-paused', video.paused);
  }

  video.addEventListener('playing', () => {
    video.classList.add('is-playing');
    updateControl();
  });
  video.addEventListener('pause', updateControl);
  video.addEventListener('error', () => {
    video.remove();
    toggle.remove();
  });
  toggle.addEventListener('click', () => {
    if (video.paused) video.play().catch(updateControl);
    else video.pause();
  });

  updateControl();
  footer.lastElementChild.append(toggle);
  photo.append(video);
  video.src = '/home/assets/hero/office-meeting.mp4';
})();
