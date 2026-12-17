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

// DAY 48 — Process carousel and step-detail modal (project page only).
const processSection = document.querySelector('.process-section');
if (processSection) {
  const track = processSection.querySelector('.step-track');
  const cards = [...track.querySelectorAll('.step-card')];
  const stepButtons = [...processSection.querySelectorAll('[data-step-index]')];
  const autoButton = processSection.querySelector('[data-carousel-auto]');
  const detailDialog = document.querySelector('#step-detail');
  const detailTitle = detailDialog.querySelector('#step-dialog-title');
  const detailBody = detailDialog.querySelector('.step-dialog-body');
  // These are illustrative records, not claims about a real project.
  const stepDetails = [
    { title: 'Research', activity: 'Review example user comments and map the existing experience.',
      decision: 'Group recurring difficulties before choosing an area to investigate.',
      output: 'Example research notes and a list of user needs.' },
    { title: 'Define', activity: 'Group findings and formulate a testable problem statement.',
      decision: 'Prioritize the issue most closely related to the intended user task.',
      output: 'Example problem statement and success criteria.' },
    { title: 'Design', activity: 'Compare wireframes and assemble an interactive prototype.',
      decision: 'Keep essential information visible and provide optional detail on demand.',
      output: 'Example wireframe and prototype.' },
    { title: 'Validate', activity: 'Check the prototype against the expected user flow.',
      decision: 'Record problems, prioritize corrections and retest the changed behavior.',
      output: 'Example test checklist and revision log.' }
  ];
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
  let savedPageX = 0;
  let savedTrackWidth = 0;
  let savedStep = 0;
  let restoring = false;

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
    if (restoring || !autoEnabled || hovered || focused || !visible || document.hidden ||
        detailDialog.open || menu.open || cards.length < 2) return;
    timer = setTimeout(() => goToStep(current + 1), intervalMs);
  }

  processSection.querySelector('[data-step-prev]').addEventListener('click', () => goToStep(current - 1));
  processSection.querySelector('[data-step-next]').addEventListener('click', () => goToStep(current + 1));
  stepButtons.forEach(button => button.addEventListener('click', () => {
    goToStep(Number(button.dataset.stepIndex));
  }));
  track.addEventListener('keydown', event => {
    if (event.target !== track || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
    event.preventDefault();
    goToStep(current + (event.key === 'ArrowRight' ? 1 : -1));
  });

  // Support native touch / trackpad scrolling and update the current step after scrolling settles.
  track.addEventListener('scroll', () => {
    clearTimeout(timer);
    clearTimeout(settleTimer);
    settleTimer = setTimeout(() => {
      if (!detailDialog.open && !restoring) updateStep(nearestStep());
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
  track.addEventListener('focusin', event => {
    focused = true;
    // Tab can reach all four detail buttons; align a newly keyboard-focused card.
    if (!restoring && event.target.matches('[data-detail]:focus-visible')) {
      const index = Number(event.target.dataset.detail) - 1;
      if (index !== nearestStep()) goToStep(index, false);
    }
    scheduleAuto();
  });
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
  window.addEventListener('resize', () => { if (!detailDialog.open && !restoring) goToStep(current, false); });
  menuButton.addEventListener('click', scheduleAuto);
  menu.addEventListener('close', scheduleAuto);

  // Automatic movement occurs only while the carousel is in the visible area.
  const observer = new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    scheduleAuto();
  }, { threshold: [0, 0.01] });
  observer.observe(processSection);

  // One dialog serves all four steps. Preserve both the location and selected state.
  processSection.querySelectorAll('[data-detail]').forEach(button => {
    button.addEventListener('click', () => {
      if (detailDialog.open || restoring) return;
      const detail = stepDetails[Number(button.dataset.detail) - 1];
      if (!detail) return;
      clearTimeout(timer);
      clearTimeout(settleTimer);
      // Stop any active smooth scroll before taking the snapshot.
      track.scrollTo({ left: track.scrollLeft, behavior: 'instant' });
      opener = button;
      savedScrollY = window.scrollY;
      savedPageX = window.scrollX;
      savedScrollX = track.scrollLeft;
      savedTrackWidth = track.clientWidth;
      savedStep = nearestStep();
      updateStep(savedStep);
      detailTitle.textContent = `Step ${button.dataset.detail} — ${detail.title}`;
      detailDialog.querySelector('#detail-activity').textContent = detail.activity;
      detailDialog.querySelector('#detail-decision').textContent = detail.decision;
      detailDialog.querySelector('#detail-output').textContent = detail.output;
      detailDialog.showModal();
      document.body.classList.add('detail-open');
      detailBody.scrollTop = 0;
      // The title is the starting point; Tab reaches Close and the scrollable content.
      detailTitle.focus({ preventScroll: true });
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
    restoring = true;
    clearTimeout(timer);
    clearTimeout(settleTimer);
    document.body.classList.remove('detail-open');
    if (opener) opener.focus({ preventScroll: true });
    // If screen width changed inside the modal, restore the same step, not stale pixels.
    const destination = track.clientWidth === savedTrackWidth ? savedScrollX : stepOffset(savedStep);
    track.scrollTo({ left: destination, behavior: 'instant' });
    window.scrollTo({ left: savedPageX, top: savedScrollY, behavior: 'instant' });
    updateStep(savedStep);
    focused = track.contains(document.activeElement);
    restoring = false;
    scheduleAuto();
  });
  updateStep(0);
  updateAutoButton();
}
