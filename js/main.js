/**
 * REVERA METABOLIC HEALTH - Global Bootstrap
 */
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    const year = String(new Date().getFullYear());
    document.querySelectorAll('[data-year]').forEach((el) => {
      el.textContent = year;
    });
  });
})();
