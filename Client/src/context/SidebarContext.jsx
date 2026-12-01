import React, { createContext, useContext, useState, useEffect } from "react";

const SidebarContext = createContext();

export function SidebarProvider({ children }) {
  const [rawCollapsed, setRawCollapsed] = useState(() => {
    try {
      const saved = localStorage.getItem("sidebar_collapsed");
      return saved !== null ? JSON.parse(saved) : false;
    } catch {
      return false;
    }
  });

  const [isMobile, setIsMobile] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.innerWidth <= 768;
  });

  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem("sidebar_collapsed", JSON.stringify(rawCollapsed));
  }, [rawCollapsed]);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const mq = window.matchMedia("(max-width: 768px)");
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // Keyboard shortcut Ctrl+B or Cmd+B to toggle sidebar (desktop only)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (isMobile) return;
      if ((e.ctrlKey || e.metaKey) && (e.key === "b" || e.key === "B")) {
        e.preventDefault();
        setRawCollapsed((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMobile]);

  const toggleSidebarCollapse = () => {
    if (!isMobile) setRawCollapsed((prev) => !prev);
  };
  const toggleMobileOpen = () => setMobileOpen((prev) => !prev);
  const collapsed = isMobile ? false : rawCollapsed;

  return (
    <SidebarContext.Provider
      value={{
        collapsed,
        setCollapsed: setRawCollapsed,
        toggleSidebarCollapse,
        isMobile,
        mobileOpen,
        setMobileOpen,
        toggleMobileOpen
      }}
    >
      {children}
    </SidebarContext.Provider>
  );
}

export function useSidebar() {
  const context = useContext(SidebarContext);
  if (!context) {
    return {
      collapsed: false,
      setCollapsed: () => {},
      toggleSidebarCollapse: () => {},
      mobileOpen: false,
      setMobileOpen: () => {},
      toggleMobileOpen: () => {}
    };
  }
  return context;
}
