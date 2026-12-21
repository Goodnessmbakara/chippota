# Chippota

Chippota is a transparent shared expense, paid class, and savings pooling app for everyday Nigerian group costs, from shared generator and solar fuel to transport, utilities, rent, bulk food, and campus bills.

Phase 2 is now fully integrated on **Solana devnet** with PostgreSQL (Drizzle ORM), wallet sign-in (SIWS), Solana Pay & Blinks, on-chain payment verification, live public dashboards, expense tracking, and AI receipt capture.

## Core Features

- **Solana Pay & Blinks**: Generate shareable Solana Blinks (`/actions.json`, `/api/actions/pay/:id`) and unique Solana Pay QR codes/links per member and billing cycle using reference keys for instant on-chain verification.
- **Wallet Admin Auth (SIWS)**: Pool admins sign a one-time nonce with Phantom, Solflare, or the built-in Devnet Test Wallet (`POST /api/auth/nonce`, `POST /api/auth/verify`). Public dashboards and payers need no login.
- **Classes & Customizable Payer Forms**: Create paid classes or contribution categories with required/optional and sensitive payer fields (such as registration number, phone number, email), stored at the app layer with consent and automatic public privacy masking.
- **Public On-Chain Dashboard (`/p/:poolId`)**: Displays live devnet USDC/SOL treasury balances via RPC, contributor payment statuses, and every outflow linked to its Solana Explorer transaction signature.
- **AI Receipt Capture & Expense Timeline (`/app`)**: Upload a receipt photo to extract vendor, amount, date, and category automatically via Vercel AI Gateway, with manual entry as a seamless fallback.

## Stack

- Frontend: Vite, React, TypeScript, React Router, Tailwind CSS, shadcn/ui, Lucide, `qrcode.react`
- Backend: Hono on Vercel + PostgreSQL + Drizzle ORM
- Blockchain: `@solana/web3.js`, `@solana/spl-token`, `@solana/actions`, `tweetnacl`
- Tests: Vitest + React Testing Library

## Local development

1. Copy `.env.example` to `.env` and set `DATABASE_URL` (local PostgreSQL or Neon Postgres).
2. Install dependencies, push the schema, seed the demo pools, and start the dev servers:

```bash
npm install
npm run db:push
npm run db:seed
npm run dev
```

This starts the Vite app on [http://localhost:5173](http://localhost:5173) and the Hono API on [http://localhost:3001](http://localhost:3001). Vite proxies `/api/*` and `/actions.json` to the local Hono server.

Useful routes:

- Landing page: [http://localhost:5173](http://localhost:5173)
- Admin Console: [http://localhost:5173/app](http://localhost:5173/app)
- Public Lodge Pool: [http://localhost:5173/p/lodge-b-fuel](http://localhost:5173/p/lodge-b-fuel)
- Public Paid Class: [http://localhost:5173/p/csc-301-tutorial](http://localhost:5173/p/csc-301-tutorial)
- Health: [http://localhost:5173/api/health](http://localhost:5173/api/health)
- Blinks manifest: [http://localhost:5173/actions.json](http://localhost:5173/actions.json)

## Tests, lint, and production build

```bash
npm run lint
npm test
npm run build
```

## Deploy to Vercel

1. Push this repository to GitHub.
2. Import `Goodnessmbakara/chippota` in the [Vercel dashboard](https://vercel.com/new) and attach a Neon Postgres database from the Vercel Marketplace.
3. Configure environment variables from `.env.example` (`DATABASE_URL`, `SESSION_SECRET`, `PUBLIC_APP_URL`, and optionally `AI_GATEWAY_API_KEY`, `SOLANA_RPC_URL`).
4. Run `npm run db:push && npm run db:seed` against the production database.

## Built For

Solana Campus Program UniUyo Demo Day.
