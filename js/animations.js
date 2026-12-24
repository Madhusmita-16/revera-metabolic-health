/**
 * REVERA METABOLIC HEALTH — Scroll Progress, Masked Text Reveals & Motion Observer
 */
(function () {
  'use strict';

  function splitWordsForReveal(el) {
    if (el.dataset.wordsReady === 'true') return;
    const text = (el.textContent || '').trim().replace(/\s+/g, ' ');
    if (!text) return;

    el.setAttribute('aria-label', text);
    const words = text.split(' ');
    el.innerHTML = words
      .map((word, idx) => {
        const delay = Math.min(idx * 95, 920);
        const safe = word
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;');
        return `<span class="word-mask" aria-hidden="true"><span class="word-inner" style="--word-delay:${delay}ms">${safe}</span></span>`;
      })
      .join(' ');
    el.dataset.wordsReady = 'true';
  }

  function prepareStaggerGroups() {
    document.querySelectorAll('.stagger-children').forEach((container) => {
      Array.from(container.children).forEach((child, idx) => {
        child.style.setProperty('--stagger-delay', `${Math.min(idx * 75, 520)}ms`);
      });
    });
  }

  function animateCountUp(el) {
    if (el.dataset.counted === 'true') return;
    el.dataset.counted = 'true';
    const target = Number(el.dataset.target || 0);
    const suffix = el.dataset.suffix || '';
    if (!Number.isFinite(target) || target <= 0) return;

    const duration = 1400;
    const start = performance.now();

    function step(now) {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const value = Math.round(eased * target);
      el.textContent = value + suffix;
      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        el.textContent = target + suffix;
      }
    }

    el.textContent = '0' + suffix;
    requestAnimationFrame(step);
  }

  function initAnimations() {
    const progressEl = document.querySelector('.scroll-progress');
    if (progressEl) {
      const updateProgress = () => {
        const doc = document.documentElement;
        const max = doc.scrollHeight - window.innerHeight;
        const pct = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
        progressEl.style.width = pct.toFixed(2) + '%';
      };
      updateProgress();
      window.addEventListener('scroll', updateProgress, { passive: true });
    }

    document.querySelectorAll('.text-animate').forEach(splitWordsForReveal);
    prepareStaggerGroups();

    const targets = document.querySelectorAll(
      '.text-animate, .reveal-up, .reveal-left, .reveal-right, .reveal-scale, .stagger-children, .section-head-split, .section-head-center, .js-count-up, .svg-draw-path, .ambient-nodes-svg'
    );

    if (!targets.length) return;

    if (!('IntersectionObserver' in window)) {
      targets.forEach((el) => {
        el.classList.add('is-visible');
        if (el.classList.contains('js-count-up')) animateCountUp(el);
      });
    } else {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              if (entry.target.classList.contains('js-count-up')) {
                animateCountUp(entry.target);
              }
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12, rootMargin: '0px 0px -28px 0px' }
      );

      targets.forEach((el) => observer.observe(el));
    }

    // Trigger above-the-fold hero elements immediately after paint
    requestAnimationFrame(() => {
      document.querySelectorAll('#hero .text-animate, #hero .reveal-up, #hero .reveal-scale, #hero .stagger-children, .page-hero .text-animate, .page-hero .reveal-up').forEach((el) => {
        el.classList.add('is-visible');
      });
    });

    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = window.matchMedia && window.matchMedia('(pointer: fine)').matches;

    // Interactive radial card spotlight (desktop fine-pointer only)
    if (finePointer && !reducedMotion) {
      document.querySelectorAll('.service-categories-stack, .pillar-stack').forEach((group) => {
        group.addEventListener('pointermove', (e) => {
          const card = e.target.closest('.service-subcard, .pillar-card');
          if (!card) return;
          const rect = card.getBoundingClientRect();
          card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
          card.style.setProperty('--my', `${e.clientY - rect.top}px`);
        });
      });

      // Lightweight desktop-only ambient parallax for decorative orbs
      const parallaxEls = Array.from(document.querySelectorAll('.js-parallax'));
      if (parallaxEls.length && window.innerWidth >= 960) {
        let ticking = false;
        const updateParallax = () => {
          ticking = false;
          if (window.innerWidth < 960) return;
          const vh = window.innerHeight;
          parallaxEls.forEach((el) => {
            const speed = Number(el.dataset.speed || 0.06);
            const rect = el.parentElement ? el.parentElement.getBoundingClientRect() : el.getBoundingClientRect();
            const offset = (rect.top - vh * 0.5) * speed;
            el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
          });
        };
        window.addEventListener('scroll', () => {
          if (!ticking) {
            ticking = true;
            requestAnimationFrame(updateParallax);
          }
        }, { passive: true });
      }
    }

    // Subtle settle animation when calculator metrics update
    if (!reducedMotion && 'MutationObserver' in window) {
      const metricSelectors = '[data-bmi-value], [data-bmr-value], [data-cal-tdee], [data-whtr-value], [data-iw-range], [data-macro-kcal]';
      document.querySelectorAll(metricSelectors).forEach((el) => {
        const mo = new MutationObserver(() => {
          el.classList.remove('is-metric-updated');
          void el.offsetWidth;
          el.classList.add('is-metric-updated');
        });
        mo.observe(el, { childList: true, characterData: true, subtree: true });
      });
    }

    // Hero Right-Side Semicircle Light-Flash Auto-Shifting Motion Graphic (All 18 Images)
    const heroArc = document.querySelector('[data-hero-arc]');
    if (heroArc) {
      const nodes = Array.from(heroArc.querySelectorAll('.hero-arc-node'));
      const flashEl = heroArc.querySelector('.js-arc-flash');
      const total = nodes.length;
      if (total >= 5) {
        let head = 0;
        let paused = false;

        const triggerFlash = () => {
          if (!flashEl || reducedMotion) return;
          flashEl.classList.remove('is-flashing');
          void flashEl.offsetWidth;
          flashEl.classList.add('is-flashing');
        };

        const heroEl = document.getElementById('hero');
        const bgEl = heroEl?.querySelector('.js-hero-bg');
        const bgImgEl = heroEl?.querySelector('.js-hero-bg-img');

        const syncHeroBackground = (activeNode, animateSwap) => {
          const activeImg = activeNode?.querySelector('img');
          const src = activeImg?.getAttribute('src');
          if (!heroEl || !bgEl || !bgImgEl || !src) return;
          if (bgImgEl.getAttribute('src') === src) return;

          const applySrc = () => {
            bgImgEl.src = src;
            bgImgEl.alt = activeImg.getAttribute('alt') || '';
            bgImgEl.style.objectPosition = 'center center';
            bgEl.classList.add('is-active');
            heroEl.classList.add('has-bg-reflect');
            bgImgEl.classList.remove('is-swapping');
          };

          if (animateSwap && !reducedMotion) {
            bgImgEl.classList.add('is-swapping');
            setTimeout(applySrc, 180);
          } else {
            applySrc();
          }
        };

        const renderArc = (animateSwap) => {
          nodes.forEach((node, idx) => {
            const offset = (idx - head + total) % total;
            let slot = 'parked';
            if (offset === 0) slot = '0';
            else if (offset === 1) slot = '1';
            else if (offset === 2) slot = '2';
            else if (offset === 3) slot = 'exit';
            else if (offset === total - 1) slot = '4';
            else if (offset === total - 2) slot = '3';
            else if (offset === total - 3) slot = 'enter';

            node.setAttribute('data-arc-slot', slot);
            node.setAttribute('aria-hidden', slot === 'parked' || slot === 'enter' || slot === 'exit' ? 'true' : 'false');
          });
          syncHeroBackground(nodes[head], animateSwap);
          triggerFlash();
        };

        nodes.forEach((node, idx) => {
          node.addEventListener('click', () => {
            head = idx;
            renderArc(true);
          });
        });

        heroArc.addEventListener('mouseenter', () => { paused = true; });
        heroArc.addEventListener('mouseleave', () => { paused = false; });

        renderArc(false);

        if (!reducedMotion) {
          setInterval(() => {
            if (paused || document.hidden) return;
            head = (head - 1 + total) % total;
            renderArc(true);
          }, 3400);
        }
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAnimations);
  } else {
    initAnimations();
  }
})();
