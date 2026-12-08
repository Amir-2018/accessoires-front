"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CartContext, ShopNav, useCartState, type ShopView } from "./shop-shell";

export function PromotionNav() {
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { value } = useCartState();

  function navigate(view: ShopView) {
    router.push(`/?view=${view}`);
  }

  return (
    <CartContext.Provider value={value}>
      <ShopNav
        view="catalogue"
        onNavigate={navigate}
        onReturnHome={() => router.push("/")}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((open) => !open)}
        headerClassName="promo-detail-nav"
      />
    </CartContext.Provider>
  );
}
