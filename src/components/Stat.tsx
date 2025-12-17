export default function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/15 bg-[#111827] p-4">
        <div className="text-xs uppercase tracking-wider text-white">{label}</div>
        <div className="mt-1 text-2xl font-semibold text-white">{value}</div>
    </div>
  );
}
