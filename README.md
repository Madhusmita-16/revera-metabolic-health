# REVERA – Metabolic Health

**Tagline:** *Turning Risk Into Resilience.*  
**Stack:** Pure HTML, CSS, and Vanilla JavaScript (no Node modules or external frameworks).

## Structure

```text
revera-website/
├── index.html                   # Homepage (Hero spotlight semicircle, Philosophy, Card Deck, Coach, Services, Calculators, Testimonials, FAQ, Booking)
├── about.html                   # Philosophy & coach profile page
├── services.html                # Category A & Category B services overview
├── services/                    # 10 individual service detail pages
├── calculators.html             # BMI, BMR, Daily Calorie, Macronutrients, Waist-to-Height & Ideal Weight Reference
├── testimonials.html            # Verified client result reports carousel & full-image lightbox
├── faq.html                     # Frequently asked questions
├── contact.html                 # Direct contact channels & Discovery Call booking form
├── privacy-policy.html          # Privacy Policy
├── terms-and-conditions.html    # Terms & Conditions
├── disclaimer.html              # Disclaimer
├── legal.html                   # Combined legal notices
├── css/
│   ├── style.css                # Brand palette, typography tokens, container & base grids
│   ├── components.css           # Header, hero semicircle, cards, calculators, booking wizard, carousel, footer
│   ├── visual-system.css        # Subtle botanical motifs, glow & surface styling
│   ├── animations.css           # Scroll reveals, semicircle spotlight & card deck motion
│   └── responsive.css           # Mobile, tablet, laptop, desktop & wide-screen breakpoints
├── js/
│   ├── navigation.js            # Sticky navigation, smooth scrolling & mobile menu drawer
│   ├── animations.js            # IntersectionObserver scroll reveals, counters & hero semicircle controller
│   ├── calculators.js           # Client-side BMI, BMR, TDEE, Macro, WHtR & Ideal Weight math
│   ├── booking.js               # 4-step Discovery Call validation & direct Email / WhatsApp send
│   ├── interactions.js          # Service toggles, carousel, lightbox, FAQ accordion & card deck
│   └── main.js                  # Copyright year hydration
├── assets/
│   ├── icons/                   # REVERA logos & SVG wellness icons
│   └── images/                  # Display, card-deck, testimonials, rehab & editorial images
├── dist/                        # Clean static hosting bundle (pure HTML, CSS, JS & assets)
├── robots.txt
└── sitemap.xml
```

## Preview & Hosting
- Open `index.html` directly in a browser or serve the folder / `dist/` with any static server or GitHub Pages.
