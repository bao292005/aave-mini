export const mockUser = {
  address: "0x0000...DEMO",
  connected: false, // sẽ bật khi "Connect" giả lập
};

export const mockPortfolio = {
  netWorthUSD: 12543.12,
  healthFactor: 1.87,
  supplied: [
    { token: "USDC", amount: 3200, apy: 3.52 },
    { token: "GHO", amount: 1200, apy: 4.10 },
  ],
  borrowed: [
    { token: "ETH", amount: 0.45, apy: 5.3, rateType: "variable" },
  ],
  rewards: { aave: 12.34, gho: 25.5 },
};

export const mockMarkets = [
  { token: "USDC", supplyAPY: 3.4, borrowAPY: 5.1, liquidity: 12_000_000 },
  { token: "ETH", supplyAPY: 1.8, borrowAPY: 4.9, liquidity: 5_200_000 },
  { token: "GHO", supplyAPY: 4.2, borrowAPY: 0, liquidity: 2_000_000 },
];

export const mockSavings = {
  token: "GHO",
  apy: 4.25,
  shares: 1000,        // sGHO shares giả lập
  claimable: 12.8,     // rewards giả
};
