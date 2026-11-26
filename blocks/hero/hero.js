const AUTOPLAY_MS = 2000;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

/**
 * Builds one slide from an authored row: the row's picture becomes the
 * background and the remaining cell content becomes the slide text.
 * @param {Element} row Authored block row
 * @param {number} index Slide index
 * @param {number} total Number of slides
 * @returns {Element} The slide element
 */
function buildSlide(row, index, total) {
  const picture = row.querySelector('picture');
  const cells = [...row.children];
  const textCell = cells.find((cell) => !cell.contains(picture)) || cells[0];

  const slide = document.createElement('li');
  slide.className = 'hero-slide';
  slide.setAttribute('role', 'group');
  slide.setAttribute('aria-roledescription', 'slide');
  slide.setAttribute('aria-label', `${index + 1} of ${total}`);

  if (picture) {
    const img = picture.querySelector('img');
    if (img) {
      // only the first slide image is on the LCP path
      img.loading = index === 0 ? 'eager' : 'lazy';
      if (index === 0) img.setAttribute('fetchpriority', 'high');
    }
    slide.append(picture);
  }

  const content = document.createElement('div');
  content.className = 'hero-slide-content';
  if (textCell) content.append(...textCell.childNodes);
  content.querySelectorAll('p:empty').forEach((p) => p.remove());
  slide.append(content);
  return slide;
}

/**
 * Builds slider controls: progress buttons, counter and play/pause toggle.
 * @param {number} total Number of slides
 * @returns {Element} The controls element
 */
function buildControls(total) {
  const controls = document.createElement('div');
  controls.className = 'hero-controls';

  const progress = document.createElement('div');
  progress.className = 'hero-progress';
  for (let i = 0; i < total; i += 1) {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'hero-dot';
    dot.setAttribute('aria-label', `Go to slide ${i + 1} of ${total}`);
    progress.append(dot);
  }

  const counter = document.createElement('span');
  counter.className = 'hero-counter';

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'hero-toggle';

  controls.append(progress, counter, toggle);
  return controls;
}

/**
 * Decorates the hero block as an accessible, auto-playing slider
 * @param {Element} block The hero block element
 */
export default function decorate(block) {
  const rows = [...block.children];
  if (!rows.length) return;

  const total = rows.length;
  const slides = rows.map((row, i) => buildSlide(row, i, total));

  const list = document.createElement('ul');
  list.className = 'hero-slides';
  list.append(...slides);
  block.textContent = '';
  block.append(list);

  if (total < 2) return;

  block.setAttribute('role', 'region');
  block.setAttribute('aria-roledescription', 'carousel');
  block.setAttribute('aria-label', 'Featured promotions');

  const controls = buildControls(total);
  block.append(controls);
  const dots = [...controls.querySelectorAll('.hero-dot')];
  const counter = controls.querySelector('.hero-counter');
  const toggle = controls.querySelector('.hero-toggle');

  let current = 0;
  let timer;
  let userPaused = reducedMotion.matches;
  let hovered = false;

  const isPlaying = () => !userPaused && !hovered;

  const goTo = (index) => {
    current = (index + total) % total;
    slides.forEach((slide, i) => {
      const active = i === current;
      slide.classList.toggle('active', active);
      slide.inert = !active;
      slide.setAttribute('aria-hidden', active ? 'false' : 'true');
    });
    dots.forEach((dot, i) => {
      if (i === current) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    });
    counter.textContent = `${String(current + 1).padStart(2, '0')}/${String(total).padStart(2, '0')}`;
  };

  const stop = () => {
    clearInterval(timer);
    timer = undefined;
  };

  const sync = () => {
    stop();
    const playing = isPlaying();
    block.dataset.playing = playing;
    // announce slide changes only when the user is in control
    list.setAttribute('aria-live', userPaused ? 'polite' : 'off');
    toggle.dataset.state = userPaused ? 'paused' : 'playing';
    toggle.setAttribute('aria-label', userPaused ? 'Play slideshow' : 'Pause slideshow');
    if (playing) timer = setInterval(() => goTo(current + 1), AUTOPLAY_MS);
  };

  dots.forEach((dot, i) => dot.addEventListener('click', () => {
    goTo(i);
    sync();
  }));

  toggle.addEventListener('click', () => {
    userPaused = !userPaused;
    sync();
  });

  // pause while the pointer or keyboard focus is inside the slider
  block.addEventListener('mouseenter', () => { hovered = true; sync(); });
  block.addEventListener('mouseleave', () => { hovered = false; sync(); });
  block.addEventListener('focusin', () => { hovered = true; sync(); });
  block.addEventListener('focusout', (e) => {
    if (!block.contains(e.relatedTarget)) {
      hovered = false;
      sync();
    }
  });

  goTo(0);
  sync();
}
