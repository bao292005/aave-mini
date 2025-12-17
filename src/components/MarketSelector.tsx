"use client";
import { useState } from "react";
import { useAppStore } from "@/lib/store";

const V3_MARKETS = [
  "Core",
  "Prime",
  "Plasma",
  "Base",
  "Arbitrum",
  "Avalanche",
  "Linea",
  "Horizon RWA",
  "Sonic",
];

export default function MarketSelector() {
  const { selectedMarket, marketVersion, setSelectedMarket, setMarketVersion } = useAppStore();
  const [open, setOpen] = useState(false);
  const markets = marketVersion === "v3" ? V3_MARKETS : V3_MARKETS; // demo uses same list

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="rounded-xl border border-white/25 px-2 py-1 text-xs hover:bg-white/10 text-white"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        {selectedMarket} • {marketVersion.toUpperCase()}
      </button>

      {open && (
        <div className="absolute left-0 mt-2 w-80 rounded-2xl border border-white/15 bg-[#111827] p-3 shadow-xl text-white">
          <div className="flex gap-2 mb-3">
            <button
              onClick={() => setMarketVersion("v3")}
              className={`rounded-lg px-3 py-1 text-xs ${marketVersion === "v3" ? "bg-white text-black" : "border border-white/25"}`}
            >
              Version 3
            </button>
            <button
              onClick={() => setMarketVersion("v2")}
              className={`rounded-lg px-3 py-1 text-xs ${marketVersion === "v2" ? "bg-white text-black" : "border border-white/25"}`}
            >
              Version 2
            </button>
          </div>
          <div className="max-h-64 overflow-auto">
            {markets.map((m) => (
              <button
                key={m}
                onClick={() => { setSelectedMarket(m); setOpen(false); }}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm hover:bg-white/10 ${selectedMarket===m?"bg-white/10":""}`}
              >
                <span>{m}</span>
                {selectedMarket === m && <span className="text-xs">✓</span>}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}