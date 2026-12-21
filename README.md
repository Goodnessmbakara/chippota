# Chippota

Chippota is a transparent shared expense, paid class, and savings pooling app for everyday Nigerian group costs, from shared generator and solar fuel to transport, utilities, rent, bulk food, and campus bills.

Phase 1 ships a production-ready landing page, an interactive demo dashboard, and a Vercel-ready Hono API scaffold. Preview figures are labeled demo data while the Solana devnet MVP is wired up in Phase 2.

## Core Features

- **Solana Pay & Blinks**: Generate shareable Solana Blinks and unique Solana Pay QR codes/links per member and billing cycle using reference keys for instant on-chain verification.
- **Classes & Customizable Payer Forms**: Create paid classes or contribution categories with required or optional payer fields (such as registration number, phone number, email, or custom fields), stored at the app layer and linked to each confirmed transaction signature with privacy and consent controls.
- **Public On-Chain Dashboard**: Displays live USDC/SOL pool balances, contributor payment statuses, and every outflow linked to its Solana transaction signature—no wallet login required to audit.
- **AI Receipt Capture**: Upload or snap a receipt photo to extract vendor, amount, date, and category automatically with a lightweight vision/OCR model, with manual entry as a fallback.

## Stack

- Frontend: Vite, React, TypeScript, Tailwind CSS, shadcn/ui, Lucide
- Backend scaffold: Hono on Vercel (`GET /api/health`, `GET /api/pools/preview`)
- Tests: Vitest + React Testing Library

## Local development

```bash
npm install
npm run dev
```

This starts the Vite app on [http://localhost:5173](http://localhost:5173) and the Hono API on [http://localhost:3001](http://localhost:3001). Vite proxies `/api/*` to the local Hono server.

Useful endpoints:

- App: [http://localhost:5173](http://localhost:5173)
- Health: [http://localhost:5173/api/health](http://localhost:5173/api/health)
- Preview data: [http://localhost:5173/api/pools/preview](http://localhost:5173/api/pools/preview)

## Tests and production build

```bash
npm test
npm run build
```

`npm run build` typechecks the app and API, then writes the static frontend to `dist/`.

## Deploy to Vercel

1. Push this repository to GitHub.
2. Import `Goodnessmbakara/chippota` in the [Vercel dashboard](https://vercel.com/new).
3. Keep the detected Vite settings. `vercel.json` already routes `/api/*` to the Hono function and every other path to the built SPA.

No extra environment variables are required for Phase 1.

CLI alternative:

```bash
npx vercel
```

## Built For

Solana Campus Program UniUyo Demo Day.
