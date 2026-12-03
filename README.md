# Casco Creative website

One-page static site. No build step: upload this folder as-is.

## Where things live
- All text: `index.html` 
- Colors and fonts: top of `assets/css/styles.css` (`:root`)
- Animations and contact form behavior: `assets/js/main.js` (uses GSAP + ScrollTrigger, bundled in `assets/js/vendor/`)
- Section order: hero, About, Services & pricing, Work (scrolls sideways on desktop), Contact
- Logos and share image: `assets/img/`; favicons: `assets/favicon/`

## Settings
- Contact form: Formspree `https://formspree.io/f/xrpqnnrg` (goes to ryan@cascocreative.com)
- Fonts: Montserrat (Google Fonts), the same font as the logo
- Colors: navy #0E2A3B, deep navy #0A2231, teal #22C3CF, cream #F7F6F3, slate #9DB0BC

## Placeholders to replace (shown in yellow dashed boxes)
- Tier names and what each tier includes
- What the $60/mo monthly care covers
- Prices are Ryan's draft numbers ($350 / $650 / $1,000 / $60)

## Forms to plug in later
- start.html: intake form. Replace the placeholder inside `<div class="embed" id="intake-form">` with the form's embed code.
- clients.html: client update form. Same, inside `<div class="embed" id="update-form">`.
