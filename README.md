# ITEEE Cup IV invitation

A formal invitation in English (`/`) and Arabic (`/ar/`). Static pages with nothing to install. `/about/` and `/ar/about/` give more information in front of a 3D model of the auditorium (`public/hall.js`, using Three.js).

- `public/` is the whole site, including the two printable A5 PDFs
- The date, time and place appear in `public/index.html`, `public/ar/index.html`, both `about/index.html` files, `public/app.js`, `public/iteee-cup-iv.ics` and the HTML files in `tools/`. After changing them, run `python tools/make_files.py` to rebuild the PDFs and the link preview image
- `tools/make_art.py` makes the transparent logo and icons from the original logo

## Deploy

In Netlify, choose Add new site, import this repository and deploy. `netlify.toml` already has the settings.
