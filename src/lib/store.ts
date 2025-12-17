import { create } from "zustand";
import { mockUser, mockPortfolio, mockMarkets, mockSavings } from "@/data/mock";

type Supplied = { token: string; amount: number; apy: number };
type Borrowed = { token: string; amount: number; apy: number; rateType?: string };

type State = {
  user: { address: string; connected: boolean };
  portfolio: {
    netWorthUSD: number;
    healthFactor: number;
    supplied: Supplied[];
    borrowed: Borrowed[];
    rewards: { aave: number; gho: number };
  };
  markets: { token: string; supplyAPY: number; borrowAPY: number; liquidity: number }[];
  savings: { token: string; apy: number; shares: number; claimable: number };

  // market selection
  selectedMarket: string;
  marketVersion: "v3" | "v2";
  setSelectedMarket: (m: string) => void;
  setMarketVersion: (v: "v3" | "v2") => void;

  connect: () => void;
  disconnect: () => void;

  deposit: (token: string, amount: number) => void;
  withdraw: (token: string, amount: number) => void;
  claimRewards: (kind: "aave" | "gho") => void;

  depositSavings: (amount: number) => void;   // GHO -> sGHO
  withdrawSavings: (amount: number) => void;  // sGHO -> GHO
};

export const useAppStore = create<State>((set, get) => ({
  user: mockUser,
  portfolio: mockPortfolio,
  markets: mockMarkets,
  savings: mockSavings,

  // defaults for market selection
  selectedMarket: "Core",
  marketVersion: "v3",

  setSelectedMarket: (m) => set(() => ({ selectedMarket: m })),
  setMarketVersion: (v) => set(() => ({ marketVersion: v })),

  connect: () => set((s) => ({ user: { ...s.user, connected: true } })),
  disconnect: () => set((s) => ({ user: { ...s.user, connected: false } })),

  deposit: (token, amount) =>
    set((s) => {
      // tăng supplied[token], tăng netWorthUSD (minh họa)
      const supplied = [...s.portfolio.supplied];
      const i = supplied.findIndex((x) => x.token === token);
      if (i >= 0) supplied[i].amount += amount;
      else supplied.push({ token, amount, apy: 2.5 });
      return {
        portfolio: {
          ...s.portfolio,
          supplied,
          netWorthUSD: s.portfolio.netWorthUSD + amount, // giả định 1 token = 1 USD nếu stable
        },
      };
    }),

  withdraw: (token, amount) =>
    set((s) => {
      const supplied = s.portfolio.supplied.map((x) =>
        x.token === token ? { ...x, amount: Math.max(0, x.amount - amount) } : x
      );
      return {
        portfolio: {
          ...s.portfolio,
          supplied,
          netWorthUSD: Math.max(0, s.portfolio.netWorthUSD - amount),
        },
      };
    }),

  claimRewards: (kind) =>
    set((s) => ({
      portfolio: {
        ...s.portfolio,
        rewards: { ...s.portfolio.rewards, [kind]: 0 },
      },
    })),

  depositSavings: (amount) =>
    set((s) => ({
      savings: { ...s.savings, shares: s.savings.shares + amount },
      portfolio: {
        ...s.portfolio,
        // giả lập: giảm GHO supplied và tăng sGHO (thực tế sẽ khác)
        supplied: s.portfolio.supplied.map((x) =>
          x.token === "GHO" ? { ...x, amount: Math.max(0, x.amount - amount) } : x
        ),
      },
    })),

  withdrawSavings: (amount) =>
    set((s) => ({
      savings: { ...s.savings, shares: Math.max(0, s.savings.shares - amount) },
      portfolio: {
        ...s.portfolio,
        supplied: s.portfolio.supplied.map((x) =>
          x.token === "GHO" ? { ...x, amount: x.amount + amount } : x
        ),
      },
    })),
}));
