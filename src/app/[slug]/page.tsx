"use client";
import { useEffect, useState, use } from "react";
import Card from "@/components/Card";
import Hero from "@/components/Hero";
import { MINI_AAVE_ABI } from "@/lib/miniAaveABI";
import { ERC20_ABI } from "@/lib/IERC20ABI";

import { useWriteContract, useReadContract, useAccount, useChainId, useSwitchChain, usePublicClient, useWalletClient } from "wagmi";
import { parseUnits } from "viem";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { sepolia } from "wagmi/chains";

// Địa chỉ contract mặc định nếu slug không hợp lệ
const DEFAULT_POOL_ADDRESS = "0x14b93aA65938aeeEAB7A78876DaFf50e2b866Ab0" as `0x${string}`;
// Giả sử dùng USDC trên Sepolia cho ví dụ (6 decimals)
const USDC_SEPOLIA = "0x779877A7B0D9E8603169DdbD7836e478b4624789";
const DEMO = "0x1D409Db1066b2F405Ea3CEcF23F972354a221fbC";
const decimals = 6;


export default function SlugDashboardPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  // Resolve pool address from slug: supports 0x-address or aliases like 'demo', 'usdc'
  const resolvePoolAddress = (s: string): `0x${string}` => {
    const lower = s?.toLowerCase?.() ?? "";
    if (/^0x[0-9a-fA-F]{40}$/.test(s)) return s as `0x${string}`;
    const aliasMap: Record<string, `0x${string}`> = {
      demo: DEFAULT_POOL_ADDRESS, // alias to default pool unless you want DEMO token pool
      usdc: DEFAULT_POOL_ADDRESS,
    };
    return aliasMap[lower] ?? DEFAULT_POOL_ADDRESS;
  };
  const poolAddress = resolvePoolAddress(slug);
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
  const [tokenBalance, setTokenBalance] = useState<bigint>(BigInt(0));
  const [tokenAllowance, setTokenAllowance] = useState<bigint>(BigInt(0));
  const [activeTab, setActiveTab] = useState<'supply' | 'borrow' | 'repay'>('supply');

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
        address: poolAddress as `0x${string}`,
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
        args: [address as `0x${string}`, poolAddress as `0x${string}`],
      }) as bigint;
      if (allowance < amountUnits) {
        const approveSim = await publicClient.simulateContract({
          abi: ERC20_ABI,
          address: asset,
          functionName: "approve",
          args: [poolAddress as `0x${string}`, amountUnits],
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
        address: poolAddress as `0x${string}`,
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
        address: poolAddress as `0x${string}`,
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
        address: poolAddress as `0x${string}`,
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
        address: poolAddress as `0x${string}`,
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
          address: poolAddress as `0x${string}`,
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
  }, [publicClient, address, chainId, poolAddress]);

  // Fetch balance & allowance when token or address changes
  useEffect(() => {
    const run = async () => {
      try {
        if (!publicClient || !address || !tokenAddress || chainId !== sepolia.id) return;
        const [bal, allow] = await Promise.all([
          publicClient.readContract({ abi: ERC20_ABI, address: tokenAddress, functionName: 'balanceOf', args: [address as `0x${string}`] }) as Promise<bigint>,
          publicClient.readContract({ abi: ERC20_ABI, address: tokenAddress, functionName: 'allowance', args: [address as `0x${string}`, poolAddress as `0x${string}`] }) as Promise<bigint>,
        ]);
        setTokenBalance(bal);
        setTokenAllowance(allow);
      } catch {}
    };
    run();
  }, [publicClient, address, tokenAddress, chainId, poolAddress]);

  // Đọc dữ liệu tài khoản on-chain (nếu ABI/contract hỗ trợ)
  const { data: accountData, refetch: refetchAccountData } = useReadContract({
    abi: MINI_AAVE_ABI,
    address: poolAddress,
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
        address: poolAddress as `0x${string}`,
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
        address: poolAddress as `0x${string}`,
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
        args: [address as `0x${string}`, poolAddress as `0x${string}`],
      }) as bigint;
      if (allowance < amountUnits) {
        const approveSim = await publicClient.simulateContract({
          abi: ERC20_ABI,
          address: asset,
          functionName: "approve",
          args: [poolAddress as `0x${string}`, amountUnits],
          account: address as `0x${string}`,
          chain: sepolia,
        });
        const approveHash = await walletClient.writeContract(approveSim.request);
        console.log("✅ Approve (repay) hash:", approveHash);
        await publicClient.waitForTransactionReceipt({ hash: approveHash });
      }

      const repaySim = await publicClient.simulateContract({
        abi: MINI_AAVE_ABI,
        address: poolAddress as `0x${string}`,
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

  // Helpers
  const unit = Number(parseUnits("1", tokenDecimals));
  const collateralTok = acct ? Number(acct[0]) / unit : 0;
  const debtTok = acct ? Number(acct[1]) / unit : 0;
  const availableTok = acct ? Number(acct[2]) / unit : 0;
  const healthFactor = acct ? Number(acct[3]) / 1e18 : 0;
  const balanceTok = Number(tokenBalance) / unit;
  const allowanceTok = Number(tokenAllowance) / unit;

  const hfColor = healthFactor >= 1.2 ? 'bg-green-500' : healthFactor >= 1.05 ? 'bg-yellow-500' : 'bg-red-500';
  const hfPct = Math.min(100, Math.max(0, (healthFactor / 2) * 100));

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-[#0b0f14] text-white p-4 shadow-xl border border-[#1b2330]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="text-sm text-gray-300">Network:</div>
            <div className="px-2 py-1 rounded bg-[#12202f] text-gray-100">Sepolia</div>
            <div className="px-2 py-1 rounded bg-[#12202f] text-gray-100">{tokenSymbol}</div>
          </div>
          {/* <div className="flex items-center gap-3">
            <ConnectButton />
          </div> */}
        </div>

        <div className="mt-4">
          <div className="text-lg font-semibold">MY POSITION</div>
          <div className="mt-3 flex items-center gap-4">
            <div className="flex-1">
              <div className="text-sm text-gray-400">Health Factor: {healthFactor.toFixed(2)}</div>
              <div className="h-2 w-full bg-[#10161f] rounded">
                <div className={`h-2 ${hfColor} rounded`} style={{ width: `${hfPct}%` }} />
              </div>
            </div>
            <div className="text-xs text-gray-500">Borrow Cap</div>
          </div>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl bg-[#111925] p-4 border border-[#1b2330]">
              <div className="text-sm text-gray-400">Collateral</div>
              <div className="text-xl font-medium">{collateralTok.toFixed(1)} {tokenSymbol}</div>
            </div>
            <div className="rounded-xl bg-[#111925] p-4 border border-[#1b2330]">
              <div className="text-sm text-gray-400">Total Debt</div>
              <div className="text-xl font-medium">{debtTok.toFixed(1)} {tokenSymbol}</div>
            </div>
          </div>

          {/* Tabs */}
          <div className="mt-4 flex gap-2">
            {(['supply','borrow','repay'] as const).map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 rounded ${activeTab===tab ? 'bg-green-700 text-white' : 'bg-[#111925] text-gray-300'} border border-[#1b2330]`}
              >
                {tab === 'supply' ? 'Supply' : tab === 'borrow' ? 'Borrow' : 'Repay'}
              </button>
            ))}
          </div>

          {/* Panel */}
          <div className="mt-4 rounded-2xl bg-[#111925] p-5 border border-[#1b2330]">
            {activeTab === 'supply' && (
              <div>
                <div className="flex items-center justify-between text-sm text-gray-400">
                  <div>Amount to Supply</div>
                  <div>Balance: {balanceTok.toFixed(4)} {tokenSymbol}</div>
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <input
                    type="text"
                    className="bg-[#0b0f14] border border-[#1b2330] rounded px-3 py-2 w-48 text-center text-white"
                    value={supplyAmount}
                    onChange={(e) => setSupplyAmount(e.target.value)}
                  />
                  <button
                    onClick={() => setSupplyAmount(Math.floor(balanceTok).toString())}
                    className="px-2 py-1 text-xs rounded bg-[#1b2330] text-gray-300"
                  >MAX</button>
                </div>
                <div className="mt-3 text-sm text-gray-400">Wallet Allowance: {allowanceTok.toFixed(4)} {tokenSymbol}</div>
                <div className="mt-4">
                  <button
                    onClick={handleSupply}
                    disabled={!isConnected || isSupplying}
                    className="w-full py-3 rounded bg-green-600 hover:bg-green-500 text-white disabled:opacity-60"
                  >SUPPLY TOKEN</button>
                </div>
              </div>
            )}

            {activeTab === 'borrow' && (
              <div>
                <div className="flex items-center justify-between text-sm text-gray-400">
                  <div>Amount to Borrow</div>
                  <div>Available: {availableTok.toFixed(4)} {tokenSymbol}</div>
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <input
                    type="text"
                    className="bg-[#0b0f14] border border-[#1b2330] rounded px-3 py-2 w-48 text-center text-white"
                    value={borrowAmount}
                    onChange={(e) => setBorrowAmount(e.target.value)}
                  />
                  <button
                    onClick={() => setBorrowAmount(Math.floor(availableTok).toString())}
                    className="px-2 py-1 text-xs rounded bg-[#1b2330] text-gray-300"
                  >MAX</button>
                </div>
                <div className="mt-4">
                  <button
                    onClick={handleBorrow}
                    className="w-full py-3 rounded bg-indigo-600 hover:bg-indigo-500 text-white"
                  >BORROW</button>
                </div>
              </div>
            )}

            {activeTab === 'repay' && (
              <div>
                <div className="flex items-center justify-between text-sm text-gray-400">
                  <div>Amount to Repay</div>
                  <div>Debt: {debtTok.toFixed(4)} {tokenSymbol}</div>
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <input
                    type="text"
                    className="bg-[#0b0f14] border border-[#1b2330] rounded px-3 py-2 w-48 text-center text-white"
                    value={repayAmount}
                    onChange={(e) => setRepayAmount(e.target.value)}
                  />
                  <button
                    onClick={() => setRepayAmount(Math.floor(debtTok).toString())}
                    className="px-2 py-1 text-xs rounded bg-[#1b2330] text-gray-300"
                  >MAX</button>
                </div>
                <div className="mt-3 text-sm text-gray-400">Balance: {balanceTok.toFixed(4)} {tokenSymbol}</div>
                <div className="mt-4">
                  <button
                    onClick={handleRepay}
                    disabled={!isConnected || isRepaying}
                    className="w-full py-3 rounded bg-red-600 hover:bg-red-500 text-white disabled:opacity-60"
                  >REPAY</button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
