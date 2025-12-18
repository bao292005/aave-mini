"use client";
import Link from "next/link";
import { use } from "react";
import { ConnectButton } from "@rainbow-me/rainbowkit";

type TokenRow = {
  alias: string;
  address: `0x${string}`;
  symbol: string;
  name: string;
  decimals: number;
  priceUsd: number;
  ltvBps: number;
  apySupplyBps: number;
  apyBorrowBps: number;
};

const TOKENS: TokenRow[] = [
  {
    alias: "demo",
    address: "0x14b93aA65938aeeEAB7A78876DaFf50e2b866Ab0" as `0x${string}`,
    symbol: "DEMO",
    name: "Demo Token",
    decimals: 6,
    priceUsd: 75,
    ltvBps: 8000,
    apySupplyBps: 420,
    apyBorrowBps: 950,
  },
  {
    alias: "usdc",
    address: "0x779877A7B0D9E8603169DdbD7836e478b4624789" as `0x${string}`,
    symbol: "USDC",
    name: "USD Coin",
    decimals: 6,
    priceUsd: 1,
    ltvBps: 9000,
    apySupplyBps: 150,
    apyBorrowBps: 350,
  },
  {
    alias: "weth",
    address: "0xB4FBF271143F4FBf7B91A5ded31805e42b2208d6" as `0x${string}`,
    symbol: "WETH",
    name: "Wrapped Ether",
    decimals: 18,
    priceUsd: 4200,
    ltvBps: 8250,
    apySupplyBps: 180,
    apyBorrowBps: 520,
  },
  {
    alias: "dai",
    address: "0x6B175474E89094C44Da98b954EedeAC495271d0F" as `0x${string}`,
    symbol: "DAI",
    name: "Dai Stablecoin",
    decimals: 18,
    priceUsd: 1,
    ltvBps: 9000,
    apySupplyBps: 140,
    apyBorrowBps: 320,
  },
  {
    alias: "wbtc",
    address: "0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599" as `0x${string}`,
    symbol: "WBTC",
    name: "Wrapped Bitcoin",
    decimals: 8,
    priceUsd: 68000,
    ltvBps: 7000,
    apySupplyBps: 110,
    apyBorrowBps: 380,
  },
  {
    alias: "link",
    address: "0x514910771AF9Ca656af840dff83E8264EcF986CA" as `0x${string}`,
    symbol: "LINK",
    name: "Chainlink",
    decimals: 18,
    priceUsd: 15.5,
    ltvBps: 7000,
    apySupplyBps: 160,
    apyBorrowBps: 480,
  },
  {
    alias: "uni",
    address: "0x1F9840a85d5aF5bf1D1762F925BDADdC4201F984" as `0x${string}`,
    symbol: "UNI",
    name: "Uniswap",
    decimals: 18,
    priceUsd: 6.8,
    ltvBps: 6800,
    apySupplyBps: 170,
    apyBorrowBps: 510,
  },
];

const fmtPct = (bps: number) => `${(bps / 100).toFixed(2)}%`;
const fmtUsd = (v: number) => `$${v.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;

export default function SlugMarketsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-[#0b0f14] text-white p-4 shadow-xl border border-[#1b2330]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="text-sm text-gray-300">Network:</div>
            <div className="px-2 py-1 rounded bg-[#12202f] text-gray-100">Sepolia</div>
            <div className="px-2 py-1 rounded bg-[#12202f] text-gray-100">Slug: {slug}</div>
          </div>
          {/* <div className="flex items-center gap-3">
            <ConnectButton />
          </div> */}
        </div>

        <div className="mt-4">
          <div className="text-lg font-semibold">Tokens</div>
          <div className="mt-3 space-y-3">
            {TOKENS.map((t) => (
              <div
                key={t.alias}
                className="flex items-center justify-between rounded-xl bg-[#111925] p-4 border border-[#1b2330]"
              >
                <div className="flex items-center gap-4">
                  <div className="h-10 w-10 rounded-full bg-[#0b0f14] border border-[#1b2330] flex items-center justify-center text-sm">
                    {t.symbol.slice(0, 2)}
                  </div>
                  <div>
                    <div className="text-sm text-gray-400">{t.name}</div>
                    <div className="text-xl font-medium">{t.symbol}</div>
                    <div className="mt-1 text-xs text-gray-500">{t.address}</div>
                    <div className="mt-1">
                      <span className="text-xs px-2 py-1 rounded bg-[#1b2330] text-gray-300">{t.alias}</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-4 text-sm">
                  <div>
                    <div className="text-gray-400">Price</div>
                    <div className="font-medium">{fmtUsd(t.priceUsd)}</div>
                  </div>
                  <div>
                    <div className="text-gray-400">LTV</div>
                    <div className="font-medium">{fmtPct(t.ltvBps)}</div>
                  </div>
                  <div>
                    <div className="text-gray-400">Supply APY</div>
                    <div className="font-medium">{fmtPct(t.apySupplyBps)}</div>
                  </div>
                  <div>
                    <div className="text-gray-400">Borrow APY</div>
                    <div className="font-medium">{fmtPct(t.apyBorrowBps)}</div>
                  </div>
                </div>

                <div className="flex items-center">
                  <Link
                    href={`/${t.alias}`}
                    className="px-4 py-2 rounded bg-green-700 hover:bg-green-600 text-white border border-[#1b2330]"
                  >
                    Open
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}