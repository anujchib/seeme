# seeme

Personal portfolio built with React, Vite and Tailwind CSS v4. The look comes from the Hallmark "Ink" theme (white paper, plain black, one teal, Epilogue type), with a Marquee Hero opening and a filterable Portfolio Grid.

## Run it

```bash
npm install
npm run dev      # local dev server
npm run build    # production build in dist/
```

## Make it yours

All the words on the page live in `src/content.js`. Replace every `[BRACKETED]` placeholder with your own name, projects, skills and links. Nothing else needs editing to get a real page.

- `src/tokens.css` and `src/base.css`: the Ink theme as Tailwind tokens (`bg-paper`, `text-ink`, `rounded-card`).
- `src/components/`: Nav, Hero, Work, About, Contact.
- `src/index.css`: imports and the few custom rules.

Dependencies: React and Tailwind only (plus Vite to build).
