# Patrycja Kalinska: Code & Yarn

Personal portfolio. Vite + React + TypeScript, plain three.js for the yarn ball, anime.js v4 for scroll and text motion, plain CSS.

```bash
npm install
npm run dev       # local dev
npm run build     # static site in dist/
npm run preview
```

## Editing content
Everything lives in `src/content.ts` (projects, crafts, about, contact). In `about.paragraphs`, wrap key phrases in `**double asterisks**`.

## How it works
- `src/three/`: procedural yarn ball (one merged geometry, custom fuzz/fibre shader), loaded lazily after idle; static poster otherwise.
- `src/components/Thread.tsx`: SVG thread drawn by scroll, anchored to the 3D loose strand (`src/lib/yarnAnchor.ts`) and ending in the footer swatch.
- The hero headline "MAKER BY NIGHT" is knitted live from the font's own glyph mask (stitches drawn row by row, frogged back as you scroll); the real text stays in the DOM. On capable desktops the photo ball is swapped for a real-geometry 3D ball (one continuous strand wound in bands, 3-ply twist, fuzz, shadows, image-based light) that you can drag and throw around the hero; its strand is the page thread.
- The Loop & Purl phone is a working row counter (saved in localStorage).
- Header has **Pause animations** and **High contrast** toggles (persisted). `prefers-reduced-motion` is honoured: static typing, still marquee and ball, fully drawn thread.
- Mobile Lighthouse (local): performance 94, accessibility/best-practices/SEO 100.
