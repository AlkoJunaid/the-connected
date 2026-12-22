# The Connected

*Everything is connected. The interesting part is discovering how.*

An interactive universe of 114 concepts across data, product, customer, business, technology, design and growth. Every connection carries a sentence that explains it.

It is a static site. There is no backend, database, account or paid service.

## Run it on your computer

You need [Node.js](https://nodejs.org) 20.9 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm test` | Checks the knowledge graph for broken links, gaps and dead ends |
| `npm run typecheck` | TypeScript check |
| `npm run build` | Production build |
| `npm start` | Serves the production build |

## Deploy to Vercel

### With GitHub (recommended, because every push then updates the site)

1. Create an empty repository on GitHub, for example `the-connected`.
2. In this folder, run:

   ```bash
   git init
   git add .
   git commit -m "The Connected"
   git branch -M main
   git remote add origin https://github.com/YOUR-NAME/the-connected.git
   git push -u origin main
   ```

3. Go to https://vercel.com/new, choose the repository and press **Deploy**. Vercel recognises Next.js, so leave every setting as it is.

### Without GitHub

```bash
npx vercel          # sign in and create a preview
npx vercel --prod   # publish it
```

### Custom domain

1. In Vercel, open the project, then **Settings** and **Domains**, and add your domain or a subdomain such as `connected.example.com`.
2. Vercel shows the exact DNS record to create. A subdomain normally needs one CNAME record.
3. Add that record wherever the DNS for your domain is managed. This may not be the company you bought it from. If the nameservers point to Netlify, for example, add the record in Netlify.
4. Wait for Vercel to show the domain as valid. The certificate is issued automatically.
5. In **Settings**, then **Environment Variables**, set `NEXT_PUBLIC_SITE_URL` to `https://connected.example.com` and redeploy. Link previews will then use your own address.

## Add to the universe

All content lives in `data/`. Nothing else needs to change.

**A concept** goes in the file for its domain, such as `data/concepts/growth.ts`:

```ts
{ id: "pricing-page", label: "Pricing Page", parent: "conversion", category: "Funnel",
  description: "...", why: "...", application: "...", kpis: ["...", "...", "..."], aliases: ["plans"] }
```

`parent` is a domain id for a main concept, or a concept id for a deeper level. The position, size and colour are worked out for you.

**A relationship** goes in `data/relations.ts`:

```ts
r("pricing-page", "drives", "conversion", "Clear plans help people decide without contacting anyone."),
```

Choose `drives`, `informs`, `enables` or `relates`. Then run `npm test`. It will tell you if an id is wrong, a pair is repeated or a concept is a dead end.

**A discovery story or a suggested question** goes in `data/stories.ts`.

## How it is built

| Folder | Contents |
| --- | --- |
| `data/` | Concepts, relationships and stories, fully typed |
| `lib/graph.ts` | Connections, search, suggestions and the path finder |
| `lib/layout.ts` | Gives every node a position, the same on each visit |
| `lib/store.ts` | Application state (Zustand) |
| `lib/scene.ts` | Draws the universe on a canvas |
| `components/` | Interface, panels and gestures |
| `tests/` | Checks on the content and the path finder |

Next.js, React, TypeScript, Tailwind CSS, Cytoscape.js, Framer Motion and Lucide.

Cytoscape handles positions, dragging, pan, zoom and touch. The drawing is done by a small custom renderer, which keeps labels sharp at every zoom and lets light move along the connections.

**How the path finder chooses.** The path with the fewest steps usually runs through a domain, which explains nothing. Each type of relationship therefore has a cost, and following one backwards costs more. The weights are at the top of the path section in `lib/graph.ts`.

**Links to share.** `/#churn` opens a concept. `/#python--revenue` opens the path between two.

This is an independent educational project. The concepts are general knowledge and the examples are illustrative.
