export default function Progress({ value }: { value: number }) {
  const clamped = Math.max(0, Math.min(1, value));
  const color = clamped < 0.9 ? "bg-green-500" : clamped < 1.2 ? "bg-yellow-500" : "bg-red-500";
  return (
    <div className="h-3 w-full rounded-full bg-white/10">
      <div
        className={`h-3 rounded-full ${color}`}
        style={{ width: `${clamped * 100}%` }}
      />
    </div>
  );
}
