# VRAJ x Behede, Bavdhan landing page (parallax edition)

Static site. Open `index.html` directly, or upload the folder to any host.

- `scss/` one partial per section, camelCase classes, compiled to `css/style.css`
- `js/main.js` scroll, parallax and interactions (GSAP ScrollTrigger, Lenis)
- `js/towerModel.js` real-time 3D tower (three.js)
- `assets/img/` depth planes cut from the brochure photos; `pop/` holds building cutouts
- `assets/vendor/` Bootstrap 6.0.0-alpha.2 and the libraries above, all local

Edit styles: `npm install`, then `npm run sass`.

The enquiry form has no server: it opens WhatsApp with the details filled in. Change `salesNumber` in `js/main.js`, and the `wa.me` and `tel:` links in `index.html`.

When the site moves to its own domain, replace `https://impalamol.github.io/vraj/` in `index.html` (canonical, share tags, structured data), `robots.txt` and `sitemap.xml`.
