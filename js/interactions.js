/**
 * REVERA METABOLIC HEALTH — Interactive Controls
 * - Expandable service overview cards
 * - Testimonials horizontal carousel
 * - Contact Form validation & POST /api/contact submission
 * - FAQ accordion & About Coach local preview editor
 */
(function () {
  'use strict';

  function initServiceToggles() {
    document.querySelectorAll('.js-expand-service').forEach((btn) => {
      btn.addEventListener('click', () => {
        const card = btn.closest('.service-subcard');
        if (!card) return;
        const expanded = card.classList.toggle('is-expanded');
        btn.setAttribute('aria-expanded', String(expanded));
        btn.textContent = expanded ? 'Hide Overview −' : 'Quick Overview +';
      });
    });

    document.querySelectorAll('.js-toggle-category').forEach((btn) => {
      btn.addEventListener('click', () => {
        const categoryCard = btn.closest('.service-category-card');
        if (!categoryCard) return;
        const expanded = categoryCard.classList.toggle('is-expanded');
        btn.setAttribute('aria-expanded', String(expanded));
        btn.textContent = expanded ? 'Show Less' : 'View Category Guide';
      });
    });
  }

  function initTestimonialCarousel() {
    document.querySelectorAll('[data-testimonial-carousel]').forEach((shell) => {
      const track = shell.querySelector('.carousel-track');
      const prevBtn = shell.querySelector('.js-carousel-prev');
      const nextBtn = shell.querySelector('.js-carousel-next');
      const statusEl = shell.querySelector('.js-carousel-status');
      const dots = Array.from(shell.querySelectorAll('.js-carousel-dot'));
      const cards = Array.from(shell.querySelectorAll('.result-card'));
      if (!track || !cards.length) return;

      const getPerView = () => {
        if (window.innerWidth <= 680) return 1;
        if (window.innerWidth <= 960) return 2;
        return 3;
      };

      const getStepWidth = () => {
        const firstCard = cards[0];
        const perView = getPerView();
        const gap = 20;
        return (firstCard.getBoundingClientRect().width + gap) * perView;
      };

      const updateIndicator = () => {
        const perView = getPerView();
        const cardW = cards[0].getBoundingClientRect().width + 20;
        const firstIdx = Math.max(0, Math.min(cards.length - 1, Math.round(track.scrollLeft / Math.max(1, cardW))));
        const endIdx = Math.min(cards.length, firstIdx + perView);
        if (statusEl) {
          statusEl.textContent = `Showing ${firstIdx + 1}–${endIdx} of ${cards.length} verified client results`;
        }
        const activeGroup = Math.min(dots.length - 1, Math.floor(firstIdx / perView));
        dots.forEach((d, i) => d.classList.toggle('is-active', i === activeGroup));
      };

      prevBtn?.addEventListener('click', () => {
        if (track.scrollLeft <= 4) {
          track.scrollTo({ left: track.scrollWidth, behavior: 'smooth' });
        } else {
          track.scrollBy({ left: -getStepWidth(), behavior: 'smooth' });
        }
      });

      nextBtn?.addEventListener('click', () => {
        if (track.scrollLeft + track.clientWidth >= track.scrollWidth - 8) {
          track.scrollTo({ left: 0, behavior: 'smooth' });
        } else {
          track.scrollBy({ left: getStepWidth(), behavior: 'smooth' });
        }
      });

      dots.forEach((dot, idx) => {
        dot.addEventListener('click', () => {
          const cardW = cards[0].getBoundingClientRect().width + 20;
          const targetLeft = idx * getPerView() * cardW;
          track.scrollTo({ left: targetLeft, behavior: 'smooth' });
        });
      });

      track.addEventListener('scroll', updateIndicator, { passive: true });
      window.addEventListener('resize', updateIndicator);
      updateIndicator();
    });
  }

  function initResultLightbox() {
    const modal = document.getElementById('result-lightbox');
    if (!modal) return;

    const cards = Array.from(document.querySelectorAll('.result-card'));
    if (!cards.length) return;

    const items = cards.map((card) => {
      const img = card.querySelector('img');
      const titleEl = card.querySelector('.result-card__title');
      return {
        src: img?.getAttribute('src') || '',
        alt: img?.getAttribute('alt') || 'Client Result',
        title: titleEl?.textContent?.trim() || 'Client Result'
      };
    });

    const titleOut = modal.querySelector('.js-lb-title');
    const countOut = modal.querySelector('.js-lb-count');
    const viewport = modal.querySelector('.js-lb-viewport');
    const imgOut = modal.querySelector('.js-lb-img');
    const zoomBtn = modal.querySelector('.js-lb-zoom');
    const prevBtn = modal.querySelector('.js-lb-prev');
    const nextBtn = modal.querySelector('.js-lb-next');
    const closeBtn = modal.querySelector('.js-lb-close');

    let currentIdx = 0;

    function renderItem(idx) {
      currentIdx = (idx + items.length) % items.length;
      const item = items[currentIdx];
      if (imgOut) {
        imgOut.src = item.src;
        imgOut.alt = item.alt;
      }
      if (titleOut) titleOut.textContent = item.title;
      if (countOut) countOut.textContent = `Result ${currentIdx + 1} of ${items.length}`;
      if (viewport) viewport.scrollTo({ top: 0, left: 0 });
    }

    function openAt(idx) {
      renderItem(idx);
      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      closeBtn?.focus();
    }

    function closeModal() {
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      if (viewport) viewport.classList.remove('is-zoomed');
      if (zoomBtn) zoomBtn.textContent = 'Zoom In (145%)';
    }

    cards.forEach((card, idx) => {
      card.addEventListener('click', () => openAt(idx));
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openAt(idx);
        }
      });
    });

    function toggleZoom() {
      if (!viewport) return;
      const zoomed = viewport.classList.toggle('is-zoomed');
      if (zoomBtn) zoomBtn.textContent = zoomed ? 'Fit Width' : 'Zoom In (145%)';
    }

    zoomBtn?.addEventListener('click', toggleZoom);
    imgOut?.addEventListener('click', toggleZoom);

    prevBtn?.addEventListener('click', () => renderItem(currentIdx - 1));
    nextBtn?.addEventListener('click', () => renderItem(currentIdx + 1));
    closeBtn?.addEventListener('click', closeModal);

    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });

    document.addEventListener('keydown', (e) => {
      if (!modal.classList.contains('is-open')) return;
      if (e.key === 'Escape') closeModal();
      if (e.key === 'ArrowLeft') renderItem(currentIdx - 1);
      if (e.key === 'ArrowRight') renderItem(currentIdx + 1);
    });
  }

  function initContactForms() {
    document.querySelectorAll('.js-contact-form').forEach((form) => {
      const nameIn = form.querySelector('[name="fullName"]');
      const emailIn = form.querySelector('[name="email"]');
      const phoneIn = form.querySelector('[name="phone"]');
      const subjectIn = form.querySelector('[name="subject"]');
      const messageIn = form.querySelector('[name="message"]');
      const consentIn = form.querySelector('[name="privacyConsent"]');
      const statusEl = form.querySelector('.js-contact-status');
      const submitBtn = form.querySelector('[type="submit"]');

      function setErr(field, msg) {
        const el = form.querySelector(`[data-ct-err="${field}"]`);
        if (el) el.textContent = msg || '';
      }

      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (statusEl) {
          statusEl.className = 'form-status-banner js-contact-status';
          statusEl.textContent = '';
        }

        const fullName = (nameIn?.value || '').trim();
        const email = (emailIn?.value || '').trim();
        const phone = (phoneIn?.value || '').trim();
        const subject = (subjectIn?.value || '').trim();
        const message = (messageIn?.value || '').trim();
        const privacyConsent = Boolean(consentIn?.checked);

        ['fullName', 'email', 'phone', 'subject', 'message', 'privacyConsent'].forEach((k) => setErr(k, ''));

        let ok = true;
        if (fullName.length < 2) {
          setErr('fullName', 'Full name is required.');
          ok = false;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          setErr('email', 'Please enter a valid email address.');
          ok = false;
        }
        if (phone.replace(/\D/g, '').length < 8) {
          setErr('phone', 'Please enter a valid phone number.');
          ok = false;
        }
        if (!subject) {
          setErr('subject', 'Please select a subject.');
          ok = false;
        }
        if (message.length < 5) {
          setErr('message', 'Please enter your message.');
          ok = false;
        }
        if (!privacyConsent) {
          setErr('privacyConsent', 'Please confirm privacy consent before sending.');
          ok = false;
        }
        if (!ok) return;

        const origText = submitBtn ? submitBtn.textContent : '';
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = 'Sending...';
        }

        try {
          const res = await fetch('/api/contact', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ fullName, email, phone, subject, message, privacyConsent })
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            if (data.field) setErr(data.field, data.error);
            if (statusEl) {
              statusEl.textContent = data.error || 'Unable to send message. Please check the fields and try again.';
              statusEl.classList.add('is-error');
            }
            return;
          }

          if (statusEl) {
            statusEl.textContent = `Thank you, ${fullName}. Your message (${data.inquiryRef}) has been received and we will respond shortly.`;
            statusEl.classList.add('is-success');
          }
          form.reset();
        } catch {
          if (statusEl) {
            statusEl.textContent = 'Message could not be sent because the server is offline. Please start the Node server or reach out via direct email.';
            statusEl.classList.add('is-error');
          }
        } finally {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = origText;
          }
        }
      });
    });
  }

  function initFaqAccordions() {
    document.querySelectorAll('[data-faq]').forEach((list) => {
      list.querySelectorAll('.faq-item').forEach((item) => {
        const trigger = item.querySelector('.faq-trigger');
        const icon = item.querySelector('.faq-icon');
        if (!trigger) return;
        trigger.addEventListener('click', () => {
          const open = item.classList.toggle('is-open');
          trigger.setAttribute('aria-expanded', String(open));
          if (icon) icon.textContent = open ? '−' : '+';
        });
      });
    });
  }

  function initProfileEditor() {
    const form = document.querySelector('.js-profile-editor');
    if (!form) return;
    const fields = [
      ['#edit-name', '#profile-display-name'],
      ['#edit-designation', '#profile-designation'],
      ['#edit-qual', '#profile-qual'],
      ['#edit-cert', '#profile-cert'],
      ['#edit-exp', '#profile-exp'],
      ['#edit-spec', '#profile-spec']
    ];
    form.addEventListener('input', () => {
      fields.forEach(([inSel, outSel]) => {
        const input = form.querySelector(inSel);
        const output = document.querySelector(outSel);
        if (input && output && input.value.trim()) {
          output.textContent = input.value.trim();
        }
      });
    });
  }

  function initCardDeck() {
    document.querySelectorAll('[data-card-deck]').forEach((deck) => {
      const stage = deck.querySelector('.js-deck-stage');
      const cards = Array.from(deck.querySelectorAll('.card-deck__card'));
      if (!stage || cards.length < 2) return;

      let head = 0;
      let isAnimating = false;

      function updateLayout() {
        cards.forEach((card, idx) => {
          const offset = (idx - head + cards.length) % cards.length;
          if (offset <= 3) {
            card.setAttribute('data-pos', String(offset));
            card.setAttribute('aria-hidden', offset === 0 ? 'false' : 'true');
          } else {
            card.setAttribute('data-pos', 'back');
            card.setAttribute('aria-hidden', 'true');
          }
        });
      }

      function nextCard() {
        if (isAnimating) return;
        isAnimating = true;
        const frontCard = cards[head];
        frontCard.classList.add('is-sending-back');
        setTimeout(() => {
          frontCard.classList.remove('is-sending-back');
          head = (head + 1) % cards.length;
          updateLayout();
          isAnimating = false;
        }, 230);
      }

      function prevCard() {
        if (isAnimating) return;
        head = (head - 1 + cards.length) % cards.length;
        updateLayout();
      }

      stage.addEventListener('click', nextCard);
      stage.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') {
          e.preventDefault();
          nextCard();
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          prevCard();
        }
      });

      updateLayout();
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initServiceToggles();
    initCardDeck();
    initTestimonialCarousel();
    initResultLightbox();
    initContactForms();
    initFaqAccordions();
    initProfileEditor();
  });
})();
