export const fmtUSD = (n: number) =>
  n.toLocaleString(undefined, { style: "currency", currency: "USD", maximumFractionDigits: 2 });

export const pct = (n: number) => `${n.toFixed(2)}%`;


