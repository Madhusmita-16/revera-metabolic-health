# REVERA Metabolic Health — Frontend Website

**Tagline:** *Turning Risk Into Remission.*  
**Positioning:** Personalized Nutrition. Science-Led Strategies. Sustainable Metabolic Wellness.

## Architecture

```text
revera-website/
├── index.html                   # Full-screen 3D hero, principles, about, services, programs, calculators, stories, journal, Instagram & FAQ
├── about.html                   # Editorial practitioner profile + live local profile preview tool
├── services.html                # All 6 core services + additional categories + 6-stage journey timeline
├── services/                    # Dedicated SEO-friendly service detail pages
│   ├── diabetes-blood-sugar.html
│   ├── insulin-resistance.html
│   ├── cholesterol-heart-health.html
│   ├── vitamins-deficiencies.html
│   ├── weight-management.html
│   └── clinical-nutrition.html
├── calculators.html             # BMI, Mifflin-St Jeor Daily Calorie & Macronutrient Donut calculators
├── testimonials.html            # Consent-based client story templates & interactive slider
├── blog.html                    # Knowledge Hub with search, 10 category filters, article modal & social sharing
├── faq.html                     # 10-question animated accordion + FAQPage structured data
├── contact.html                 # 7-step interactive booking wizard (frontend demo mode) & editable contact details
├── legal.html                   # Privacy Policy, Terms & Conditions, and Health Disclaimer
├── sitemap.xml & robots.txt     # Search engine crawl metadata
├── css/
│   ├── style.css                # Brand tokens (#091F26, #1D738B, #D0E6EF, #FFFFFF, #D33B52), typography, grids
│   ├── components.css           # Navigation, dropdowns, service panels, calculators, booking wizard, footer
│   ├── animations.css           # Preloader, word-reveal wrappers, curtain masks, idle float & pulse
│   └── responsive.css           # Desktop, laptop, tablet and mobile breakpoints
├── js/
│   ├── navigation.js            # Sticky header, Know Your Numbers dropdown, mobile drawer
│   ├── animations.js            # GSAP + ScrollTrigger choreography, custom cursor, tilt, magnetic CTAs
│   ├── calculators.js           # Real-time BMI, Mifflin-St Jeor BMR/TDEE & Macro calculations (no storage)
│   ├── booking.js               # 7-step booking state machine & JSON payload preview (no false persistence)
│   ├── interactions.js          # Expandable services, sliders, FAQ, Knowledge Hub filters/modal, profile editor
│   └── main.js                  # Lucide hydration & dynamic year
└── assets/
    ├── 3d/hero-scene.js         # Three.js WebGL organic spheres, metabolic torus & Canvas2D fallback
    ├── icons/revera-mark.svg    # Vector brand mark
    └── images/                  # Curated editorial photography & uploaded practitioner portrait
```

## Important Configuration Placeholders
Before deploying to production, replace placeholder details with verified practice information:
1. **Practitioner Profile (`index.html`, `about.html`)**: Add verified practitioner name, degrees, registration ID, and years of experience.
2. **Contact Details (`contact.html`, footer)**: Replace placeholder email, WhatsApp/phone number, and practice location if applicable.
3. **Booking Backend (`js/booking.js`)**: Connect the Step 6/7 submission handler to your real scheduling provider or API endpoint.
4. **Instagram API (`index.html`)**: Connect your official Instagram Graph API feed if live posts are desired.

## Local Preview
Serve `revera-website/` over any static local server (e.g., VS Code Live Server, `npx serve revera-website`, or `python -m http.server`).
