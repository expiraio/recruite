"use client";

import { createContext, useContext, useState, useCallback, type ReactNode } from "react";

type DashboardScrollContextValue = {
  scrollY: number;
  setScrollY: (y: number) => void;
};

const DashboardScrollContext = createContext<DashboardScrollContextValue | null>(null);

export function DashboardScrollProvider({ children }: { children: ReactNode }) {
  const [scrollY, setScrollYState] = useState(0);
  const setScrollY = useCallback((y: number) => setScrollYState(y), []);

  return (
    <DashboardScrollContext.Provider value={{ scrollY, setScrollY }}>
      {children}
    </DashboardScrollContext.Provider>
  );
}

export function useDashboardScroll() {
  return useContext(DashboardScrollContext);
}
