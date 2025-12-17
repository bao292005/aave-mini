import "./globals.css";
import Navbar from "@/components/Navbar";
import Providers from "@/app/providers";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-[#0f141b] text-white">
        <Providers>
          <Navbar />
          <main className="mx-auto max-w-7xl p-6">{children}</main>
        </Providers>
      </body>
    </html>
  );
}
