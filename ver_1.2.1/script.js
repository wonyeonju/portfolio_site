// Open and close the mobile menu on both pages.
const menu = document.querySelector('#mobile-menu');
const menuButton = document.querySelector('.mobile-menu-toggle');
const mobileWidth = window.matchMedia('(max-width: 599px)');

function openMenu() {
  if (!mobileWidth.matches || menu.open) return;
  menu.showModal();
  menuButton.setAttribute('aria-expanded', 'true');
  document.body.classList.add('menu-open');
}

function closeMenu() {
  if (menu.open) menu.close();
}

menuButton.addEventListener('click', openMenu);
menu.querySelectorAll('[data-close-menu]').forEach(button => {
  button.addEventListener('click', closeMenu);
});

// A click on the backdrop is outside the dialog's rectangle.
menu.addEventListener('click', event => {
  if (event.target !== menu) return;
  const rect = menu.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right ||
      event.clientY < rect.top || event.clientY > rect.bottom) closeMenu();
});

menu.querySelector('.main-page-link').addEventListener('click', closeMenu);

menu.addEventListener('close', () => {
  menuButton.setAttribute('aria-expanded', 'false');
  document.body.classList.remove('menu-open');
});

// If a phone is rotated/resized to a larger layout, close any open dialog.
mobileWidth.addEventListener('change', event => {
  if (!event.matches) closeMenu();
});

// On desktop, the site logo should reset the independent work panel.
if (document.body.classList.contains('landing')) {
  document.querySelector('.site-header > a').addEventListener('click', () => {
    document.querySelector('.work-scroll').scrollTo({ top: 0 });
  });
}

// DAY 47 — Process carousel and step-detail modal (project page only).
const processSection = document.querySelector('.process-section');
if (processSection) {
  const track = processSection.querySelector('.step-track');
  const cards = [...track.querySelectorAll('.step-card')];
  const stepButtons = [...processSection.querySelectorAll('[data-step-index]')];
  const autoButton = processSection.querySelector('[data-carousel-auto]');
  const detailDialog = document.querySelector('#step-detail');
  const detailTitle = detailDialog.querySelector('#step-dialog-title');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const intervalMs = 8000;
  let current = 0;
  let autoEnabled = !reducedMotion.matches;
  let hovered = false;
  let focused = false;
  let visible = false;
  let timer;
  let settleTimer;
  let opener = null;
  let savedScrollY = 0;
  let savedScrollX = 0;

  // Compute destinations from the actual responsive card sizes, not fixed pixels.
  function stepOffset(index) {
    return cards[index].offsetLeft - cards[0].offsetLeft;
  }

  function nearestStep() {
    return cards.reduce((best, card, index) =>
      Math.abs(stepOffset(index) - track.scrollLeft) <
      Math.abs(stepOffset(best) - track.scrollLeft) ? index : best, 0);
  }

  function updateStep(index) {
    current = index;
    stepButtons.forEach((button, i) => {
      if (i === index) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
  }

  function goToStep(index, motion = true) {
    const next = (index + cards.length) % cards.length;
    const wrap = Math.abs(next - current) > 1;
    const behavior = motion && !wrap && !reducedMotion.matches ? 'smooth' : 'instant';
    updateStep(next);
    track.scrollTo({ left: stepOffset(next), behavior });
    scheduleAuto();
  }

  function updateAutoButton() {
    autoButton.dataset.playing = String(autoEnabled);
    autoButton.setAttribute('aria-label', autoEnabled ? 'Pause automatic carousel' : 'Play automatic carousel');
  }

  function scheduleAuto() {
    clearTimeout(timer);
    if (!autoEnabled || hovered || focused || !visible || document.hidden ||
        detailDialog.open || menu.open || cards.length < 2) return;
    timer = setTimeout(() => goToStep(current + 1), intervalMs);
  }

  processSection.querySelector('[data-step-prev]').addEventListener('click', () => goToStep(current - 1));
  processSection.querySelector('[data-step-next]').addEventListener('click', () => goToStep(current + 1));
  stepButtons.forEach(button => button.addEventListener('click', () => {
    goToStep(Number(button.dataset.stepIndex));
  }));
  track.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    goToStep(current + (event.key === 'ArrowRight' ? 1 : -1));
  });

  // Support native touch / trackpad scrolling and update the current step after scrolling settles.
  track.addEventListener('scroll', () => {
    clearTimeout(timer);
    clearTimeout(settleTimer);
    settleTimer = setTimeout(() => {
      updateStep(nearestStep());
      scheduleAuto();
    }, 130);
  }, { passive: true });

  autoButton.addEventListener('click', () => {
    autoEnabled = !autoEnabled;
    // Controls themselves must never keep playback suspended. This also
    // resets stale card focus in browsers that do not focus clicked buttons.
    autoButton.focus({ preventScroll: true });
    hovered = false;
    focused = false;
    updateAutoButton();
    scheduleAuto();
  });
  // Only the reading area pauses on hover/focus. The controls are outside it,
  // so pressing Play (or an arrow/dot) does not block autoplay.
  track.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') {
      hovered = true;
      scheduleAuto();
    }
  });
  track.addEventListener('pointerleave', event => {
    if (event.pointerType === 'mouse') {
      hovered = false;
      scheduleAuto();
    }
  });
  track.addEventListener('focusin', () => { focused = true; scheduleAuto(); });
  track.addEventListener('focusout', () => {
    requestAnimationFrame(() => {
      focused = track.contains(document.activeElement);
      scheduleAuto();
    });
  });
  document.addEventListener('visibilitychange', scheduleAuto);
  reducedMotion.addEventListener('change', event => {
    if (event.matches) autoEnabled = false;
    updateAutoButton();
    scheduleAuto();
  });
  // Keep the current card aligned if the viewport changes.
  window.addEventListener('resize', () => goToStep(current, false));
  menuButton.addEventListener('click', scheduleAuto);
  menu.addEventListener('close', scheduleAuto);

  // Automatic movement occurs only while the carousel is in the visible area.
  const observer = new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    scheduleAuto();
  }, { threshold: [0, 0.01] });
  observer.observe(processSection);

  // One dialog serves all four steps. Keep the reading position and focus.
  processSection.querySelectorAll('[data-detail]').forEach(button => {
    button.addEventListener('click', () => {
      opener = button;
      savedScrollY = window.scrollY;
      savedScrollX = track.scrollLeft;
      detailTitle.textContent = `Step ${button.dataset.detail} — More Detail`;
      detailDialog.querySelector('.step-dialog-body').scrollTop = 0;
      detailDialog.showModal();
      document.body.classList.add('detail-open');
      detailDialog.querySelector('[data-close-detail]').focus({ preventScroll: true });
      clearTimeout(timer);
    });
  });
  detailDialog.querySelector('[data-close-detail]').addEventListener('click', () => detailDialog.close());
  detailDialog.addEventListener('click', event => {
    if (event.target !== detailDialog) return;
    const rect = detailDialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) detailDialog.close();
  });
  // Native dialog handles Escape; all closing methods share this event.
  detailDialog.addEventListener('close', () => {
    document.body.classList.remove('detail-open');
    track.scrollTo({ left: savedScrollX, behavior: 'instant' });
    window.scrollTo({ top: savedScrollY, behavior: 'instant' });
    if (opener) opener.focus({ preventScroll: true });
    updateStep(nearestStep());
    scheduleAuto();
  });
  updateStep(0);
  updateAutoButton();
}
