# Maurya Darji Portfolio

One day, dawn to night. Plain HTML, CSS and JavaScript, no build step. Open `index.html` in a browser.

## What's in it
- **Hero**: the portrait is built from ~5,000 particles. Move the cursor through it, click to scatter it, scroll and it disintegrates upward.
- **Sky**: the sun rises, crosses and sets as you scroll, the page changes from dawn to day to golden hour to dusk to night, and stars and a moon come out. The clock in the header follows.
- **Hackathons**: a trail that draws itself as you scroll. Each stop expands for details.
- **Projects**: a 3D pillar. Drag it, use the arrow keys, or use the buttons. The full write-up for the selected project sits below.
- **Experience**: Accenture (with the eight-week progression and certifications) and the Decent Clinic site.
- Respects `prefers-reduced-motion` (static photo, no sky animation, no marquee).

## Editing
- Content lives in `index.html`. Sky colors are the `body[data-sky=...]` blocks at the top of `styles.css`.
- `assets/portrait-data.js` is the particle data generated from `assets/maurya-portrait.jpg` (precomputed so it works when opened straight from disk). If you change the photo, the data file must be regenerated.
- `assets/maurya-illustration.svg` is no longer used by the page.
- Fonts (Bricolage Grotesque, Newsreader) load from Google Fonts and need an internet connection. The page falls back to system fonts without one.
