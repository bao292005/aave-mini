"use client";
import { useEffect, useMemo, useState } from "react";
import Card from "@/components/Card";
import { MINI_AAVE_ABI } from "@/lib/miniAaveABI";
import { usePublicClient, useChainId } from "wagmi";
import { formatUnits } from "viem";
import { sepolia } from "wagmi/chains";

// Địa chỉ contract miniAave
const MINI_AAVE_ADDRESS = "0x02a8D0EC070bf11E929D36184d6F6a8C3b77111c";

type ReserveRow = {
  token: `0x${string}`;
  decimals: number;
  ltvBps: bigint;
  liqThresholdBps: bigint;
  liqBonusBps: bigint;
  priceE8?: bigint;
};

export default function MarketsPage() {
  const chainId = useChainId();
  const publicClient = usePublicClient({ chainId: sepolia.id });
  const [reserves, setReserves] = useState<ReserveRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reserveListedEvent = useMemo(() => {
    return MINI_AAVE_ABI.find((x) => x.type === "event" && x.name === "ReserveListed") as any;
  }, []);

  const fetchReserves = async () => {
    try {
      setLoading(true);
      setError(null);
      if (!publicClient) throw new Error("No public client");
      if (chainId !== sepolia.id) throw new Error("Sai mạng, hãy chuyển sang Sepolia");
      
      // Lấy block hiện tại và xác định phạm vi quét hiệu quả
      const latest = await publicClient.getBlockNumber();
      const deployBlockEnv = process.env.NEXT_PUBLIC_MINIAAVE_DEPLOY_BLOCK;
      const backRangeEnv = process.env.NEXT_PUBLIC_BACKRANGE_BLOCKS; // ví dụ 400000
      const maxBack = backRangeEnv ? BigInt(backRangeEnv) : BigInt(400000);
      const start = deployBlockEnv ? BigInt(deployBlockEnv) : (latest > maxBack ? latest - maxBack : BigInt(0));
      const chunkSize = BigInt(45000); // tránh vượt giới hạn 50000 block

      const allLogs: any[] = [];
      for (let from = start; from <= latest; from += chunkSize) {
        let to = from + chunkSize - BigInt(1);
        if (to > latest) to = latest;
        try {
          const logs = await publicClient.getLogs({
            address: MINI_AAVE_ADDRESS as `0x${string}`,
            event: reserveListedEvent,
            fromBlock: from,
            toBlock: to,
          });
          allLogs.push(...logs);
        } catch (chunkErr: any) {
          console.warn("getLogs chunk error", { from: from.toString(), to: to.toString() }, chunkErr?.message || chunkErr);
        }
      }

      const uniqueTokens = Array.from(
        new Set(allLogs.map((l: any) => (l.args?.token as `0x${string}`) || (l.topics?.[1] as `0x${string}`)))
      );

      const rows: ReserveRow[] = [];
      for (const token of uniqueTokens) {
        try {
          // Đọc chi tiết reserve
          const [listed, decimals, ltvBps, liqThresholdBps, liqBonusBps] = await publicClient.readContract({
            abi: MINI_AAVE_ABI,
            address: MINI_AAVE_ADDRESS as `0x${string}`,
            functionName: "reserves",
            args: [token],
          }) as [boolean, number, bigint, bigint, bigint];
          if (!listed) continue;

          // Đọc giá từ oracle (pricesE8)
          const priceE8 = await publicClient.readContract({
            abi: MINI_AAVE_ABI,
            address: MINI_AAVE_ADDRESS as `0x${string}`,
            functionName: "pricesE8",
            args: [token],
          }) as bigint;

          rows.push({ token, decimals, ltvBps, liqThresholdBps, liqBonusBps, priceE8 });
          // cập nhật dần để UI không bị "loading mãi"
          setReserves([...rows]);
        } catch (e) {
          console.warn("Skip token due to read error:", token, e);
        }
      }

      setReserves(rows);
    } catch (e: any) {
      console.error("Fetch reserves error:", e);
      setError(e?.message || "Fetch reserves error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReserves();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [publicClient, chainId]);

  const fmtPct = (bps?: bigint) => (bps !== undefined ? `${(Number(bps) / 100).toFixed(2)}%` : "-");
  const fmtPrice = (p?: bigint) => (p !== undefined ? `$${formatUnits(p, 8)}` : "-");
  const short = (addr: string) => `${addr.slice(0, 6)}...${addr.slice(-4)}`;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Markets</h1>
      <Card>
        <div className="flex items-center justify-between px-3 py-2">
          <div className="text-sm text-gray-400">Nguồn dữ liệu: MiniAavePool trên Sepolia</div>
          <button
            onClick={fetchReserves}
            className="rounded-lg bg-white text-black px-3 py-1.5 text-xs hover:bg-gray-200"
          >
            {loading ? "Loading..." : "Refresh"}
          </button>
        </div>
        {error && <div className="px-3 py-2 text-xs text-red-500">{error}</div>}
        <div className="grid grid-cols-12 gap-3 px-3 py-2 text-xs text-gray-400">
          <div className="col-span-3">Asset</div>
          <div className="col-span-2">Decimals</div>
          <div className="col-span-2">LTV</div>
          <div className="col-span-2">Liq Threshold</div>
          <div className="col-span-1">Liq Bonus</div>
          <div className="col-span-2 text-right">Price (USD)</div>
        </div>
        <div className="divide-y divide-white/10">
          {reserves.length === 0 && !loading ? (
            <div className="px-3 py-3 text-xs text-gray-500">Không có token nào được list hoặc cần cập nhật giá.</div>
          ) : (
            reserves.map((r) => (
              <div key={r.token} className="grid grid-cols-12 gap-3 items-center px-3 py-3">
                <div className="col-span-3 font-medium">{short(r.token)}</div>
                <div className="col-span-2">{r.decimals}</div>
                <div className="col-span-2">{fmtPct(r.ltvBps)}</div>
                <div className="col-span-2">{fmtPct(r.liqThresholdBps)}</div>
                <div className="col-span-1">{fmtPct(r.liqBonusBps)}</div>
                <div className="col-span-2 text-right">{fmtPrice(r.priceE8)}</div>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}
