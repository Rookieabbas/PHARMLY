import { createContext, useContext } from "react";

export const PharmacyContext = createContext(null);

export function usePharmacy() {
  const ctx = useContext(PharmacyContext);
  if (!ctx) {
    throw new Error("usePharmacy must be used within a PharmacyProvider");
  }
  return ctx;
}
