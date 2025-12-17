export default function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-white/15 bg-white p-4 shadow-[0_8px_30px_rgba(0,0,0,0.45)] ${className ?? ""}`}>
      {children}
    </div>
  );
}
