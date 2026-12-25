/**
 * REVERA METABOLIC HEALTH — Discovery Call Booking Wizard
 * Pure browser JavaScript wizard supporting:
 * - Automatic Coach notification email + Client Thank You confirmation email
 *   with full booking details via standalone Google Apps Script (no sheet needed).
 * - Direct Email / WhatsApp fallback when BOOKING_ENDPOINT is not yet set.
 */
(function () {
  'use strict';

  // Paste your deployed Google Apps Script Web App URL (https://script.google.com/macros/s/.../exec)
  // to send Coach + Client confirmation emails automatically on submit.
  const BOOKING_ENDPOINT = 'https://script.google.com/macros/s/AKfycbzxTLVZB6rHFb6UxFB8nyst1NKZVJkv0gG5JamxYN0nBiRFFsmavkV5CBIOz7zd1bJLmg/exec';

  const SERVICE_CATALOG = {
    'Clinical Nutrition & Lifestyle Management': [
      'Diabetes & Blood Sugar Management',
      'PCOS / PCOD Nutrition Management',
      'Cholesterol & Dyslipidemia Management',
      'Gut Health & Digestive Wellness',
      'Personalised Weight Management',
      'Thyroid Health & Nutrition Management'
    ],
    'Sports Therapy & Rehabilitation': [
      'Injury Rehabilitation',
      'Injury Prevention & Prehabilitation',
      'Pain & Musculoskeletal Care',
      'Functional Movement & Mobility Support'
    ]
  };

  const DEFAULT_SLOTS = [
    '10:00 AM IST',
    '10:30 AM IST',
    '11:00 AM IST',
    '11:30 AM IST',
    '12:00 PM IST',
    '12:30 PM IST',
    '01:00 PM IST',
    '01:30 PM IST',
    '02:00 PM IST',
    '02:30 PM IST',
    '03:00 PM IST',
    '03:30 PM IST',
    '04:00 PM IST',
    '04:30 PM IST',
    '05:00 PM IST',
    '05:30 PM IST',
    '06:00 PM IST',
    '06:30 PM IST',
    '07:00 PM IST'
  ];

  function todayISO() {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  function initDiscoveryWizard(wizard) {
    const state = {
      step: 1,
      fullName: '',
      phone: '',
      email: '',
      age: '',
      gender: '',
      category: 'Clinical Nutrition & Lifestyle Management',
      subService: '',
      concern: '',
      date: todayISO(),
      timeSlot: '',
      privacyConsent: false
    };

    const nameIn = wizard.querySelector('.js-bk-name');
    const phoneIn = wizard.querySelector('.js-bk-phone');
    const emailIn = wizard.querySelector('.js-bk-email');
    const ageIn = wizard.querySelector('.js-bk-age');
    const genderIn = wizard.querySelector('.js-bk-gender');
    const concernIn = wizard.querySelector('.js-bk-concern');
    const dateIn = wizard.querySelector('.js-bk-date');
    const consentIn = wizard.querySelector('.js-bk-consent');

    const subGrid = wizard.querySelector('.js-subservice-grid');
    const slotGrid = wizard.querySelector('.js-slot-grid');
    const slotStatusNote = wizard.querySelector('.js-slot-status-note');
    const submitBtn = wizard.querySelector('.js-bk-submit');
    const alertBox = wizard.querySelector('.js-bk-alert');

    if (dateIn) {
      dateIn.min = state.date;
      dateIn.value = state.date;
    }

    function setError(key, msg) {
      const el = wizard.querySelector(`[data-bk-err="${key}"]`);
      if (el) el.textContent = msg || '';
    }

    function clearAlert() {
      if (alertBox) {
        alertBox.textContent = '';
        alertBox.className = 'form-status-banner js-bk-alert';
        alertBox.style.display = 'none';
      }
    }

    function showErrorAlert(msg) {
      if (!alertBox) return;
      alertBox.className = 'form-status-banner is-error js-bk-alert';
      alertBox.textContent = msg;
      alertBox.style.display = 'block';
      alertBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    function goToStep(stepNum, preserveAlert) {
      state.step = stepNum;
      if (!preserveAlert) clearAlert();
      wizard.querySelectorAll('[data-step-pane]').forEach((pane) => {
        pane.classList.toggle('is-active', Number(pane.dataset.stepPane) === stepNum);
      });
      wizard.querySelectorAll('[data-step-dot]').forEach((dot) => {
        const idx = Number(dot.dataset.stepDot);
        dot.classList.toggle('is-active', idx === stepNum);
        dot.classList.toggle('is-done', idx < stepNum && stepNum <= 4);
      });
    }

    function renderSubServices() {
      if (!subGrid) return;
      const items = SERVICE_CATALOG[state.category] || [];
      if (!items.includes(state.subService)) {
        state.subService = items[0] || '';
      }

      subGrid.innerHTML = '';
      items.forEach((item) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'subservice-pill' + (state.subService === item ? ' is-selected' : '');
        btn.textContent = item;
        btn.addEventListener('click', () => {
          state.subService = item;
          setError('subService', '');
          renderSubServices();
        });
        subGrid.appendChild(btn);
      });
    }

    function renderSlots() {
      if (!slotGrid) return;
      slotGrid.innerHTML = '';
      DEFAULT_SLOTS.forEach((time) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'slot-btn' + (state.timeSlot === time ? ' is-selected' : '');
        btn.textContent = time;
        btn.addEventListener('click', () => {
          state.timeSlot = time;
          setError('timeSlot', '');
          renderSlots();
        });
        slotGrid.appendChild(btn);
      });
    }

    function loadSlots(dateStr) {
      if (!dateStr) return;
      renderSlots();
      if (slotStatusNote) {
        slotStatusNote.textContent = `Select your preferred time slot on ${dateStr} (10:00 AM – 7:00 PM IST).`;
      }
    }

    wizard.querySelectorAll('.js-bk-category').forEach((card) => {
      card.addEventListener('click', () => {
        wizard.querySelectorAll('.js-bk-category').forEach((c) => c.classList.remove('is-selected'));
        card.classList.add('is-selected');
        state.category = card.dataset.category;
        setError('category', '');
        renderSubServices();
      });
    });

    if (dateIn) {
      dateIn.addEventListener('change', () => {
        state.date = dateIn.value;
        state.timeSlot = '';
        setError('date', '');
        loadSlots(state.date);
      });
    }

    function validateStep1() {
      let ok = true;
      state.fullName = (nameIn?.value || '').trim();
      state.phone = (phoneIn?.value || '').trim();
      state.email = (emailIn?.value || '').trim();
      state.age = (ageIn?.value || '').trim();
      state.gender = (genderIn?.value || '').trim();

      ['fullName', 'phone', 'email', 'age', 'gender'].forEach((k) => setError(k, ''));

      if (state.fullName.length < 2) {
        setError('fullName', 'Please enter your full name.');
        ok = false;
      }
      if (state.phone.replace(/\D/g, '').length < 8) {
        setError('phone', 'Please enter a valid phone or WhatsApp number.');
        ok = false;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(state.email)) {
        setError('email', 'Please enter a valid email address.');
        ok = false;
      }
      const ageNum = Number(state.age);
      if (!state.age || isNaN(ageNum) || ageNum < 10 || ageNum > 110) {
        setError('age', 'Please enter a valid age (10–110).');
        ok = false;
      }
      if (!state.gender) {
        setError('gender', 'Please select a gender option.');
        ok = false;
      }
      return ok;
    }

    function validateStep2() {
      let ok = true;
      setError('category', '');
      setError('subService', '');
      if (!SERVICE_CATALOG[state.category]) {
        setError('category', 'Please select a primary concern category.');
        ok = false;
      }
      if (!state.subService) {
        setError('subService', 'Please select a specific focus area.');
        ok = false;
      }
      return ok;
    }

    function validateStep3() {
      state.concern = (concernIn?.value || '').trim();
      setError('concern', '');
      return true;
    }

    function validateStep4() {
      let ok = true;
      state.date = dateIn?.value || '';
      state.privacyConsent = Boolean(consentIn?.checked);

      ['date', 'timeSlot', 'privacyConsent'].forEach((k) => setError(k, ''));

      if (!state.date || state.date < todayISO()) {
        setError('date', 'Please select today or a valid future date.');
        ok = false;
      }
      if (!state.timeSlot) {
        setError('timeSlot', 'Please select an available time slot.');
        ok = false;
      }
      if (!state.privacyConsent) {
        setError('privacyConsent', 'Please accept the Privacy Policy to continue.');
        ok = false;
      }
      return ok;
    }

    function resetWizardForm() {
      wizard.reset();
      state.timeSlot = '';
      state.date = todayISO();
      if (dateIn) dateIn.value = state.date;
      state.category = 'Clinical Nutrition & Lifestyle Management';
      wizard.querySelectorAll('.js-bk-category').forEach((c, idx) => c.classList.toggle('is-selected', idx === 0));
      renderSubServices();
      loadSlots(state.date);
    }

    function showReservationConfirmation(booking) {
      if (!alertBox) return;
      alertBox.className = 'form-status-banner is-success js-bk-alert';
      alertBox.style.display = 'block';
      alertBox.textContent = '';

      const titleEl = document.createElement('strong');
      titleEl.style.display = 'block';
      titleEl.style.marginBottom = '8px';
      titleEl.textContent = `Thank you, ${booking.fullName}! Your Discovery Call is reserved.`;
      alertBox.appendChild(titleEl);

      const summary = document.createElement('div');
      summary.style.cssText = 'display:grid;gap:4px;font-size:0.88rem;line-height:1.5;';

      const rows = [
        `Reference ID: ${booking.bookingRef}`,
        `Full Name: ${booking.fullName}`,
        `Phone: ${booking.phone}`,
        `Email: ${booking.email}`,
        `Age & Gender: ${booking.age} years, ${booking.gender}`,
        `Category: ${booking.category}`,
        `Service Focus: ${booking.subService}`,
        `Preferred Date & Time: ${booking.date} at ${booking.timeSlot}`,
        `Concern: ${booking.concern || 'Not specified'}`,
        `A copy of these details has been sent to ${booking.email}, and Coach Dt. Soumik Agasti has been notified to schedule your call.`
      ];

      rows.forEach((line, idx) => {
        const p = document.createElement('p');
        p.style.margin = idx === rows.length - 1 ? '6px 0 0' : '0';
        if (idx === rows.length - 1) p.style.fontWeight = '600';
        p.textContent = line;
        summary.appendChild(p);
      });

      alertBox.appendChild(summary);
      alertBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    function showBookingSendOptions() {
      if (!alertBox) return;
      const details = [
        'Discovery Call Request — REVERA Metabolic Health',
        `Full Name: ${state.fullName}`,
        `Phone: ${state.phone}`,
        `Email: ${state.email}`,
        `Age: ${state.age}`,
        `Gender: ${state.gender}`,
        `Category: ${state.category}`,
        `Service: ${state.subService}`,
        `Preferred Date: ${state.date}`,
        `Preferred Time Slot: ${state.timeSlot}`,
        `Concern: ${state.concern || 'Not specified'}`
      ].join('\n');

      const mailHref = `mailto:reverametabolichealth@gmail.com?subject=${encodeURIComponent(
        `Discovery Call Request: ${state.fullName} (${state.date} ${state.timeSlot})`
      )}&body=${encodeURIComponent(details)}`;
      const waHref = `https://wa.me/917750916169?text=${encodeURIComponent(details)}`;

      alertBox.className = 'form-status-banner is-error js-bk-alert';
      alertBox.style.display = 'block';
      alertBox.textContent = '';

      const titleStrong = document.createElement('strong');
      titleStrong.textContent = 'Slot not reserved yet — send your request below: ';
      alertBox.appendChild(titleStrong);
      alertBox.appendChild(
        document.createTextNode(
          'Your slot is confirmed once received by Dt. Soumik Agasti via Email or WhatsApp.'
        )
      );

      const actionsRow = document.createElement('div');
      actionsRow.style.cssText = 'display:flex;flex-wrap:wrap;gap:10px;margin-top:10px;';

      const mailLink = document.createElement('a');
      mailLink.className = 'btn btn--primary btn--sm';
      mailLink.href = mailHref;
      mailLink.textContent = 'Send Request via Email';

      const waLink = document.createElement('a');
      waLink.className = 'btn btn--outline btn--sm';
      waLink.href = waHref;
      waLink.target = '_blank';
      waLink.rel = 'noopener noreferrer';
      waLink.textContent = 'Send Request via WhatsApp';

      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'btn btn--outline btn--sm';
      copyBtn.textContent = 'Copy Details';
      copyBtn.addEventListener('click', () => {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(details).then(() => {
            copyBtn.textContent = 'Copied!';
            setTimeout(() => {
              copyBtn.textContent = 'Copy Details';
            }, 2200);
          });
        }
      });

      actionsRow.appendChild(mailLink);
      actionsRow.appendChild(waLink);
      actionsRow.appendChild(copyBtn);
      alertBox.appendChild(actionsRow);
      alertBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    wizard.querySelectorAll('.js-step-next').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.step === 1 && !validateStep1()) return;
        if (state.step === 2 && !validateStep2()) return;
        if (state.step === 3 && !validateStep3()) return;
        goToStep(Math.min(4, state.step + 1));
      });
    });

    wizard.querySelectorAll('.js-step-prev').forEach((btn) => {
      btn.addEventListener('click', () => goToStep(Math.max(1, state.step - 1)));
    });

    wizard.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearAlert();
      if (!validateStep1()) return goToStep(1);
      if (!validateStep2()) return goToStep(2);
      if (!validateStep3()) return goToStep(3);
      if (!validateStep4()) return;

      if (!BOOKING_ENDPOINT) {
        showBookingSendOptions();
        return;
      }

      const origText = submitBtn ? submitBtn.textContent : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Reserving Slot...';
      }

      try {
        const res = await fetch(BOOKING_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            fullName: state.fullName,
            phone: state.phone,
            email: state.email,
            age: Number(state.age),
            gender: state.gender,
            category: state.category,
            subService: state.subService,
            concern: state.concern,
            date: state.date,
            timeSlot: state.timeSlot
          })
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) {
          showErrorAlert(data.error || 'Unable to send your booking confirmation right now. Please try again.');
          return;
        }

        const confirmed = {
          bookingRef: data.bookingRef,
          fullName: state.fullName,
          phone: state.phone,
          email: state.email,
          age: state.age,
          gender: state.gender,
          category: state.category,
          subService: state.subService,
          concern: state.concern,
          date: state.date,
          timeSlot: state.timeSlot
        };

        resetWizardForm();
        goToStep(1, true);
        showReservationConfirmation(confirmed);
      } catch {
        showErrorAlert('Could not connect to the booking service. Please try again or reach us directly at +91 77509 16169.');
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = origText;
        }
      }
    });

    renderSubServices();
    loadSlots(state.date);
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-discovery-booking]').forEach(initDiscoveryWizard);
  });
})();
