"use client";

import "@rainbow-me/rainbowkit/styles.css";
import {
  RainbowKitProvider,
  getDefaultConfig,
  darkTheme,
} from "@rainbow-me/rainbowkit";
import {
  WagmiProvider,
} from "wagmi";
import { sepolia, polygonAmoy, baseSepolia } from "wagmi/chains";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { http } from "viem";

// Tránh khởi tạo nhiều lần (HMR/StrictMode) gây cảnh báo WalletConnect
declare global {
  // eslint-disable-next-line no-var
  var __WAGMI_CONFIG__: any | undefined;
  // eslint-disable-next-line no-var
  var __QUERY_CLIENT__: import("@tanstack/react-query").QueryClient | undefined;
}

const config = globalThis.__WAGMI_CONFIG__ ?? (globalThis.__WAGMI_CONFIG__ = getDefaultConfig({
  appName: 'SimpleSaving DApp',
  // Lấy ở https://cloud.walletconnect.com/ (free)
  projectId: process.env.NEXT_PUBLIC_WC_PROJECT_ID!, 
  chains: [sepolia, baseSepolia],
  transports: {
    [sepolia.id]: http('https://ethereum-sepolia-rpc.publicnode.com'),
    [baseSepolia.id]: http('https://rpc.ankr.com/base_sepolia')
  },
  ssr: true,
}));
export { config }
const queryClient = globalThis.__QUERY_CLIENT__ ?? (globalThis.__QUERY_CLIENT__ = new QueryClient());

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider theme={darkTheme()}>
          {children}
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
