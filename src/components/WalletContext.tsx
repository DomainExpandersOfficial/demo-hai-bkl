"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { Coins, CreditCard, CheckCircle2, X } from "lucide-react";

interface Transaction {
  id: string;
  label: string;
  usd: number;
  coins: number;
  date: string;
}

export type UserRole = "client" | "freelancer";

interface WalletContextValue {
  isLoggedIn: boolean;
  userRole: UserRole | null;
  login: (role: UserRole) => void;
  logout: () => void;
  coins: number;
  transactions: Transaction[];
  openTopUp: () => void;
  addCoinsFromPayment: (usdAmount: number, method: string) => void;
}

const WalletContext = createContext<WalletContextValue | null>(null);

const COINS_PER_USD = 10;
const STORAGE_KEY = "wellcraft_wallet_v2";

export function useWallet() {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error("useWallet must be used inside WalletProvider");
  return ctx;
}

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userRole, setUserRole] = useState<UserRole | null>(null);
  const [coins, setCoins] = useState<number>(1250);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedUsd, setSelectedUsd] = useState<number>(100);
  const [method, setMethod] = useState<"Card" | "UPI">("Card");
  const [paidSuccess, setPaidSuccess] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (typeof parsed.isLoggedIn === "boolean") setIsLoggedIn(parsed.isLoggedIn);
        if (parsed.userRole === "client" || parsed.userRole === "freelancer") setUserRole(parsed.userRole);
        if (typeof parsed.coins === "number") setCoins(parsed.coins);
        if (Array.isArray(parsed.transactions)) setTransactions(parsed.transactions);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  function persist(nextState: {
    isLoggedIn: boolean;
    userRole: UserRole | null;
    coins: number;
    transactions: Transaction[];
  }) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
    } catch {
      // ignore storage errors
    }
  }

  function login(role: UserRole) {
    setIsLoggedIn(true);
    setUserRole(role);
    persist({ isLoggedIn: true, userRole: role, coins, transactions });
  }

  function logout() {
    setIsLoggedIn(false);
    setUserRole(null);
    setModalOpen(false);
    persist({ isLoggedIn: false, userRole: null, coins, transactions });
  }

  function addCoinsFromPayment(usdAmount: number, payMethod: string) {
    if (!isLoggedIn) return;
    const earnedCoins = Math.round(usdAmount * COINS_PER_USD);
    const nextCoins = coins + earnedCoins;
    const newTxn: Transaction = {
      id: `TXN-${Math.floor(100 + Math.random() * 900)}`,
      label: `Paid via ${payMethod}`,
      usd: usdAmount,
      coins: earnedCoins,
      date: "Just now",
    };
    const nextTxns = [newTxn, ...transactions].slice(0, 8);
    setCoins(nextCoins);
    setTransactions(nextTxns);
    persist({ isLoggedIn, userRole, coins: nextCoins, transactions: nextTxns });
  }

  function handlePay(e: React.FormEvent) {
    e.preventDefault();
    if (!isLoggedIn || selectedUsd <= 0) return;
    addCoinsFromPayment(selectedUsd, method);
    setPaidSuccess(true);
    setTimeout(() => {
      setPaidSuccess(false);
      setModalOpen(false);
    }, 1200);
  }

  return (
    <WalletContext.Provider
      value={{
        isLoggedIn,
        userRole,
        login,
        logout,
        coins,
        transactions,
        openTopUp: () => {
          if (isLoggedIn) setModalOpen(true);
        },
        addCoinsFromPayment,
      }}
    >
      {children}

      {modalOpen && isLoggedIn && (
        <div className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0f0f0f] rounded-2xl border border-[#333333] max-w-md w-full p-6 shadow-2xl space-y-5 relative text-white">
            <button
              onClick={() => setModalOpen(false)}
              className="absolute right-4 top-4 p-1.5 rounded-full text-[#808080] hover:text-white hover:bg-white/10 cursor-pointer transition"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#30f1c7]/15 border border-[#30f1c7]/30 text-[#30f1c7] flex items-center justify-center">
                <Coins className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white">Add CraftCoins</h2>
                <p className="text-xs text-[#999999]">Instant conversion ($1 = 10 CC)</p>
              </div>
            </div>

            {paidSuccess ? (
              <div className="py-8 text-center space-y-2">
                <CheckCircle2 className="w-10 h-10 text-[#30f1c7] mx-auto" />
                <p className="text-base font-bold text-white">
                  +{(selectedUsd * COINS_PER_USD).toLocaleString()} CraftCoins Added!
                </p>
                <p className="text-xs text-[#999999]">
                  New balance: {coins.toLocaleString()} CC
                </p>
              </div>
            ) : (
              <form onSubmit={handlePay} className="space-y-4">
                <div>
                  <p className="text-xs font-medium text-[#999999] mb-2">
                    Select Amount (USD → Digital Coins)
                  </p>
                  <div className="grid grid-cols-3 gap-2.5">
                    {[50, 100, 250].map((amt) => (
                      <button
                        type="button"
                        key={amt}
                        onClick={() => setSelectedUsd(amt)}
                        className={`p-3 rounded-xl border text-center transition cursor-pointer ${
                          selectedUsd === amt
                            ? "border-[#a974ff] bg-[#1b1340] ring-1 ring-[#a974ff]"
                            : "border-[#262626] bg-[#161616] hover:border-[#4d4d4d]"
                        }`}
                      >
                        <p className="text-sm font-bold text-white">${amt}</p>
                        <p className="text-[11px] font-semibold text-[#30f1c7]">
                          {(amt * COINS_PER_USD).toLocaleString()} CC
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-medium text-[#999999] mb-2">Payment Method</p>
                  <div className="grid grid-cols-2 gap-2.5">
                    {(["Card", "UPI"] as const).map((m) => (
                      <button
                        type="button"
                        key={m}
                        onClick={() => setMethod(m)}
                        className={`py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition ${
                          method === m
                            ? "border-white bg-white text-black"
                            : "border-[#262626] bg-[#161616] text-[#b3b3b3] hover:border-[#4d4d4d]"
                        }`}
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        {m}
                      </button>
                    ))}
                  </div>
                </div>

                <button type="submit" className="wc-btn-primary w-full py-3.5">
                  Pay ${selectedUsd} → Get {(selectedUsd * COINS_PER_USD).toLocaleString()} CC
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </WalletContext.Provider>
  );
}
