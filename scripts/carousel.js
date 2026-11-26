const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function createArrow(direction, label) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `carousel-arrow carousel-${direction}`;
  button.setAttribute('aria-label', label);
  return button;
}

/**
 * Turns a list into a scroll-snap carousel with a progress bar and prev/next arrows.
 * Controls are hidden when all items fit. Styles live in styles.css (.carousel-*).
 * @param {Element} block The block element that will hold the controls
 * @param {Element} track The scrollable list whose children are the items
 * @param {string} [label] Accessible name of the scrollable list
 */
export default function initCarousel(block, track, label = 'Carousel') {
  track.classList.add('carousel-track');
  track.setAttribute('role', 'region');
  track.setAttribute('aria-label', label);
  track.tabIndex = 0;

  const controls = document.createElement('div');
  controls.className = 'carousel-controls';

  // the progress bar is purely visual, scroll position is conveyed by the list itself
  const progress = document.createElement('div');
  progress.className = 'carousel-progress';
  progress.setAttribute('aria-hidden', 'true');
  const thumb = document.createElement('span');
  thumb.className = 'carousel-thumb';
  progress.append(thumb);

  const prev = createArrow('prev', `Previous ${label}`);
  const next = createArrow('next', `Next ${label}`);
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
      behavior: reducedMotion.matches ? 'auto' : 'smooth',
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
