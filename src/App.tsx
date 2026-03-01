import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { Shield, ShieldAlert, Wallet, Lock, Unlock, AlertCircle, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

declare global {
  interface Window {
    ethereum: any;
  }
}

// Minimal ABI for interaction
const ESCROW_ABI = [
  "function deposit() external payable",
  "function withdraw(uint256 amount) external",
  "function pause() external",
  "function unpause() external",
  "function finalize() external",
  "function state() external view returns (uint8)",
  "function balances(address) external view returns (uint256)",
  "function admin() external view returns (address)",
  "event Deposited(address indexed user, uint256 amount)",
  "event Withdrawn(address indexed user, uint256 amount)",
  "event StateChanged(uint8 newState)"
];

const STATES = ["Active", "Paused", "Finalized"];

export default function App() {
  const [account, setAccount] = useState<string | null>(null);
  const [contractAddress, setContractAddress] = useState("");
  const [isSecure, setIsSecure] = useState(true);
  const [balance, setBalance] = useState("0");
  const [contractState, setContractState] = useState<string>("Unknown");
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [networkName, setNetworkName] = useState<string | null>(null);

  const connectWallet = async () => {
    setError(null);
    setLoading(true);
    
    try {
      if (typeof window.ethereum !== 'undefined') {
        const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
        if (accounts && accounts.length > 0) {
          setAccount(accounts[0]);
          setError(null);
        } else {
          throw new Error("No accounts found. Please unlock your MetaMask.");
        }
      } else {
        throw new Error(
          "MetaMask not detected. If installed, please ensure it has permission to access this page. " +
          "Try refreshing or opening the app in a full window."
        );
      }
    } catch (err: any) {
      setError(err.message || "Failed to connect wallet");
    } finally {
      setLoading(false);
    }
  };

  const getContract = async () => {
    if (!account || !contractAddress) return null;
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      return new ethers.Contract(contractAddress, ESCROW_ABI, signer);
    } catch (err) {
      console.error(err);
      return null;
    }
  };

  const refreshData = async () => {
    const contract = await getContract();
    
    if (!account) {
      setContractState("Connect Wallet");
      return;
    }

    if (!contractAddress) {
      setContractState("Enter Address");
      return;
    }

    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const network = await provider.getNetwork();
      setNetworkName(network.name === 'unknown' ? `Chain ID: ${network.chainId}` : network.name);

      // Check if code exists at address
      const code = await provider.getCode(contractAddress);
      if (code === "0x") {
        setContractState("No Contract Found");
        return;
      }

      const [userBal, s, adm] = await Promise.all([
        contract.balances(account),
        contract.state(),
        contract.admin()
      ]);
      
      setBalance(ethers.formatEther(userBal));
      setContractState(STATES[Number(s)]);
      setIsAdmin(adm.toLowerCase() === account.toLowerCase());
      setError(null);
    } catch (err: any) {
      console.error("Fetch error:", err);
      setContractState("Error / Wrong Net");
      if (err.message.includes("call revert exception")) {
        setError("The address provided is not a valid Escrow contract.");
      } else {
        setError("Failed to fetch contract data. Ensure MetaMask is on the correct network.");
      }
    }
  };

  useEffect(() => {
    refreshData();
  }, [account, contractAddress]);

  const handleAction = async (action: () => Promise<any>) => {
    setLoading(true);
    setError(null);
    try {
      const tx = await action();
      await tx.wait();
      await refreshData();
    } catch (err: any) {
      setError(err.reason || err.message || "Transaction failed");
    } finally {
      setLoading(false);
    }
  };

  const deposit = () => handleAction(async () => {
    const contract = await getContract();
    return contract!.deposit({ value: ethers.parseEther(amount) });
  });

  const withdraw = () => handleAction(async () => {
    const contract = await getContract();
    return contract!.withdraw(ethers.parseEther(amount));
  });

  const togglePause = () => handleAction(async () => {
    const contract = await getContract();
    return contractState === "Active" ? contract!.pause() : contract!.unpause();
  });

  const rpcUrl = typeof window !== 'undefined' ? `${window.location.origin}/api/rpc` : "";

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-zinc-100 font-sans selection:bg-emerald-500/30">
      <div className="max-w-4xl mx-auto px-6 py-12">
        {/* Local Test Helper */}
        <div className="mb-8 bg-emerald-500/5 border border-emerald-500/20 rounded-2xl p-4">
          <h3 className="text-[10px] font-mono uppercase text-emerald-500 mb-2 flex items-center gap-2">
            <RefreshCw size={10} /> Local Test Setup
          </h3>
          <p className="text-xs text-zinc-400 mb-3">
            To test locally, add this network to MetaMask:
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[10px] font-mono">
            <div className="bg-black/40 p-2 rounded border border-zinc-800">
              <span className="text-zinc-500">RPC URL:</span> <span className="text-emerald-400 break-all">{rpcUrl}</span>
            </div>
            <div className="bg-black/40 p-2 rounded border border-zinc-800">
              <span className="text-zinc-500">Chain ID:</span> <span className="text-emerald-400">1337</span>
            </div>
          </div>
          <p className="text-[10px] text-zinc-500 mt-2 italic">
            * Use the addresses from the deployment log (Vulnerable: 0x5FbDB..., Secure: 0xe7f17...)
          </p>
        </div>

        {/* Header */}
        <header className="mb-12 flex justify-between items-end border-b border-zinc-800 pb-8">
          <div>
            <h1 className="text-4xl font-light tracking-tight mb-2">
              Escrow <span className="font-semibold text-emerald-500">System</span>
            </h1>
            <p className="text-zinc-500 text-sm uppercase tracking-widest font-mono">
              Invariant-Driven Security Demonstration
            </p>
          </div>
          <button
            onClick={connectWallet}
            className="flex items-center gap-2 px-4 py-2 rounded-full border border-zinc-700 hover:border-emerald-500 transition-colors font-mono text-xs"
          >
            <Wallet size={14} />
            {account ? `${account.slice(0, 6)}...${account.slice(-4)}` : "Connect Wallet"}
          </button>
        </header>

        <main className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Configuration Card */}
          <section className="space-y-6">
            <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-6">
              <h2 className="text-xs font-mono uppercase text-zinc-500 mb-4 flex items-center gap-2">
                <Lock size={12} /> Configuration
              </h2>
              
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between items-end mb-1 ml-1">
                    <label className="block text-xs text-zinc-400">Contract Address</label>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => setContractAddress("0x5FbDB2315678afecb367f032d93F642f64180aa3")}
                        className="text-[9px] text-emerald-500/60 hover:text-emerald-500 font-mono uppercase"
                      >
                        [Vulnerable]
                      </button>
                      <button 
                        onClick={() => setContractAddress("0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512")}
                        className="text-[9px] text-emerald-500/60 hover:text-emerald-500 font-mono uppercase"
                      >
                        [Secure]
                      </button>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={contractAddress}
                    onChange={(e) => setContractAddress(e.target.value)}
                    placeholder="0x..."
                    className="w-full bg-black border border-zinc-800 rounded-xl px-4 py-3 text-sm font-mono focus:outline-none focus:border-emerald-500 transition-colors"
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => setIsSecure(true)}
                    className={`flex-1 py-2 rounded-lg text-xs font-medium transition-all flex items-center justify-center gap-2 ${
                      isSecure ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/50' : 'bg-zinc-800 text-zinc-400'
                    }`}
                  >
                    <Shield size={14} /> Secure
                  </button>
                  <button
                    onClick={() => setIsSecure(false)}
                    className={`flex-1 py-2 rounded-lg text-xs font-medium transition-all flex items-center justify-center gap-2 ${
                      !isSecure ? 'bg-red-500/10 text-red-500 border border-red-500/50' : 'bg-zinc-800 text-zinc-400'
                    }`}
                  >
                    <ShieldAlert size={14} /> Vulnerable
                  </button>
                </div>
              </div>
            </div>

            {/* Status Card */}
            <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-6">
              <h2 className="text-xs font-mono uppercase text-zinc-500 mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <RefreshCw size={12} /> Live Status
                </div>
                <button 
                  onClick={refreshData}
                  className="text-[9px] hover:text-emerald-500 transition-colors"
                >
                  Sync Now
                </button>
              </h2>
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-black/40 p-4 rounded-xl border border-zinc-800/50">
                  <p className="text-[10px] uppercase text-zinc-500 mb-1 flex justify-between">
                    State
                    {networkName && <span className="text-[8px] opacity-50">{networkName}</span>}
                  </p>
                  <p className={`text-lg font-medium ${contractState === 'Active' ? 'text-emerald-400' : 'text-amber-400'}`}>
                    {contractState}
                  </p>
                </div>
                <div className="bg-black/40 p-4 rounded-xl border border-zinc-800/50">
                  <p className="text-[10px] uppercase text-zinc-500 mb-1">Your Balance</p>
                  <p className="text-lg font-medium text-white font-mono">
                    {balance} <span className="text-xs text-zinc-500">ETH</span>
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Interaction Card */}
          <section className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-6 flex flex-col">
            <h2 className="text-xs font-mono uppercase text-zinc-500 mb-6 flex items-center gap-2">
              <Unlock size={12} /> Interaction
            </h2>

            <div className="flex-1 space-y-6">
              <div>
                <label className="block text-xs text-zinc-400 mb-2 ml-1">Amount (ETH)</label>
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.0"
                  className="w-full bg-black border border-zinc-800 rounded-xl px-4 py-4 text-2xl font-mono focus:outline-none focus:border-emerald-500 transition-colors"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <button
                  onClick={deposit}
                  disabled={loading || !account}
                  className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-xl py-4 font-medium transition-colors"
                >
                  Deposit
                </button>
                <button
                  onClick={withdraw}
                  disabled={loading || !account}
                  className="bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 text-white rounded-xl py-4 font-medium transition-colors"
                >
                  Withdraw
                </button>
              </div>

              {isAdmin && (
                <div className="pt-6 border-t border-zinc-800">
                  <p className="text-[10px] uppercase text-zinc-500 mb-3 font-mono">Admin Controls</p>
                  <button
                    onClick={togglePause}
                    disabled={loading}
                    className="w-full border border-amber-500/30 text-amber-500 hover:bg-amber-500/10 rounded-xl py-3 text-sm font-medium transition-colors"
                  >
                    {contractState === "Active" ? "Emergency Pause" : "Resume Operations"}
                  </button>
                </div>
              )}
            </div>

            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="mt-6 p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex flex-col gap-3"
                >
                  <div className="flex items-start gap-3">
                    <AlertCircle className="text-red-500 shrink-0" size={16} />
                    <p className="text-xs text-red-400 leading-relaxed break-words">
                      {error}
                    </p>
                  </div>
                  {error.includes("not detected") && (
                    <div className="pl-7 space-y-2">
                      <p className="text-[10px] text-zinc-500 uppercase font-mono">Troubleshooting:</p>
                      <ul className="text-[10px] text-zinc-400 list-disc list-inside space-y-1">
                        <li>Ensure MetaMask is installed and unlocked</li>
                        <li>Check "Connected Sites" in MetaMask settings</li>
                        <li>Try refreshing this page</li>
                        <li>Open the app via the "Shared App URL" in a new tab</li>
                      </ul>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </section>
        </main>

        <footer className="mt-12 text-center">
          <p className="text-zinc-600 text-[10px] font-mono uppercase tracking-[0.2em]">
            Academic Security Demonstration • Testnet Only
          </p>
        </footer>
      </div>
    </div>
  );
}
