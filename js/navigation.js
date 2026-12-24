/**
 * REVERA METABOLIC HEALTH — Sticky Navigation, Smooth Scroll & Mobile Drawer
 */
(function () {
  'use strict';

  function initNavigation() {
    const header = document.getElementById('site-header');
    const toggle = document.querySelector('.js-nav-toggle');
    const drawer = document.getElementById('mobile-nav-drawer');

    if (header) {
      const updateHeaderScroll = () => {
        header.classList.toggle('is-scrolled', window.scrollY > 18);
      };
      updateHeaderScroll();
      window.addEventListener('scroll', updateHeaderScroll, { passive: true });
    }

    function setDrawerOpen(open) {
      if (!drawer || !toggle) return;
      drawer.classList.toggle('is-open', open);
      drawer.setAttribute('aria-hidden', String(!open));
      toggle.setAttribute('aria-expanded', String(open));
      document.body.style.overflow = open ? 'hidden' : '';
    }

    if (toggle && drawer) {
      toggle.addEventListener('click', () => {
        const isOpen = drawer.classList.contains('is-open');
        setDrawerOpen(!isOpen);
      });

      drawer.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', () => setDrawerOpen(false));
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && drawer.classList.contains('is-open')) {
          setDrawerOpen(false);
          toggle.focus();
        }
      });
    }

    // Highlight active homepage section on scroll
    if (document.body.dataset.page === 'home') {
      const sectionIds = ['hero', 'about', 'coach', 'services', 'calculators', 'testimonials', 'booking'];
      const navLinks = Array.from(document.querySelectorAll('.nav-links .nav-link'));
      const sections = sectionIds
        .map((id) => document.getElementById(id))
        .filter(Boolean);

      if ('IntersectionObserver' in window && sections.length) {
        const observer = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (!entry.isIntersecting) return;
              const targetHash = '#' + entry.target.id;
              navLinks.forEach((lnk) => {
                const href = lnk.getAttribute('href') || '';
                lnk.classList.toggle('is-active', href === targetHash);
              });
            });
          },
          { rootMargin: '-35% 0px -55% 0px', threshold: 0 }
        );
        sections.forEach((sec) => observer.observe(sec));
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initNavigation);
  } else {
    initNavigation();
  }
})();
