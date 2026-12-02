import { createElement, prefersReducedMotion } from '../utils.js';

function createArrow(direction, label) {
  return createElement('button', `carousel-arrow carousel-${direction}`, '', {
    type: 'button',
    'aria-label': label,
  });
}

export default function initCarousel(block, track, label = 'Carousel') {
  track.classList.add('carousel-track');
  block.setAttribute('role', 'region');
  block.setAttribute('aria-label', label);
  track.setAttribute('aria-label', label);
  track.tabIndex = 0;

  const thumb = createElement('span', 'carousel-thumb');
  const progress = createElement('div', 'carousel-progress', '', { 'aria-hidden': 'true' });
  progress.append(thumb);

  const prev = createArrow('prev', `Previous ${label}`);
  const next = createArrow('next', `Next ${label}`);
  const controls = createElement('div', 'carousel-controls');
  controls.append(progress, prev, next);
  block.append(controls);

  const update = () => {
    const { scrollWidth, clientWidth, scrollLeft } = track;
    const max = scrollWidth - clientWidth;
    controls.hidden = max <= 1;
    thumb.style.width = `${(clientWidth / scrollWidth) * 100}%`;
    thumb.style.left = `${(scrollLeft / scrollWidth) * 100}%`;
    prev.disabled = scrollLeft <= 1;
    next.disabled = scrollLeft >= max - 1;
  };

  const scrollByItem = (direction) => {
    const first = track.firstElementChild;
    if (!first) return;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    track.scrollBy({
      left: direction * (first.getBoundingClientRect().width + gap),
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });
  };

  prev.addEventListener('click', () => scrollByItem(-1));
  next.addEventListener('click', () => scrollByItem(1));

  let frame;
  track.addEventListener('scroll', () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(update);
  }, { passive: true });

  new ResizeObserver(update).observe(track);
  update();
}
