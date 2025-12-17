"use client";
import { useEffect, useState } from "react";
import Card from "@/components/Card";
import Hero from "@/components/Hero";
import { MINI_AAVE_ABI } from "@/lib/miniAaveABI";
import { ERC20_ABI } from "@/lib/IERC20ABI";

import { useWriteContract, useReadContract, useAccount, useChainId, useSwitchChain, usePublicClient, useWalletClient } from "wagmi";
import { parseUnits } from "viem";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { sepolia } from "wagmi/chains";

// Địa chỉ contract miniAave (đã triển khai của bạn)
const MINI_AAVE_ADDRESS = "0x14b93aA65938aeeEAB7A78876DaFf50e2b866Ab0";
// Giả sử dùng USDC trên Sepolia cho ví dụ (6 decimals)
const USDC_SEPOLIA = "0x779877A7B0D9E8603169DdbD7836e478b4624789";
const DEMO = "0x1D409Db1066b2F405Ea3CEcF23F972354a221fbC";
const decimals = 6;


export default function DashboardPage() {
  const { address, isConnected } = useAccount();
  const chainId = useChainId();
  const { switchChain } = useSwitchChain();
  const { writeContract } = useWriteContract();
  const publicClient = usePublicClient({ chainId: sepolia.id });
  const { data: walletClient } = useWalletClient();

  const [supplyAmount, setSupplyAmount] = useState("1000");
  const [borrowAmount, setBorrowAmount] = useState("100");
  const [isSupplying, setIsSupplying] = useState(false);
  const [repayAmount, setRepayAmount] = useState("0");
  const [isRepaying, setIsRepaying] = useState(false);

  const [tokenAddress, setTokenAddress] = useState<`0x${string}` | null>(null);
  const [tokenDecimals, setTokenDecimals] = useState<number>(6);
  const [tokenSymbol, setTokenSymbol] = useState<string>("USDC");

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

  const handleSupply = async () => {
    try {
      setIsSupplying(true);
      if (!isConnected || !address) {
        alert("Vui lòng kết nối ví trước");
        return;
      }
      if (!supplyAmount || Number(supplyAmount) <= 0) {
        alert("Nhập số lượng hợp lệ (> 0)");
        return;
      }
      await ensureSepolia();
      if (!publicClient || !walletClient) {
        throw new Error("Client chưa sẵn sàng (publicClient/walletClient)");
      }

      // Lấy token của pool và thông tin ERC20
      const asset = await publicClient.readContract({
        abi: MINI_AAVE_ABI,
        address: MINI_AAVE_ADDRESS as `0x${string}`,
        functionName: "token",
      }) as `0x${string}`;
      const dec = await publicClient.readContract({
        abi: ERC20_ABI,
        address: asset,
        functionName: "decimals",
      }) as number;
      const amountUnits = parseUnits(supplyAmount, dec);

      // Kiểm tra số dư
      const balance = await publicClient.readContract({
        abi: ERC20_ABI,
        address: asset,
        functionName: "balanceOf",
        args: [address as `0x${string}`],
      }) as bigint;
      if (amountUnits > balance) {
        const maxTokens = Number(balance) / Number(parseUnits("1", dec));
        alert(`Không đủ số dư. Tối đa có thể supply ~ ${maxTokens.toFixed(6)} token`);
        return;
      }

      // Kiểm tra allowance; nếu thiếu thì approve cho pool
      const allowance = await publicClient.readContract({
        abi: ERC20_ABI,
        address: asset,
        functionName: "allowance",
        args: [address as `0x${string}`, MINI_AAVE_ADDRESS as `0x${string}`],
      }) as bigint;
      if (allowance < amountUnits) {
        const approveSim = await publicClient.simulateContract({
          abi: ERC20_ABI,
          address: asset,
          functionName: "approve",
          args: [MINI_AAVE_ADDRESS as `0x${string}`, amountUnits],
          account: address as `0x${string}`,
          chain: sepolia,
        });
        const approveHash = await walletClient.writeContract(approveSim.request);
        console.log("✅ Approve hash:", approveHash);
        await publicClient.waitForTransactionReceipt({ hash: approveHash });
      }

      // Supply
      const supplySim = await publicClient.simulateContract({
        abi: MINI_AAVE_ABI,
        address: MINI_AAVE_ADDRESS as `0x${string}`,
        functionName: "supply",
        args: [amountUnits],
        account: address as `0x${string}`,
        chain: sepolia,
      });
      const supplyHash = await walletClient.writeContract(supplySim.request);
      console.log("✅ Supply hash:", supplyHash);
      await publicClient.waitForTransactionReceipt({ hash: supplyHash });
      setTimeout(() => {
        try {
          refetchAccountData();
        } catch {}
      }, 3000);
    } catch (err) {
      console.error("❌ Supply error:", err);
      alert("Supply lỗi. Kiểm tra mạng, số dư token và allowance.");
    } finally {
      setIsSupplying(false);
    }
  };

  // Vay tài sản
  const handleBorrow = async () => {
    try {
      if (!isConnected || !address) {
        alert("Vui lòng kết nối ví trước");
        return;
      }
      if (!borrowAmount || Number(borrowAmount) <= 0) {
        alert("Nhập số lượng hợp lệ (> 0)");
        return;
      }
      await ensureSepolia();
      if (!publicClient || !walletClient) {
        throw new Error("Client chưa sẵn sàng (publicClient/walletClient)");
      }
      // --- ABI mới: single-asset pool ---
      const asset = await publicClient.readContract({
        abi: MINI_AAVE_ABI,
        address: MINI_AAVE_ADDRESS as `0x${string}`,
        functionName: "token",
      }) as `0x${string}`;
      const decimals = await publicClient.readContract({
        abi: ERC20_ABI,
        address: asset,
        functionName: "decimals",
      }) as number;
      // Pre-check hạn mức vay để tránh revert
      const userData = await publicClient.readContract({
        abi: MINI_AAVE_ABI,
        address: MINI_AAVE_ADDRESS as `0x${string}`,
        functionName: "getUserAccountData",
        args: [address as `0x${string}`],
      }) as [bigint, bigint, bigint, bigint];
      const availableBorrows: bigint = userData?.[2] ?? BigInt(0);
      const requestedUnits = parseUnits(borrowAmount, decimals);
      if (requestedUnits > availableBorrows) {
        const maxTokens = Number(availableBorrows) / Number(parseUnits("1", decimals));
        alert(`Vượt hạn mức LTV. Tối đa có thể vay ~ ${maxTokens.toFixed(6)} token`);
        return;
      }
      const borrowSim = await publicClient.simulateContract({
        abi: MINI_AAVE_ABI,
        address: MINI_AAVE_ADDRESS as `0x${string}`,
        functionName: "borrow",
        args: [requestedUnits],
        account: address as `0x${string}`,
        chain: sepolia,
      });
      const borrowHash = await walletClient.writeContract(borrowSim.request);
      console.log("✅ Borrow hash:", borrowHash);
      await publicClient.waitForTransactionReceipt({ hash: borrowHash });
      setTimeout(() => {
        try {
          refetchAccountData();
        } catch {}
      }, 3000);
    } catch (err) {
      console.error("❌ Borrow error:", err);
      alert("Borrow lỗi. Kiểm tra mạng Sepolia và ABI đúng.");
    }
  };

  // Lấy token info khi đã kết nối và ở đúng mạng
  useEffect(() => {
    const run = async () => {
      try {
        if (!publicClient || !address || chainId !== sepolia.id) return;
        const asset = await publicClient.readContract({
          abi: MINI_AAVE_ABI,
          address: MINI_AAVE_ADDRESS as `0x${string}`,
          functionName: "token",
        }) as `0x${string}`;
        const [dec, sym] = await Promise.all([
          publicClient.readContract({ abi: ERC20_ABI, address: asset, functionName: "decimals" }) as Promise<number>,
          publicClient.readContract({ abi: ERC20_ABI, address: asset, functionName: "symbol" }) as Promise<string>,
        ]);
        setTokenAddress(asset);
        setTokenDecimals(dec);
        setTokenSymbol(sym);
      } catch {}
    };
    run();
  }, [publicClient, address, chainId]);

  // Đọc dữ liệu tài khoản on-chain (nếu ABI/contract hỗ trợ)
  const { data: accountData, refetch: refetchAccountData } = useReadContract({
    abi: MINI_AAVE_ABI,
    address: MINI_AAVE_ADDRESS,
    functionName: "getUserAccountData",
    args: [address ?? "0x0000000000000000000000000000000000000000"],
    chainId: sepolia.id,
    query: {
      enabled: !!address && chainId === sepolia.id,
      refetchOnWindowFocus: false,
      staleTime: 10_000,
    },
  });

  // Tuple view of accountData to satisfy TypeScript when indexing
  const acct: [bigint, bigint, bigint, bigint] | undefined =
    Array.isArray(accountData)
      ? (accountData as unknown as [bigint, bigint, bigint, bigint])
      : undefined;

  // Safely stringify accountData containing BigInt values
  const stringifySafe = (obj: unknown) => {
    try {
      return JSON.stringify(obj, (_key, value) =>
        typeof value === "bigint" ? value.toString() : value
      );
    } catch {
      return "[unserializable]";
    }
  };

  // Trả nợ
  const handleRepay = async () => {
    try {
      setIsRepaying(true);
      if (!isConnected || !address) {
        alert("Vui lòng kết nối ví trước");
        return;
      }
      if (!repayAmount || Number(repayAmount) <= 0) {
        alert("Nhập số lượng hợp lệ (> 0)");
        return;
      }
      await ensureSepolia();
      if (!publicClient || !walletClient) {
        throw new Error("Client chưa sẵn sàng (publicClient/walletClient)");
      }
      const asset = await publicClient.readContract({
        abi: MINI_AAVE_ABI,
        address: MINI_AAVE_ADDRESS as `0x${string}`,
        functionName: "token",
      }) as `0x${string}`;
      const dec = await publicClient.readContract({
        abi: ERC20_ABI,
        address: asset,
        functionName: "decimals",
      }) as number;
      const amountUnits = parseUnits(repayAmount, dec);

      // Clamp to totalDebt
      const userData = await publicClient.readContract({
        abi: MINI_AAVE_ABI,
        address: MINI_AAVE_ADDRESS as `0x${string}`,
        functionName: "getUserAccountData",
        args: [address as `0x${string}`],
      }) as [bigint, bigint, bigint, bigint];
      const totalDebt: bigint = userData?.[1] ?? BigInt(0);
      if (amountUnits > totalDebt) {
        const maxTokens = Number(totalDebt) / Number(parseUnits("1", dec));
        alert(`Số tiền trả vượt tổng nợ. Tối đa có thể trả ~ ${maxTokens.toFixed(6)} ${tokenSymbol}`);
        return;
      }

      // Balance & allowance
      const balance = await publicClient.readContract({
        abi: ERC20_ABI,
        address: asset,
        functionName: "balanceOf",
        args: [address as `0x${string}`],
      }) as bigint;
      if (amountUnits > balance) {
        const maxTokens = Number(balance) / Number(parseUnits("1", dec));
        alert(`Không đủ số dư để trả nợ. Tối đa ~ ${maxTokens.toFixed(6)} ${tokenSymbol}`);
        return;
      }
      const allowance = await publicClient.readContract({
        abi: ERC20_ABI,
        address: asset,
        functionName: "allowance",
        args: [address as `0x${string}`, MINI_AAVE_ADDRESS as `0x${string}`],
      }) as bigint;
      if (allowance < amountUnits) {
        const approveSim = await publicClient.simulateContract({
          abi: ERC20_ABI,
          address: asset,
          functionName: "approve",
          args: [MINI_AAVE_ADDRESS as `0x${string}`, amountUnits],
          account: address as `0x${string}`,
          chain: sepolia,
        });
        const approveHash = await walletClient.writeContract(approveSim.request);
        console.log("✅ Approve (repay) hash:", approveHash);
        await publicClient.waitForTransactionReceipt({ hash: approveHash });
      }

      const repaySim = await publicClient.simulateContract({
        abi: MINI_AAVE_ABI,
        address: MINI_AAVE_ADDRESS as `0x${string}`,
        functionName: "repay",
        args: [amountUnits, address as `0x${string}`],
        account: address as `0x${string}`,
        chain: sepolia,
      });
      const repayHash = await walletClient.writeContract(repaySim.request);
      console.log("✅ Repay hash:", repayHash);
      await publicClient.waitForTransactionReceipt({ hash: repayHash });
      setTimeout(() => {
        try { refetchAccountData(); } catch {}
      }, 3000);
    } catch (err) {
      console.error("❌ Repay error:", err);
      alert("Repay lỗi. Kiểm tra mạng, số dư và allowance.");
    } finally {
      setIsRepaying(false);
    }
  };

  return (
    <div className="space-y-6">
      <Hero />
      <h1 className="text-2xl font-semibold ">Dashboard</h1>

      {/* Kết nối ví và hành động nhanh như trang Home */}
      <Card className="bg-white border-gray-200 text-black">
        <div className="flex items-center justify-between mb-3">
          <ConnectButton />
          {isConnected && (
            <div className="text-sm text-gray-700">Wallet: <strong>{address}</strong></div>
          )}
        </div>
        {/* Thông tin token và tài khoản */}
        <div className="rounded-xl border border-gray-200 bg-white p-3 mb-3 grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <div className="text-sm text-gray-500">Token</div>
            <div className="text-lg font-medium">{tokenSymbol}</div>
            <div className="text-xs text-gray-500">{tokenAddress ?? "..."}</div>
          </div>
          <div>
            <div className="text-sm text-gray-500">Collateral</div>
            <div className="text-lg font-medium">
              {(() => {
                const unit = Number(parseUnits("1", tokenDecimals));
                const totalCollateral = acct ? Number(acct[0]) / unit : 0;
                return `${totalCollateral.toFixed(4)} ${tokenSymbol}`;
              })()}
            </div>
          </div>
          <div>
            <div className="text-sm text-gray-500">Debt / Available</div>
            <div className="text-lg font-medium">
              {(() => {
                const unit = Number(parseUnits("1", tokenDecimals));
                const totalDebt = acct ? Number(acct[1]) / unit : 0;
                const available = acct ? Number(acct[2]) / unit : 0;
                return `${totalDebt.toFixed(4)} / ${available.toFixed(4)} ${tokenSymbol}`;
              })()}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="rounded-xl border border-gray-200 bg-white p-3">
            <div className="mb-2 text-sm font-medium text-gray-900">Supply {tokenSymbol}</div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                className="border p-2 rounded w-32 text-center"
                value={supplyAmount}
                onChange={(e) => setSupplyAmount(e.target.value)}
              />
              <span className="text-sm text-gray-600">{tokenSymbol}</span>
              <button
                onClick={handleSupply}
                disabled={!isConnected || isSupplying}
                className="px-3 py-1.5 bg-green-600 text-white rounded disabled:opacity-60"
              >
                {isSupplying ? "Supplying..." : "Supply"}
              </button>
            </div>
          </div>
          <div className="rounded-xl border border-gray-200 bg-white p-3">
            <div className="mb-2 text-sm font-medium text-gray-900">Borrow {tokenSymbol}</div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                className="border p-2 rounded w-32 text-center"
                value={borrowAmount}
                onChange={(e) => setBorrowAmount(e.target.value)}
              />
              <span className="text-sm text-gray-600">{tokenSymbol}</span>
              <button
                onClick={handleBorrow}
                className="px-3 py-1.5 bg-indigo-600 text-white rounded"
              >
                Borrow
              </button>
            </div>
          </div>
          <div className="rounded-xl border border-gray-200 bg-white p-3 md:col-span-2">
            <div className="mb-2 text-sm font-medium text-gray-900">Repay {tokenSymbol}</div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                className="border p-2 rounded w-32 text-center"
                value={repayAmount}
                onChange={(e) => setRepayAmount(e.target.value)}
              />
              <span className="text-sm text-gray-600">{tokenSymbol}</span>
              <button
                onClick={handleRepay}
                disabled={!isConnected || isRepaying}
                className="px-3 py-1.5 bg-red-600 text-white rounded disabled:opacity-60"
              >
                {isRepaying ? "Repaying..." : "Repay"}
              </button>
              <div className="text-xs text-gray-500 ml-3">
                Nợ hiện tại: {(() => {
                  const unit = Number(parseUnits("1", tokenDecimals));
                  const totalDebt = acct ? Number(acct[1]) / unit : 0;
                  return `${totalDebt.toFixed(6)} ${tokenSymbol}`;
                })()}
              </div>
            </div>
          </div>
        </div>
        
      </Card>
      
    </div>
  );
}
