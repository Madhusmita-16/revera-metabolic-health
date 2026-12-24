/**
 * REVERA METABOLIC HEALTH — Discovery Call Booking Wizard
 * Handles Personal Info (incl. Age & Gender), Category A/B dynamic sub-services,
 * Additional Details, live server slot availability (/api/availability),
 * and real reservation persistence (/api/bookings) with strict error handling.
 */
(function () {
  'use strict';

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

  function escapeHTML(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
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
      consultationMode: 'Google Meet',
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

    const section = wizard.closest('.booking-shell') || document;
    const sumService = section.querySelector('.js-sum-service');
    const sumDatetime = section.querySelector('.js-sum-datetime');
    const sumMode = section.querySelector('.js-sum-mode');
    const successSummary = wizard.querySelector('.js-bk-success-summary');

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
      if (alertBox) {
        alertBox.textContent = msg;
        alertBox.className = 'form-status-banner is-error js-bk-alert';
        alertBox.style.display = 'block';
      }
    }

    function showSuccessNotice(msg) {
      if (alertBox) {
        alertBox.textContent = msg;
        alertBox.className = 'form-status-banner is-success js-bk-alert';
        alertBox.style.display = 'block';
      }
    }

    function resetWizardForm() {
      wizard.reset();
      state.timeSlot = '';
      state.date = todayISO();
      if (dateIn) dateIn.value = state.date;
      state.category = 'Clinical Nutrition & Lifestyle Management';
      wizard.querySelectorAll('.js-bk-category').forEach((c, idx) => c.classList.toggle('is-selected', idx === 0));
      renderSubServices();
      loadAvailability(state.date);
      updateSummary();
    }

    function updateSummary() {
      if (sumService) {
        sumService.textContent = state.subService
          ? `${state.category} — ${state.subService}`
          : state.category;
      }
      if (sumDatetime) {
        sumDatetime.textContent = `${state.date || 'Select date'} | ${state.timeSlot || 'Select time slot'}`;
      }
      if (sumMode) {
        sumMode.textContent = state.consultationMode;
      }
    }

    function goToStep(stepNum) {
      state.step = stepNum;
      clearAlert();
      wizard.querySelectorAll('[data-step-pane]').forEach((pane) => {
        pane.classList.toggle('is-active', Number(pane.dataset.stepPane) === stepNum);
      });
      wizard.querySelectorAll('[data-step-dot]').forEach((dot) => {
        const idx = Number(dot.dataset.stepDot);
        dot.classList.toggle('is-active', idx === stepNum);
        dot.classList.toggle('is-done', idx < stepNum && stepNum <= 5);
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
          updateSummary();
        });
        subGrid.appendChild(btn);
      });
      updateSummary();
    }

    function renderSlots(slots) {
      if (!slotGrid) return;
      slotGrid.innerHTML = '';
      slots.forEach(({ time, available }) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'slot-btn' + (state.timeSlot === time && available ? ' is-selected' : '');
        btn.textContent = available ? time : `${time} (Booked)`;
        btn.disabled = !available;
        if (available) {
          btn.addEventListener('click', () => {
            state.timeSlot = time;
            setError('timeSlot', '');
            renderSlots(slots);
            updateSummary();
          });
        }
        slotGrid.appendChild(btn);
      });
      if (state.timeSlot && !slots.some((s) => s.time === state.timeSlot && s.available)) {
        state.timeSlot = '';
        updateSummary();
      }
    }

    async function loadAvailability(dateStr) {
      if (!dateStr) return;
      if (slotStatusNote) {
        slotStatusNote.textContent = 'Checking live slot availability...';
      }
      try {
        const res = await fetch(`/api/availability?date=${encodeURIComponent(dateStr)}`, {
          headers: { Accept: 'application/json' }
        });
        if (!res.ok) throw new Error('Availability lookup failed');
        const data = await res.json();
        if (Array.isArray(data.slots)) {
          renderSlots(data.slots);
          if (slotStatusNote) {
            const openCount = data.slots.filter((s) => s.available).length;
            slotStatusNote.textContent =
              openCount > 0
                ? `${openCount} consultation slot${openCount === 1 ? '' : 's'} available on ${dateStr}.`
                : 'All slots on this date are currently reserved. Please choose another date.';
          }
          return;
        }
      } catch {
        renderSlots(DEFAULT_SLOTS.map((time) => ({ time, available: true })));
        if (slotStatusNote) {
          slotStatusNote.textContent = 'Select your preferred date and time slot (10:00 AM – 7:00 PM IST).';
        }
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

    wizard.querySelectorAll('.js-bk-mode').forEach((card) => {
      card.addEventListener('click', () => {
        wizard.querySelectorAll('.js-bk-mode').forEach((c) => c.classList.remove('is-selected'));
        card.classList.add('is-selected');
        state.consultationMode = card.dataset.mode;
        setError('consultationMode', '');
        updateSummary();
      });
    });

    if (dateIn) {
      dateIn.addEventListener('change', () => {
        state.date = dateIn.value;
        state.timeSlot = '';
        setError('date', '');
        updateSummary();
        loadAvailability(state.date);
      });
    }

    function validateStep1() {
      let ok = true;
      state.fullName = (nameIn?.value || '').trim();
      state.phone = (phoneIn?.value || '').trim();
      state.email = (emailIn?.value || '').trim();
      state.age = (ageIn?.value || '').trim();
      state.gender = (genderIn?.value || '').trim();

      setError('fullName', '');
      setError('phone', '');
      setError('email', '');
      setError('age', '');
      setError('gender', '');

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

      setError('date', '');
      setError('timeSlot', '');
      setError('privacyConsent', '');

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

      const origText = submitBtn ? submitBtn.textContent : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Reserving Slot...';
      }

      try {
        const res = await fetch('/api/bookings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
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
            timeSlot: state.timeSlot,
            consultationMode: state.consultationMode,
            privacyConsent: state.privacyConsent
          })
        });

        if (res.status === 404 || res.status === 405) {
          showStaticBookingFallback();
          return;
        }

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          if (res.status === 409) {
            state.timeSlot = '';
            loadAvailability(state.date);
          }
          if (data.field) setError(data.field, data.error);
          showErrorAlert(data.error || 'Unable to reserve your slot right now. Please try again.');
          return;
        }

        resetWizardForm();
        goToStep(1);
        showSuccessNotice('Thank you! Your Discovery Call request has been submitted.');
      } catch {
        showStaticBookingFallback();
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = origText;
        }
      }
    });

    function showStaticBookingFallback() {
      if (!alertBox) return;
      const details = [
        `Discovery Call Request — REVERA Metabolic Health`,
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
      titleStrong.textContent = 'Slot not reserved yet: ';
      alertBox.appendChild(titleStrong);
      alertBox.appendChild(
        document.createTextNode(
          'Automatic server booking is unavailable on static hosting. Send your filled request directly so we can confirm your slot:'
        )
      );

      const actionsRow = document.createElement('div');
      actionsRow.style.cssText = 'display:flex;flex-wrap:wrap;gap:10px;margin-top:10px;';

      const mailLink = document.createElement('a');
      mailLink.className = 'btn btn-primary';
      mailLink.href = mailHref;
      mailLink.textContent = 'Send via Email';

      const waLink = document.createElement('a');
      waLink.className = 'btn btn-outline';
      waLink.href = waHref;
      waLink.target = '_blank';
      waLink.rel = 'noopener noreferrer';
      waLink.textContent = 'Send via WhatsApp';

      actionsRow.appendChild(mailLink);
      actionsRow.appendChild(waLink);
      alertBox.appendChild(actionsRow);
    }

    wizard.querySelector('.js-booking-reset')?.addEventListener('click', () => {
      resetWizardForm();
      goToStep(1);
    });

    renderSubServices();
    loadAvailability(state.date);
    updateSummary();
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-discovery-booking]').forEach(initDiscoveryWizard);
  });
})();
