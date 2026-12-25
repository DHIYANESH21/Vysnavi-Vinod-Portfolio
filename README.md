# Portfolio flipbook

    npm install
    npm run dev

Open the address it prints (usually http://localhost:5173).

**Your PDF:** replace `public/sample.pdf` with your own file, keeping the name `sample.pdf`, then refresh.
Keep the cover as a single page. Wider pages are treated as spreads and split into two book pages.

**Title:** change `TITLE` in `src/config.js`.

**Publish:** `npm run build`, then upload the `dist` folder to any static host (Netlify, Vercel, GitHub Pages).
