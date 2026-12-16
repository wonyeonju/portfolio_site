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
