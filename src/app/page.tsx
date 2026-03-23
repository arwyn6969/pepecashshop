"use client";

import { useWallet } from "@/context/WalletContext";
import GatePage from "@/components/GatePage";
import Storefront from "@/components/Storefront";

export default function Home() {
  const { isConnected } = useWallet();

  if (!isConnected) {
    return <GatePage />;
  }

  return <Storefront />;
}
