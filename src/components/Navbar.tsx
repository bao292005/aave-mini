"use client";
import Link from "next/link";
import { useAppStore } from "@/lib/store";
import { ConnectButton } from "@rainbow-me/rainbowkit";

export default function Navbar() {
  const { user, connect, disconnect } = useAppStore();
  const connected = user.connected;

  return (
    <header className="sticky top-0 z-40 border-b border-white/15 bg-[#0f141b]/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-screen-2xl items-center justify-between px-4">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2 text-sm font-semibold text-white">
            <span className="inline-block h-5 w-5 rounded-full bg-white" />
            <span>aave-mini</span>
          </Link>
          <nav className="hidden md:flex items-center gap-4 text-sm text-white">
            <Link href="/dashboard" className="hover:text-white">Dashboard</Link>
            <Link href="/markets" className="hover:text-white">Markets</Link>
            <Link href="/savings" className="hover:text-white">Savings</Link>
          </nav>
        </div>
        <div className="flex items-center gap-3">
          <button
            className="rounded-xl border border-white/25 px-3 py-1.5 text-sm hover:bg-white/10 text-white"
            onClick={() => alert("Bridge GHO (demo)")}
          >
            Bridge GHO
          </button>
          <ConnectButton showBalance={true} />
        </div>
      </div>
    </header>
  );
}
