"use client";

import { useEffect, useState } from "react";

/**
 * Récupère le nom de la vendeuse depuis sessionStorage.
 * Mis à jour au changement de sélection.
 */
export function useSeller() {
  const [sellerName, setSellerName] = useState<string | null>(null);

  useEffect(() => {
    setSellerName(sessionStorage.getItem("seller_name"));
  }, []);

  return sellerName;
}
