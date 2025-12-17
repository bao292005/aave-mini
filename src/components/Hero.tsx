"use client";
import { useAppStore } from "@/lib/store";
import Card from "@/components/Card";
import MarketSelector from "@/components/MarketSelector";

export default function Hero() {
  const { portfolio, claimRewards, selectedMarket, marketVersion } = useAppStore();
  const netWorth = portfolio.netWorthUSD;
  const netAPY = 0; // demo: tính toán thực tế sẽ cần weighted APY
  const rewards = portfolio.rewards;

  return (
    <section className="relative mb-6 overflow-hidden rounded-2xl border border-white/15 p-6">
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#6f3df1]/25 via-[#aa3df1]/15 to-[#3f8ef1]/25" />
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold text-white">{selectedMarket} Instance</h1>
            <span className="text-xs rounded-md bg-white/15 px-2 py-0.5 text-white">{marketVersion.toUpperCase()}</span>
            <MarketSelector />
          </div>
          <p className="mt-1 text-sm text-white">
            Main Ethereum market with the largest selection of assets and yield options
          </p>
        </div>
        <button className="rounded-xl border border-white/25 px-3 py-1.5 text-sm hover:bg-white/10 text-white">VIEW TRANSACTIONS</button>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card>
          <div className="text-sm ">Net worth</div>
          <div className="mt-1 text-2xl font-semibold ">${netWorth.toLocaleString()}</div>
        </Card>
        <Card>
          <div className="text-sm ">Net APY</div>
          <div className="mt-1 text-2xl font-semibold ">{netAPY}%</div>
        </Card>
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm ">Available rewards</div>
              <div className="mt-1 text-2xl font-semibold ">
                {rewards.aave.toFixed(2)} AAVE • {rewards.gho.toFixed(2)} GHO
              </div>
            </div>
            <button
              className="rounded-xl bg-white px-3 py-1.5 text-sm font-medium text-black"
              onClick={() => claimRewards("gho")}
            >
              CLAIM
            </button>
          </div>
        </Card>
      </div>
    </section>
  );
}