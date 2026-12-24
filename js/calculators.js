/**
 * REVERA METABOLIC HEALTH — Interactive "Know Your Numbers" Calculators
 * 1. BMI Calculator: Weight (kg) / Height (m)^2
 * 2. BMR Calculator: Mifflin-St Jeor Resting Basal Metabolic Rate
 * 3. Daily Calorie Calculator: Mifflin-St Jeor BMR × Activity Multiplier
 * 4. Macronutrient Calculator: 4/4/9 kcal/g with 100% validation + SVG Donut
 * 5. Waist-to-Height Ratio Calculator: Waist (cm) / Height (cm)
 * 6. Ideal Weight Reference Calculator: Adult BMI 18.5–24.9 kg/m² range + Devine reference
 * Strictly browser-only; no calculator inputs are stored or transmitted.
 */
(function () {
  'use strict';

  const ACTIVITY_LABELS = {
    '1.2': 'Sedentary (1.2×)',
    '1.375': 'Lightly Active (1.375×)',
    '1.55': 'Moderately Active (1.55×)',
    '1.725': 'Very Active (1.725×)',
    '1.9': 'Extra Active (1.9×)'
  };

  const MACRO_PRESETS = {
    custom: { p: 30, c: 40, f: 30 },
    glycemic: { p: 28, c: 37, f: 35 },
    maintenance: { p: 22, c: 50, f: 28 },
    protein: { p: 35, c: 35, f: 30 }
  };

  function initHub(hub) {
    const tabs = hub.querySelectorAll('[data-calc-tab]');
    const panels = hub.querySelectorAll('[data-calc-panel]');
    const toggleBtn = hub.querySelector('.js-calc-tabs-toggle');

    function setExpanded(open) {
      hub.classList.toggle('is-tabs-expanded', open);
      if (toggleBtn) {
        toggleBtn.setAttribute('aria-expanded', String(open));
        toggleBtn.textContent = open ? 'Show Fewer Calculators −' : 'More Calculators +';
      }
    }

    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        setExpanded(!hub.classList.contains('is-tabs-expanded'));
      });
    }

    function activateTab(key) {
      if (['macros', 'whtr', 'ideal-weight'].includes(key)) {
        setExpanded(true);
      }
      tabs.forEach((btn) => {
        const match = btn.dataset.calcTab === key;
        btn.classList.toggle('is-active', match);
        btn.setAttribute('aria-selected', String(match));
      });
      panels.forEach((panel) => {
        panel.classList.toggle('is-active', panel.dataset.calcPanel === key);
      });
    }

    tabs.forEach((btn) => {
      btn.addEventListener('click', () => activateTab(btn.dataset.calcTab));
    });

    function syncFromHash() {
      const hash = window.location.hash.replace('#', '');
      if (['bmi', 'bmr', 'calories', 'macros', 'whtr', 'ideal-weight'].includes(hash)) {
        activateTab(hash);
      }
    }
    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);

    // 1. BMI CALCULATOR
    const bmiForm = hub.querySelector('.js-bmi-form');
    if (bmiForm) {
      const hIn = bmiForm.querySelector('#bmi-height');
      const wIn = bmiForm.querySelector('#bmi-weight');
      const valEl = hub.querySelector('[data-bmi-value]');
      const catEl = hub.querySelector('[data-bmi-category]');
      const markerEl = hub.querySelector('[data-bmi-marker]');
      const noteEl = hub.querySelector('[data-bmi-note]');
      const errH = bmiForm.querySelector('[data-err="bmi-height"]');
      const errW = bmiForm.querySelector('[data-err="bmi-weight"]');

      function computeBMI(e) {
        if (e) e.preventDefault();
        const h = parseFloat(hIn.value);
        const w = parseFloat(wIn.value);
        errH.textContent = '';
        errW.textContent = '';

        let valid = true;
        if (isNaN(h) || h < 100 || h > 250) {
          errH.textContent = 'Enter height between 100 and 250 cm.';
          valid = false;
        }
        if (isNaN(w) || w < 25 || w > 250) {
          errW.textContent = 'Enter weight between 25 and 250 kg.';
          valid = false;
        }
        if (!valid) return;

        const m = h / 100;
        const bmi = w / (m * m);
        let category = 'Normal Weight';
        let isCaution = false;
        let note = 'Falls within the standard adult BMI reference range (18.5–24.9 kg/m²). BMI does not distinguish lean muscle from body fat or reflect waist distribution.';

        if (bmi < 18.5) {
          category = 'Underweight';
          isCaution = true;
          note = 'A BMI below 18.5 kg/m² may reflect insufficient energy or nutrient stores. Clinical context, muscle mass and diet quality should be assessed alongside this number.';
        } else if (bmi >= 25 && bmi < 30) {
          category = 'Overweight';
          isCaution = true;
          note = 'Falls between 25.0 and 29.9 kg/m² on standard adult charts. Because BMI cannot measure muscle mass or visceral fat, pair it with waist-to-height ratio and metabolic blood markers.';
        } else if (bmi >= 30) {
          category = 'Obesity Range';
          isCaution = true;
          note = 'A BMI of 30.0 kg/m² or higher on standard charts warrants broader metabolic context, including body composition, blood glucose and lipid evaluation.';
        }

        valEl.textContent = bmi.toFixed(1);
        catEl.textContent = category;
        catEl.classList.toggle('is-caution', isCaution);
        noteEl.textContent = note;

        const pct = Math.max(4, Math.min(96, ((bmi - 14) / (38 - 14)) * 100));
        markerEl.style.left = pct.toFixed(1) + '%';
      }

      bmiForm.addEventListener('submit', computeBMI);
      bmiForm.querySelector('.js-bmi-reset')?.addEventListener('click', () => {
        hIn.value = '170';
        wIn.value = '70';
        computeBMI();
      });
      computeBMI();
    }

    // 2. BMR CALCULATOR
    const bmrForm = hub.querySelector('.js-bmr-form');
    if (bmrForm) {
      const ageIn = bmrForm.querySelector('#bmr-age');
      const sexIn = bmrForm.querySelector('#bmr-sex');
      const hIn = bmrForm.querySelector('#bmr-height');
      const wIn = bmrForm.querySelector('#bmr-weight');
      const valEl = hub.querySelector('[data-bmr-value]');
      const perHrEl = hub.querySelector('[data-bmr-hourly]');
      const noteEl = hub.querySelector('[data-bmr-note]');

      function computeBMR(e) {
        if (e) e.preventDefault();
        const age = parseFloat(ageIn.value);
        const h = parseFloat(hIn.value);
        const w = parseFloat(wIn.value);

        const errAge = bmrForm.querySelector('[data-err="bmr-age"]');
        const errH = bmrForm.querySelector('[data-err="bmr-height"]');
        const errW = bmrForm.querySelector('[data-err="bmr-weight"]');
        errAge.textContent = '';
        errH.textContent = '';
        errW.textContent = '';

        let valid = true;
        if (isNaN(age) || age < 18 || age > 100) {
          errAge.textContent = 'Age must be 18–100 years.';
          valid = false;
        }
        if (isNaN(h) || h < 100 || h > 250) {
          errH.textContent = 'Height must be 100–250 cm.';
          valid = false;
        }
        if (isNaN(w) || w < 25 || w > 250) {
          errW.textContent = 'Weight must be 25–250 kg.';
          valid = false;
        }
        if (!valid) return;

        const sexConstant = sexIn.value === 'male' ? 5 : -161;
        const bmr = 10 * w + 6.25 * h - 5 * age + sexConstant;

        valEl.innerHTML = `${Math.round(bmr).toLocaleString('en-IN')} <span style="font-size:1.05rem;font-family:var(--font-body);font-weight:500;">kcal/day</span>`;
        perHrEl.textContent = `${(bmr / 24).toFixed(1)} kcal/hr`;
        noteEl.textContent = 'Estimated using the Mifflin-St Jeor equation. BMR represents baseline resting energy for vital functions at complete rest and does not include daily movement or exercise.';
      }

      bmrForm.addEventListener('submit', computeBMR);
      bmrForm.querySelector('.js-bmr-reset')?.addEventListener('click', () => {
        ageIn.value = '32';
        sexIn.value = 'female';
        hIn.value = '165';
        wIn.value = '64';
        computeBMR();
      });
      computeBMR();
    }

    // 3. DAILY CALORIE CALCULATOR
    const calForm = hub.querySelector('.js-calorie-form');
    if (calForm) {
      const ageIn = calForm.querySelector('#cal-age');
      const sexIn = calForm.querySelector('#cal-sex');
      const hIn = calForm.querySelector('#cal-height');
      const wIn = calForm.querySelector('#cal-weight');
      const actIn = calForm.querySelector('#cal-activity');

      const bmrEl = hub.querySelector('[data-cal-bmr]');
      const tdeeEl = hub.querySelector('[data-cal-tdee]');
      const mildLossEl = hub.querySelector('[data-cal-mild-loss]');
      const actBadge = hub.querySelector('[data-cal-activity-badge]');
      const noteEl = hub.querySelector('[data-cal-note]');

      function computeCalories(e) {
        if (e) e.preventDefault();
        const age = parseFloat(ageIn.value);
        const h = parseFloat(hIn.value);
        const w = parseFloat(wIn.value);
        const act = parseFloat(actIn.value);

        const errAge = calForm.querySelector('[data-err="cal-age"]');
        const errH = calForm.querySelector('[data-err="cal-height"]');
        const errW = calForm.querySelector('[data-err="cal-weight"]');
        errAge.textContent = '';
        errH.textContent = '';
        errW.textContent = '';

        let valid = true;
        if (isNaN(age) || age < 18 || age > 100) {
          errAge.textContent = 'Age must be 18–100 years.';
          valid = false;
        }
        if (isNaN(h) || h < 100 || h > 250) {
          errH.textContent = 'Height must be 100–250 cm.';
          valid = false;
        }
        if (isNaN(w) || w < 25 || w > 250) {
          errW.textContent = 'Weight must be 25–250 kg.';
          valid = false;
        }
        if (!valid) return;

        const sexConstant = sexIn.value === 'male' ? 5 : -161;
        const bmr = 10 * w + 6.25 * h - 5 * age + sexConstant;
        const tdee = bmr * act;

        bmrEl.textContent = `${Math.round(bmr).toLocaleString('en-IN')} kcal`;
        tdeeEl.innerHTML = `${Math.round(tdee).toLocaleString('en-IN')} <span style="font-size:1.05rem;font-family:var(--font-body);font-weight:500;">kcal/day</span>`;
        mildLossEl.textContent = `${Math.max(1200, Math.round(tdee - 350)).toLocaleString('en-IN')} kcal`;
        actBadge.textContent = ACTIVITY_LABELS[actIn.value] || `Factor ${act}×`;
        noteEl.textContent = 'Total Daily Energy Expenditure (TDEE) estimates maintenance energy by multiplying your resting BMR by your physical activity level.';
      }

      calForm.addEventListener('submit', computeCalories);
      calForm.querySelector('.js-cal-reset')?.addEventListener('click', () => {
        ageIn.value = '32';
        sexIn.value = 'female';
        hIn.value = '165';
        wIn.value = '64';
        actIn.value = '1.375';
        computeCalories();
      });
      computeCalories();
    }

    // 4. MACRONUTRIENT CALCULATOR
    const macroForm = hub.querySelector('.js-macro-form');
    if (macroForm) {
      const calsIn = macroForm.querySelector('#macro-cals');
      const presetIn = macroForm.querySelector('#macro-preset');
      const pIn = macroForm.querySelector('#macro-p');
      const cIn = macroForm.querySelector('#macro-c');
      const fIn = macroForm.querySelector('#macro-f');

      const errCals = macroForm.querySelector('[data-err="macro-cals"]');
      const errTotal = macroForm.querySelector('[data-err="macro-total"]');

      const donutP = hub.querySelector('.js-donut-p');
      const donutC = hub.querySelector('.js-donut-c');
      const donutF = hub.querySelector('.js-donut-f');

      const kcalCenter = hub.querySelector('[data-macro-kcal]');
      const pPctEl = hub.querySelector('[data-p-pct]');
      const cPctEl = hub.querySelector('[data-c-pct]');
      const fPctEl = hub.querySelector('[data-f-pct]');
      const pGramsEl = hub.querySelector('[data-p-grams]');
      const cGramsEl = hub.querySelector('[data-c-grams]');
      const fGramsEl = hub.querySelector('[data-f-grams]');

      const CIRCUMFERENCE = 2 * Math.PI * 46;

      presetIn.addEventListener('change', () => {
        const preset = MACRO_PRESETS[presetIn.value];
        if (preset) {
          pIn.value = preset.p;
          cIn.value = preset.c;
          fIn.value = preset.f;
          computeMacros();
        }
      });

      function computeMacros(e) {
        if (e) e.preventDefault();
        const cals = parseFloat(calsIn.value);
        const p = parseFloat(pIn.value);
        const c = parseFloat(cIn.value);
        const f = parseFloat(fIn.value);

        errCals.textContent = '';
        errTotal.textContent = '';

        let valid = true;
        if (isNaN(cals) || cals < 900 || cals > 6000) {
          errCals.textContent = 'Enter target calories between 900 and 6,000 kcal.';
          valid = false;
        }
        if (isNaN(p) || p < 0 || isNaN(c) || c < 0 || isNaN(f) || f < 0) {
          errTotal.textContent = 'Macro percentages cannot be negative.';
          valid = false;
        }
        const total = (p || 0) + (c || 0) + (f || 0);
        if (valid && Math.abs(total - 100) > 0.01) {
          errTotal.textContent = `Protein + Carbs + Fat currently equals ${total}%. Adjust values to total 100%.`;
          valid = false;
        }
        if (!valid) return;

        const pGrams = Math.round((cals * (p / 100)) / 4);
        const cGrams = Math.round((cals * (c / 100)) / 4);
        const fGrams = Math.round((cals * (f / 100)) / 9);

        kcalCenter.textContent = Math.round(cals).toLocaleString('en-IN');
        pPctEl.textContent = p;
        cPctEl.textContent = c;
        fPctEl.textContent = f;
        pGramsEl.textContent = `${pGrams} g/day`;
        cGramsEl.textContent = `${cGrams} g/day`;
        fGramsEl.textContent = `${fGrams} g/day`;

        const lenP = (p / 100) * CIRCUMFERENCE;
        const lenC = (c / 100) * CIRCUMFERENCE;
        const lenF = (f / 100) * CIRCUMFERENCE;

        donutP.setAttribute('stroke-dasharray', `${lenP.toFixed(1)} ${CIRCUMFERENCE.toFixed(1)}`);
        donutP.setAttribute('stroke-dashoffset', '0');

        donutC.setAttribute('stroke-dasharray', `${lenC.toFixed(1)} ${CIRCUMFERENCE.toFixed(1)}`);
        donutC.setAttribute('stroke-dashoffset', (-lenP).toFixed(1));

        donutF.setAttribute('stroke-dasharray', `${lenF.toFixed(1)} ${CIRCUMFERENCE.toFixed(1)}`);
        donutF.setAttribute('stroke-dashoffset', (-(lenP + lenC)).toFixed(1));
      }

      macroForm.addEventListener('submit', computeMacros);
      macroForm.querySelector('.js-macro-reset')?.addEventListener('click', () => {
        calsIn.value = '2000';
        presetIn.value = 'custom';
        pIn.value = '30';
        cIn.value = '40';
        fIn.value = '30';
        computeMacros();
      });
      computeMacros();
    }

    // 5. WAIST-TO-HEIGHT RATIO CALCULATOR
    const whtrForm = hub.querySelector('.js-whtr-form');
    if (whtrForm) {
      const waistIn = whtrForm.querySelector('#whtr-waist');
      const hIn = whtrForm.querySelector('#whtr-height');
      const valEl = hub.querySelector('[data-whtr-value]');
      const catEl = hub.querySelector('[data-whtr-category]');
      const markerEl = hub.querySelector('[data-whtr-marker]');
      const noteEl = hub.querySelector('[data-whtr-note]');

      function computeWhtr(e) {
        if (e) e.preventDefault();
        const waist = parseFloat(waistIn.value);
        const h = parseFloat(hIn.value);

        const errW = whtrForm.querySelector('[data-err="whtr-waist"]');
        const errH = whtrForm.querySelector('[data-err="whtr-height"]');
        errW.textContent = '';
        errH.textContent = '';

        let valid = true;
        if (isNaN(waist) || waist < 40 || waist > 200) {
          errW.textContent = 'Enter waist circumference between 40 and 200 cm.';
          valid = false;
        }
        if (isNaN(h) || h < 100 || h > 250) {
          errH.textContent = 'Enter height between 100 and 250 cm.';
          valid = false;
        }
        if (!valid) return;

        const ratio = waist / h;
        let label = 'Healthy Central Proportion';
        let isCaution = false;
        let note = 'A ratio between 0.40 and 0.49 aligns with the general public-health guideline of keeping waist circumference below half of height.';

        if (ratio < 0.40) {
          label = 'Below Typical Range';
          isCaution = true;
          note = 'A ratio below 0.40 is lower than the typical adult reference range (0.40–0.49). Consider overall nutritional adequacy and muscle reserves.';
        } else if (ratio >= 0.50 && ratio < 0.60) {
          label = 'Elevated Central Indicator';
          isCaution = true;
          note = 'A ratio between 0.50 and 0.59 suggests higher central fat storage relative to height, which is associated with increased cardiometabolic load.';
        } else if (ratio >= 0.60) {
          label = 'High Central Indicator';
          isCaution = true;
          note = 'A ratio of 0.60 or above suggests elevated central adiposity. Individualised nutrition, movement and physician-guided evaluation can help.';
        }

        valEl.textContent = ratio.toFixed(2);
        catEl.textContent = label;
        catEl.classList.toggle('is-caution', isCaution);
        noteEl.textContent = note;

        const pct = Math.max(4, Math.min(96, ((ratio - 0.35) / (0.70 - 0.35)) * 100));
        markerEl.style.left = pct.toFixed(1) + '%';
      }

      whtrForm.addEventListener('submit', computeWhtr);
      whtrForm.querySelector('.js-whtr-reset')?.addEventListener('click', () => {
        waistIn.value = '78';
        hIn.value = '168';
        computeWhtr();
      });
      computeWhtr();
    }

    // 6. IDEAL WEIGHT REFERENCE CALCULATOR
    const iwForm = hub.querySelector('.js-iw-form');
    if (iwForm) {
      const hIn = iwForm.querySelector('#iw-height');
      const sexIn = iwForm.querySelector('#iw-sex');
      const rangeEl = hub.querySelector('[data-iw-range]');
      const devineEl = hub.querySelector('[data-iw-devine]');
      const noteEl = hub.querySelector('[data-iw-note]');

      function computeIdealWeight(e) {
        if (e) e.preventDefault();
        const h = parseFloat(hIn.value);
        const errH = iwForm.querySelector('[data-err="iw-height"]');
        errH.textContent = '';

        if (isNaN(h) || h < 120 || h > 230) {
          errH.textContent = 'Enter height between 120 and 230 cm.';
          return;
        }

        const m = h / 100;
        const minW = 18.5 * m * m;
        const maxW = 24.9 * m * m;
        const base = sexIn.value === 'male' ? 50.0 : 45.5;
        const devine = h >= 152.4
          ? base + 0.905 * (h - 152.4)
          : base - 0.5 * (152.4 - h);

        rangeEl.textContent = `${minW.toFixed(1)} – ${maxW.toFixed(1)} kg`;
        devineEl.textContent = `${devine.toFixed(1)} kg`;
        noteEl.textContent = 'Reference range is derived from the adult BMI 18.5–24.9 kg/m² span alongside the Devine clinical formula. Limitations: Ideal weight tables do not account for skeletal frame size, athletic muscle mass, hydration, age, or ethnic body composition differences.';
      }

      iwForm.addEventListener('submit', computeIdealWeight);
      iwForm.querySelector('.js-iw-reset')?.addEventListener('click', () => {
        hIn.value = '168';
        sexIn.value = 'female';
        computeIdealWeight();
      });
      computeIdealWeight();
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-calc-hub]').forEach(initHub);
  });
})();
