/**
 * ETH Wallet Dashboard - Frontend Application
 * M2DISS UE Blockchain 2026
 *
 * Handles Metamask connection and displays wallet data from the backend API.
 * Decoupled from backend - all blockchain data is fetched via REST.
 */

const SEPOLIA_CHAIN_ID = '0xaa36a7'; // 11155111 in hex
const API_BASE = 'http://localhost:3001';

// DOM elements
const loginSection = document.getElementById('login-section');
const dashboardSection = document.getElementById('dashboard-section');
const connectBtn = document.getElementById('connect-btn');
const logoutBtn = document.getElementById('logout-btn');
const walletSection = document.getElementById('wallet-section');
const walletAddressEl = document.getElementById('wallet-address');
const balanceValue = document.getElementById('balance-value');
const balanceLoading = document.getElementById('balance-loading');
const balanceError = document.getElementById('balance-error');
const transactionsList = document.getElementById('transactions-list');
const transactionsLoading = document.getElementById('transactions-loading');
const transactionsError = document.getElementById('transactions-error');
const transactionsEmpty = document.getElementById('transactions-empty');
const toast = document.getElementById('toast');

/**
 * Show a toast notification
 * @param {string} message
 * @param {boolean} isError
 */
function showToast(message, isError = false) {
  toast.textContent = message;
  toast.className = 'toast' + (isError ? ' error' : '');
  toast.classList.remove('hidden');
  setTimeout(() => toast.classList.add('hidden'), 4000);
}

/**
 * Shorten an Ethereum address for display
 * @param {string} address
 * @returns {string}
 */
function shortenAddress(address) {
  if (!address || address.length < 10) return address;
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

/**
 * Format a timestamp to a readable date
 * @param {string} unixTimestamp
 * @returns {string}
 */
function formatDate(unixTimestamp) {
  const date = new Date(Number(unixTimestamp) * 1000);
  return date.toLocaleString();
}

/**
 * Check if MetaMask is installed
 * @returns {boolean}
 */
function hasMetaMask() {
  return typeof window !== 'undefined' && Boolean(window.ethereum);
}

/**
 * Request user to switch to Sepolia network
 * @returns {Promise<boolean>}
 */
async function switchToSepolia() {
  if (!window.ethereum) return false;
  try {
    await window.ethereum.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: SEPOLIA_CHAIN_ID }],
    });
    return true;
  } catch (err) {
    if (err.code === 4902) {
      showToast('Please add Sepolia network in MetaMask first.', true);
    } else {
      showToast(err.message || 'Failed to switch network', true);
    }
    return false;
  }
}

/**
 * Connect wallet via MetaMask
 * @returns {Promise<string|null>} Wallet address or null
 */
async function connectWallet() {
  if (!hasMetaMask()) {
    showToast('Please install MetaMask to use this app.', true);
    return null;
  }

  connectBtn.disabled = true;

  try {
    const accounts = await window.ethereum.request({
      method: 'eth_requestAccounts',
    });

    if (!accounts || accounts.length === 0) {
      showToast('No accounts found. Please unlock MetaMask.', true);
      return null;
    }

    const chainId = await window.ethereum.request({ method: 'eth_chainId' });
    if (chainId !== SEPOLIA_CHAIN_ID) {
      const switched = await switchToSepolia();
      if (!switched) {
        connectBtn.disabled = false;
        return null;
      }
    }

    return accounts[0];
  } catch (err) {
    if (err.code === 4001) {
      showToast('Connection rejected.', true);
    } else {
      showToast(err.message || 'Failed to connect', true);
    }
    return null;
  } finally {
    connectBtn.disabled = false;
  }
}

/**
 * Disconnect wallet (clear UI state)
 */
function disconnectWallet() {
  loginSection.classList.remove('hidden');
  dashboardSection.classList.add('hidden');
  walletSection.classList.add('hidden');
}

/**
 * Fetch ETH balance from backend
 * @param {string} address
 */
async function fetchBalance(address) {
  balanceValue.classList.add('hidden');
  balanceLoading.classList.remove('hidden');
  balanceError.classList.add('hidden');

  try {
    const res = await fetch(`${API_BASE}/api/balance/${address}`);
    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error || data.details || 'Failed to fetch balance');
    }

    balanceValue.textContent = `${Number(data.balance).toFixed(6)} ETH`;
    balanceValue.classList.remove('hidden');
  } catch (err) {
    balanceError.textContent = err.message;
    balanceError.classList.remove('hidden');
    showToast(err.message, true);
  } finally {
    balanceLoading.classList.add('hidden');
  }
}

/**
 * Fetch transaction list from backend
 * @param {string} address
 */
async function fetchTransactions(address) {
  transactionsList.innerHTML = '';
  transactionsLoading.classList.remove('hidden');
  transactionsError.classList.add('hidden');
  transactionsEmpty.classList.add('hidden');

  try {
    const res = await fetch(`${API_BASE}/api/transactions/${address}`);
    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error || data.details || 'Failed to fetch transactions');
    }

    transactionsLoading.classList.add('hidden');

    if (!data.transactions || data.transactions.length === 0) {
      transactionsEmpty.classList.remove('hidden');
      return;
    }

    data.transactions.forEach((tx) => {
      const li = document.createElement('li');
      li.className = 'tx-item';

      const statusClass = tx.isError ? 'failed' : 'success';
      const statusText = tx.isError ? 'Failed' : 'Success';

      li.innerHTML = `
        <div class="tx-header">
          <a href="${tx.etherscanUrl}" target="_blank" rel="noopener" class="tx-hash" title="${tx.hash}">
            ${shortenAddress(tx.hash)}
          </a>
          <span class="tx-status ${statusClass}">${statusText}</span>
        </div>
        <div class="tx-meta">
          <span>${formatDate(tx.timestamp)}</span>
          <span>From: ${shortenAddress(tx.from)}</span>
          <span>To: ${shortenAddress(tx.to || 'Contract')}</span>
          <span class="tx-value">${Number(tx.valueEth).toFixed(6)} ETH</span>
        </div>
      `;

      transactionsList.appendChild(li);
    });
  } catch (err) {
    transactionsLoading.classList.add('hidden');
    transactionsError.textContent = err.message;
    transactionsError.classList.remove('hidden');
    showToast(err.message, true);
  }
}

/**
 * Show dashboard for connected wallet
 * @param {string} address
 */
async function showDashboard(address) {
  loginSection.classList.add('hidden');
  dashboardSection.classList.remove('hidden');
  walletSection.classList.remove('hidden');

  walletAddressEl.textContent = shortenAddress(address);
  walletAddressEl.title = address;

  await Promise.all([fetchBalance(address), fetchTransactions(address)]);
}

/**
 * Initialize app
 */
function init() {
  connectBtn.addEventListener('click', async () => {
    const address = await connectWallet();
    if (address) {
      await showDashboard(address);
    }
  });

  logoutBtn.addEventListener('click', () => {
    disconnectWallet();
  });

  // Listen for account/network changes
  if (window.ethereum) {
    window.ethereum.on('accountsChanged', (accounts) => {
      if (!accounts || accounts.length === 0) {
        disconnectWallet();
      } else {
        showDashboard(accounts[0]);
      }
    });

    window.ethereum.on('chainChanged', () => {
      window.location.reload();
    });
  }
}

init();
