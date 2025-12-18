"use client";
import Card from "@/components/Card";
import { useAppStore } from "@/lib/store";
import { pct } from "@/lib/format";
import { useState } from "react";
import { useAccount, useWriteContract, useReadContract, useChainId, useSwitchChain, usePublicClient } from "wagmi";
import { parseEther, formatEther } from "viem";
import { SIMPLE_SAVING_ABI } from "@/lib/savingABI";
import { sepolia } from "wagmi/chains";

const CONTRACT_ADDRESS = "0x3011dcB6eA6f1cEBde0EAd72a32831ECB481B14f"; // ⚠️ Địa chỉ SimpleSaving deployed

export default function SavingsPage() {
  const { savings } = useAppStore(); // dùng APY hiển thị
  const { address, isConnected } = useAccount();
  const chainId = useChainId();
  const { switchChain } = useSwitchChain();

  const [amount, setAmount] = useState("0.01");

  // Write
  const { writeContract: deposit, isPending: isDepositing } = useWriteContract();
  const { writeContract: withdraw, isPending: isWithdrawing } = useWriteContract();

  // Read balance from contract
  console.log("Address:", address);
  const { data: balance, error: balanceError, refetch } = useReadContract({
    abi: SIMPLE_SAVING_ABI,
    address: CONTRACT_ADDRESS,
    functionName: "getBalance",
    args: [address],
    chainId: sepolia.id,
    query: {
      enabled: !!address && chainId === sepolia.id,
      refetchOnWindowFocus: false,
      staleTime: 10_000,
    },

  });
  // Fallback: đọc trực tiếp mapping balances(address) nếu getBalance gặp sự cố
  const { data: balanceMap, error: balanceMapError } = useReadContract({
    abi: SIMPLE_SAVING_ABI,
    address: CONTRACT_ADDRESS,
    functionName: "balances",
    args: [address],
    chainId: sepolia.id,
    query: {
      enabled: !!address && chainId === sepolia.id && balance === undefined,
      refetchOnWindowFocus: false,
      staleTime: 10_000,
    },
  });

  // Fallback 2: đọc trực tiếp qua viem public client
  const [directBalance, setDirectBalance] = useState<bigint | undefined>(undefined);
  const publicClient = usePublicClient({ chainId: sepolia.id });
  const fetchBalanceDirect = async () => {
    try {
      if (!address) return;
      if (!publicClient) return;
      const res = await publicClient.readContract({
        abi: SIMPLE_SAVING_ABI,
        address: CONTRACT_ADDRESS as `0x${string}`,
        functionName: "getBalance",
        args: [address as `0x${string}`],
      });
      setDirectBalance(res as bigint);
      console.log("balance(direct viem):", res);
    } catch (e) {
      console.error("direct read error:", e);
    }
  };
  // Refetch khi address hoặc chain thay đổi để đảm bảo có dữ liệu
  // (tránh trường hợp data vẫn undefined sau khi kết nối ví)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  
  console.log('address:', address)
  console.log('chainId:', chainId)
  console.log('balance(getBalance):', balance, 'error:', balanceError)
  console.log('balance(balances):', balanceMap, 'error:', balanceMapError)
  // Chuẩn hóa giá trị balance để đảm bảo hiển thị đúng dạng thập phân
  const sourceBalance = balance ?? balanceMap ?? directBalance;
  const normalizedBalance = (() => {
    const v = sourceBalance as any;
    if (typeof v === "bigint") return v;
    if (Array.isArray(v) && typeof v[0] === "bigint") return v[0];
    if (v && typeof v === "object") {
      if (typeof v.result === "bigint") return v.result;
      if (typeof v._hex === "string") {
        try { return BigInt(v._hex); } catch { return undefined; }
      }
    }
    return undefined;
  })();
  const displayBalance = normalizedBalance !== undefined ? formatEther(normalizedBalance) : "...";

  const ensureSepolia = async () => {
    if (chainId !== sepolia.id) {
      try {
        await switchChain({ chainId: sepolia.id });
      } catch (e) {
        alert("Hãy chuyển ví sang mạng Sepolia rồi thử lại");
        throw e;
      }
    }
  };

  const handleDeposit = async () => {
    try {
      if (!amount || Number(amount) <= 0) {
        alert("Vui lòng nhập số lượng ETH > 0");
        return;
      }
      await ensureSepolia();
      const tx = await deposit({
        abi: SIMPLE_SAVING_ABI,
        address: CONTRACT_ADDRESS,
        functionName: "deposit",
        value: parseEther(amount),
      });
      console.log("✅ Deposit tx:", tx);
      setTimeout(() => {
        try { refetch(); } catch {}
      }, 3000);
    } catch (err) {
      console.error("❌ Deposit error:", err);
      alert("Deposit lỗi. Kiểm tra số dư ETH testnet và mạng Sepolia.");
    }
  };

  const handleWithdraw = async () => {
    try {
      if (!amount || Number(amount) <= 0) {
        alert("Vui lòng nhập số lượng ETH > 0");
        return;
      }
      await ensureSepolia();
      const tx = await withdraw({
        abi: SIMPLE_SAVING_ABI,
        address: CONTRACT_ADDRESS,
        functionName: "withdraw",
        args: [parseEther(amount)],
        chainId: sepolia.id,
      });
      console.log("✅ Withdraw tx:", tx);
      setTimeout(() => {
        try { refetch(); } catch {}
      }, 3000);
    } catch (err) {
      console.error("❌ Withdraw error:", err);
      alert("Withdraw lỗi. Kiểm tra số dư và mạng Sepolia.");
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-white">Savings (ETH)</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left: Deposit module wired to SimpleSaving */}
        <Card className="bg-[#111925] border-[#1b2330] text-white lg:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <div className="text-sm text-gray-300">Deposit ETH and earn {pct(savings.apy)} APY</div>
            <button
              className="rounded-lg bg-[#1b2330] text-gray-100 px-3 py-1.5 text-sm hover:bg-[#263244]"
              onClick={() => (window as any).toast?.("Get ETH (testnet faucet)")}
            >
              Get ETH
            </button>
          </div>

          <div className="rounded-xl border border-[#1b2330] bg-[#111925] p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="text-xs text-gray-400">Current APY</div>
              <div className="flex items-center gap-1 text-sm font-medium text-gray-100">
                {pct(savings.apy)}
                <span className="text-gray-400" aria-hidden>ⓘ</span>
              </div>
            </div>

            <div className="rounded-xl border border-[#1b2330] bg-[#0b0f14] p-6">
              <div className="text-xs text-gray-500">Your savings (ETH)</div>
              <div className="mt-2 flex items-end gap-3">
                <div className="text-2xl md:text-3xl font-semibold text-white">{displayBalance}</div>
                <div className="text-sm text-gray-400">ETH</div>
              </div>

              <div className="mt-4 flex items-center gap-2">
                <input
                  type="text"
                  className="bg-[#0b0f14] border border-[#1b2330] text-white p-2 rounded w-32 text-center"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
                <span className="text-sm text-gray-400">ETH</span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2">
                <button
                  onClick={handleDeposit}
                  disabled={!isConnected || isDepositing}
                  className="w-full rounded-xl bg-green-600 text-white px-4 py-2 font-medium disabled:opacity-60"
                >
                  {isDepositing ? "Depositing..." : "Deposit"}
                </button>
                <button
                  onClick={handleWithdraw}
                  disabled={!isConnected || isWithdrawing}
                  className="w-full rounded-xl bg-red-600 text-white px-4 py-2 font-medium disabled:opacity-60"
                >
                  {isWithdrawing ? "Withdrawing..." : "Withdraw"}
                </button>
              </div>
              <button
                onClick={async () => { try { await refetch(); } catch {} await fetchBalanceDirect(); }}
                className="mt-3 rounded-xl bg-[#1b2330] hover:bg-[#263244] text-gray-100 px-3 py-1.5 text-sm"
              >
                Refresh
              </button>
            </div>
          </div>
        </Card>

        {/* Right: Your Info */}
        <Card className="bg-[#111925] border-[#1b2330] text-white">
          <h3 className="text-base font-semibold text-white mb-3">Your Info</h3>
          <div className="rounded-xl border border-[#1b2330] bg-[#0b0f14] p-4">
            <div className="text-sm text-gray-400">Connected wallet</div>
            <div className="mt-1 text-gray-100 font-medium break-all md:truncate">{isConnected ? address : "Not connected"}</div>
          </div>
        </Card>
      </div>
    </div>
  );
}
