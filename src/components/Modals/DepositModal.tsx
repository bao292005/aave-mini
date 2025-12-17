"use client";
import { useState } from "react";

export default function DepositModal({
  onConfirm, onClose,
}: { onConfirm: (amount: number) => void; onClose: () => void }) {
  const [amount, setAmount] = useState("");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
      <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#0f141b] p-5">
        <h3 className="text-lg font-semibold mb-3">Deposit to sGHO</h3>
        <input
          className="w-full rounded-xl bg-black/40 border border-white/10 px-3 py-2 outline-none"
          placeholder="Amount"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
        <div className="mt-4 flex justify-end gap-2">
          <button onClick={onClose} className="rounded-xl border border-white/20 px-3 py-1.5">Cancel</button>
          <button
            onClick={() => { const n = Number(amount)||0; if (n>0) onConfirm(n); }}
            className="rounded-xl bg-white text-black px-3 py-1.5 font-medium"
          >
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
}
