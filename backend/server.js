/**
 * ETH Wallet Dashboard - Backend Server
 * M2DISS UE Blockchain 2026
 *
 * Provides REST API for fetching wallet balance and transaction history
 * on Sepolia testnet. Decoupled from frontend - handles all blockchain interaction.
 */

import express from 'express';
import cors from 'cors';
import { ethers } from 'ethers';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Validate required environment variables
const SEPOLIA_RPC_URL = process.env.SEPOLIA_RPC_URL;
const ETHERSCAN_API_KEY = process.env.ETHERSCAN_API_KEY;

if (!SEPOLIA_RPC_URL || !ETHERSCAN_API_KEY) {
  console.error(
    'Missing required env vars. Copy .env.example to .env and set:\n' +
      '  - SEPOLIA_RPC_URL (Sepolia RPC endpoint)\n' +
      '  - ETHERSCAN_API_KEY (Sepolia-compatible API key)'
  );
  process.exit(1);
}

// Etherscan API V2 (api-sepolia.etherscan.io is deprecated)
const ETHERSCAN_BASE_URL = 'https://api.etherscan.io/v2/api';
const SEPOLIA_CHAIN_ID = 11155111;

/**
 * Ethers.js provider for Sepolia
 */
const provider = new ethers.JsonRpcProvider(SEPOLIA_RPC_URL);

/**
 * GET /api/balance/:address
 * Returns the ETH balance of the given address on Sepolia
 */
app.get('/api/balance/:address', async (req, res) => {
  try {
    const { address } = req.params;

    if (!ethers.isAddress(address)) {
      return res.status(400).json({ error: 'Invalid Ethereum address' });
    }

    const balanceWei = await provider.getBalance(address);
    const balanceEth = ethers.formatEther(balanceWei);

    res.json({
      address,
      balance: balanceEth,
      balanceWei: balanceWei.toString(),
    });
  } catch (err) {
    console.error('Balance fetch error:', err);
    res.status(500).json({
      error: 'Failed to fetch balance',
      details: err.message,
    });
  }
});

/**
 * GET /api/transactions/:address
 * Returns the last 10 transactions for the given address on Sepolia
 * Uses Etherscan API
 */
app.get('/api/transactions/:address', async (req, res) => {
  try {
    const { address } = req.params;

    if (!ethers.isAddress(address)) {
      return res.status(400).json({ error: 'Invalid Ethereum address' });
    }

    const url = new URL(ETHERSCAN_BASE_URL);
    url.searchParams.set('chainid', '11155111'); // Sepolia
    url.searchParams.set('module', 'account');
    url.searchParams.set('action', 'txlist');
    url.searchParams.set('address', address);
    url.searchParams.set('startblock', '0');
    url.searchParams.set('endblock', '99999999');
    url.searchParams.set('page', '1');
    url.searchParams.set('offset', '10');
    url.searchParams.set('sort', 'desc');
    url.searchParams.set('apikey', ETHERSCAN_API_KEY);

    const response = await fetch(url.toString());

    if (!response.ok) {
      throw new Error(`Etherscan API error: ${response.status}`);
    }

    const data = await response.json();

    if (data.status !== '1' && data.message !== 'No transactions found') {
      return res.status(500).json({
        error: 'Failed to fetch transactions',
        details: data.message || data.result,
      });
    }

    const transactions = Array.isArray(data.result) ? data.result : [];
    const formatted = transactions.slice(0, 10).map((tx) => ({
      hash: tx.hash,
      blockNumber: tx.blockNumber,
      timestamp: tx.timeStamp,
      from: tx.from,
      to: tx.to || null,
      value: tx.value,
      valueEth: ethers.formatEther(tx.value),
      gasUsed: tx.gasUsed,
      gasPrice: tx.gasPrice,
      isError: tx.isError === '1',
      txreceipt_status: tx.txreceipt_status,
      // Etherscan link for Sepolia
      etherscanUrl: `https://sepolia.etherscan.io/tx/${tx.hash}`,
    }));

    res.json({
      address,
      transactions: formatted,
    });
  } catch (err) {
    console.error('Transactions fetch error:', err);
    res.status(500).json({
      error: 'Failed to fetch transactions',
      details: err.message,
    });
  }
});

/**
 * GET /api/health
 * Health check endpoint
 */
app.get('/api/health', async (req, res) => {
  try {
    const network = await provider.getNetwork();
    res.json({
      ok: true,
      chainId: Number(network.chainId),
      chainIdHex: network.chainId.toString(),
    });
  } catch (err) {
    res.status(503).json({ ok: false, error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`ETH Wallet Dashboard API running on http://localhost:${PORT}`);
  console.log(`  - Balance:  GET /api/balance/:address`);
  console.log(`  - Tx list:  GET /api/transactions/:address`);
});
