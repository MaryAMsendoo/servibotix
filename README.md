# ServiBotix

A dashboard for running a business on WhatsApp. Sellers connect their **WhatsApp Business** account, auto-reply to customers, and manage products, orders and payments in one place.

**Live demo:** https://servibotix.vercel.app

## Features

- **WhatsApp integration.** Connect a WhatsApp Business account, read customer chats and turn on auto-replies.
- **Store management.** Products, orders (with status tracking) and customers.
- **Analytics.** Sales charts and transaction history.
- **Subscriptions.** Plan selection and payment verification.
- **Secure auth.** Sign-up with verification, login, password reset, and token refresh handled on the server.

## How it works

The browser never talks to the backend directly. All requests go through Next.js route handlers (`/api/auth/*` and `/api/proxy/*`). These forward them to the backend API, which keeps auth tokens and the backend URL off the client.

## Tech stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS · Recharts · Lucide icons

## Run it locally

```bash
git clone https://github.com/MaryAMsendoo/servibotix.git
cd servibotix
npm install
cp .env.example .env.local   # then fill in your values
npm run dev
```

Open http://localhost:3000.

## Project structure

```
src/
  app/(auth)/        login, sign-up, verification, password reset
  app/(dashboard)/   products, orders, customers, WhatsApp, analytics…
  app/api/           auth and proxy route handlers
  components/        layout and reusable UI components
  contexts/          auth and notification state
  lib/api/           typed API client modules
```
