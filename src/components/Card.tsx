export default function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-[#1b2330] bg-[#111925] text-white p-4 shadow-[0_8px_30px_rgba(0,0,0,0.45)] ${className ?? ""}`}>
      {children}
    </div>
  );
}
