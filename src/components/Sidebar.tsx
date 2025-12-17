"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/markets", label: "Markets" },
  { href: "/savings", label: "Savings (sGHO)" },
];

export default function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="w-60 bg-black/40 backdrop-blur border-r border-white/10 min-h-screen p-4">
      <div className="text-xl font-semibold mb-6">Aave Mini</div>
      <nav className="space-y-2">
        {links.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={`block rounded-xl px-4 py-2 hover:bg-white/5 ${
              pathname === l.href ? "bg-white/10" : ""
            }`}
          >
            {l.label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}

