# seeme

Personal portfolio built with React, Vite and Tailwind CSS v4. The look comes from the Hallmark "Ink" theme (white paper, plain black, one teal, Epilogue type), with a Marquee Hero opening and a filterable Portfolio Grid.

## Run it

```bash
npm install
npm run dev      # local dev server
npm run build    # production build in dist/
```

## Make it yours

All the words on the page live in `src/content.js`. Replace every `[BRACKETED]` placeholder with your own name, projects, skills and links. The page title and link preview use the same words, plus `site.url` for the live address. Nothing else needs editing to get a real page.

- `src/tokens.css` and `src/base.css`: the Ink theme as Tailwind tokens (`bg-paper`, `text-ink`, `rounded-card`).
- `src/components/`: Nav, Hero, Work, About, Contact.
- `src/index.css`: imports and the few custom rules.

## Link preview and icon

`public/og.png` is the picture shown when the link is shared; it includes the headline, so replace it if the headline changes. `public/favicon.svg` and `public/apple-touch-icon.png` are the icons.

## The dots

One set of dots, drawn with Three.js, changes shape as the page scrolls: an eye that follows the cursor, a pattern on each project card, a loose cloud, then an envelope that opens when the email button is hovered (on phones, when you reach it).

- `src/dots/shapes.js`: the four shapes and the card patterns.
- `src/dots/field.js`: the renderer, scroll timing and cursor.
- `src/components/DotField.jsx`: loads the above after the page has painted.

Any element with `data-dots="eye|plate|cloud|envelope"` is a slot, and the shape fills whatever size the layout gives it. Colours come from `src/tokens.css`. Visitors who prefer reduced motion get still pictures, and without WebGL the slots close up.

Dependencies: React, Tailwind and Three.js (plus Vite to build).
