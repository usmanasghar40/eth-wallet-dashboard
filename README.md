# ETH Wallet Dashboard

**M2DISS UE Blockchain 2026** — Mini website displaying the ETH balance and transaction history of a user's cryptocurrency wallet on Sepolia testnet.

## Features

- **Connect with MetaMask** — Single-page app with login via MetaMask extension
- **ETH Balance** — Displays balance on Sepolia testnet
- **Last 10 Transactions** — Status, date, sender, recipient, value, link to Sepolia Etherscan
- **Decoupled Architecture** — Frontend (display) and Backend (blockchain data) are separate

## Prerequisites

- [Node.js](https://nodejs.org/) 18+
- [MetaMask](https://metamask.io/) browser extension
- A wallet with Sepolia ETH (use a [faucet](https://sepoliafaucet.com/) if needed)

## Setup

### 1. Backend

```bash
cd backend
npm install
```

Create a `.env` file (copy from `.env.example`):

```bash
cp .env.example .env
```

Edit `.env` and set:

- `SEPOLIA_RPC_URL` — Your Sepolia RPC endpoint
- `ETHERSCAN_API_KEY` — Your Etherscan API key (Sepolia-compatible)

```bash
npm start
```

The API runs on `http://localhost:3001`.

### 2. Frontend

Open the frontend in a browser. Options:

**Option A — Local server (recommended)**

```bash
cd frontend
npx serve -p 3000
```

Then open: http://localhost:3000

**Option B — Direct file**

Open `frontend/index.html` in your browser. Ensure the backend is running and update `API_BASE` in `frontend/app.js` if needed (e.g. `http://localhost:3001`).

## Project Structure

```
eth-wallet-dashboard/
├── backend/           # Node.js + Express + ethers.js
│   ├── server.js      # API: balance, transactions
│   ├── .env.example
│   └── package.json
├── frontend/          # Vanilla JavaScript, HTML, CSS
│   ├── index.html
│   ├── styles.css
│   └── app.js         # MetaMask + API calls
└── README.md
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/balance/:address` | ETH balance for address |
| GET | `/api/transactions/:address` | Last 10 transactions |
| GET | `/api/health` | Health check |

## Tech Stack

- **Frontend:** HTML, CSS, JavaScript (vanilla)
- **Backend:** Node.js, Express
- **Blockchain:** ethers.js, Etherscan API (Sepolia)
- **Wallet:** MetaMask extension

## References

- [MetaMask Docs](https://docs.metamask.io/guide/getting-started.html)
- [Sepolia Etherscan](https://sepolia.etherscan.io)
- [ethers.js](https://docs.ethers.org/)
