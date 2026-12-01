import React, { useState, useEffect } from "react";
import StudentBottomNav from "./StudentBottomNav";
import { NavLink, useNavigate } from "react-router-dom";
import { Home, FileText, LineChart, Trophy, LifeBuoy, Menu, X, BookOpen, PlusCircle, LogOut, CreditCard, Palette, RefreshCw, PanelLeft, Radio } from "lucide-react";
import Logo from "./Logo";
import { useTheme } from "../context/ThemeContext";
import StudentChatbot from "./StudentChatbot";
import { useSidebar } from "../context/SidebarContext";
import { useExam } from "../context/ExamContext";
import { preloadRoute } from "../utils/routePreloader";
import axios from "axios";
const PixelSnow = React.lazy(() => import("./shadcn-space/animations/PixelSnow"));

function StudentSidebar() {
  const { collapsed, toggleSidebarCollapse, isMobile, mobileOpen: isOpen, setMobileOpen: setIsOpen } = useSidebar();
  const { selectedExam, selectedStructure, selectedSubject, openChangeExamModal } = useExam();

  // ── Read from cache first so sidebar never flickers on navigation ──
  const getCached = (key, fallback = false) => {
    try { return JSON.parse(localStorage.getItem(key) ?? String(fallback)); }
    catch { return fallback; }
  };

  const getInitialSubscriptionStatus = () => {
    try {
      const cached = localStorage.getItem("_sidebar_hasSubscription");
      if (cached !== null) return JSON.parse(cached);
      const user = JSON.parse(localStorage.getItem("user") || "{}");
      return !!user.isPremium || !!user.activePlan;
    } catch {
      return false;
    }
  };

  const [hasPurchasedExams, setHasPurchasedExams] = useState(() => getCached("_sidebar_hasExams"));
  const [hasPurchasedPractice, setHasPurchasedPractice] = useState(() => getCached("_sidebar_hasPractice"));
  const [hasSubscription, setHasSubscription] = useState(getInitialSubscriptionStatus);
  const [isLogoutHovered, setIsLogoutHovered] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [snowReady, setSnowReady] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    // Only mount heavy ambient effects when browser is idle to protect TBT & LCP
    if (typeof window !== 'undefined') {
      if ('requestIdleCallback' in window) {
        const id = window.requestIdleCallback(() => setSnowReady(true), { timeout: 2000 });
        return () => window.cancelIdleCallback(id);
      } else {
        const timer = setTimeout(() => setSnowReady(true), 1500);
        return () => clearTimeout(timer);
      }
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  useEffect(() => {
    // ── Refresh in background silently — never blocks render ──
    const checkPurchases = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) return;

        // Prevent repetitive API calls on every page navigation
        if (sessionStorage.getItem("_sidebar_fetched") === "true") return;
        sessionStorage.setItem("_sidebar_fetched", "true");

        const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:5000";
        const headers = { Authorization: `Bearer ${token}` };

        const [examsRes, practiceRes, subRes, premiumRes] = await Promise.all([
          axios.get(`${apiUrl}/api/quizzes`, { headers }).catch(() => ({ data: [] })),
          axios.get(`${apiUrl}/api/practice`, { headers }).catch(() => ({ data: [] })),
          axios.get(`${apiUrl}/api/subscription/my`, { headers }).catch(() => ({ data: [] })),
          axios.get(`${apiUrl}/api/ai-tests/premium-status`, { headers }).catch(() => ({ data: null }))
        ]);

        const hasExams = Array.isArray(examsRes?.data) ? examsRes.data.some(quiz => quiz.isPurchased) : false;
        const hasPractice = Array.isArray(practiceRes?.data) ? practiceRes.data.some(item => item.isPurchased) : false;
        const hasSub = (Array.isArray(subRes?.data) && subRes.data.length > 0) || !!premiumRes?.data?.isPremium;

        // Update state and persist to cache
        setHasPurchasedExams(hasExams);
        setHasPurchasedPractice(hasPractice);
        setHasSubscription(hasSub);
        localStorage.setItem("_sidebar_hasExams", JSON.stringify(hasExams));
        localStorage.setItem("_sidebar_hasPractice", JSON.stringify(hasPractice));
        localStorage.setItem("_sidebar_hasSubscription", JSON.stringify(hasSub));
      } catch (err) {
        console.error("Error checking student purchases:", err);
      }
    };

    checkPurchases();
  }, []);

  const toggleSidebar = () => {
    setIsOpen(!isOpen);
  };
  const { toggleTheme, toggleThemePicker } = useTheme();

  const handleLogout = () => {
    localStorage.clear();
    navigate("/");
  };

  return (
    <>
      {/* Mobile Toggle Button (only shown when closed so it never overlaps the logo) */}
      {!isOpen && (
        <button className="mobile-sidebar-toggle" onClick={toggleSidebar} aria-label="Toggle Navigation Sidebar">
          <Menu size={24} />
        </button>
      )}

      {/* Overlay for mobile */}
      {isOpen && <div className="sidebar-overlay" onClick={toggleSidebar}></div>}

      <aside className={`student-sidebar ${isOpen ? 'open' : ''} ${collapsed ? 'collapsed' : ''}`}>
        {/* Animated PixelSnow Background (Desktop Only, Winter) */}
        {snowReady && typeof window !== 'undefined' && window.innerWidth > 768 && !collapsed && (
          <div style={{ position: "absolute", inset: 0, zIndex: 0, pointerEvents: "none", opacity: 0.6 }}>
            <React.Suspense fallback={null}>
              <PixelSnow
                color="#ffffff"
                flakeSize={0.015}
                minFlakeSize={1.0}
                pixelResolution={240}
                speed={0.4}
                density={0.15}
                direction={95}
                brightness={0.85}
                depthFade={15}
                farPlane={15}
                gamma={0.4545}
                variant="round"
              />
            </React.Suspense>
          </div>
        )}

        <div className="sidebar-logo" style={{ display: "flex", justifyContent: collapsed ? "center" : "space-between", alignItems: "center", padding: collapsed ? "0 12px" : "0 16px", position: "relative", zIndex: 2, height: "64px" }}>
          {!collapsed && <Logo />}
          
          {!isMobile && (
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <button
                onClick={() => {
                  if (isOpen) setIsOpen(false);
                  toggleSidebarCollapse();
                }}
                className="sidebar-collapse-btn"
                title={collapsed ? "Expand Sidebar (Ctrl+B)" : "Collapse Sidebar (Ctrl+B)"}
                aria-label="Toggle Sidebar Panel"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: "32px",
                  height: "32px",
                  borderRadius: "8px",
                  border: "1px solid var(--border-color, rgba(255,255,255,0.12))",
                  background: collapsed ? "var(--primary)" : "transparent",
                  color: collapsed ? "var(--primary-foreground, #000000)" : "var(--text-secondary)",
                  cursor: "pointer",
                  transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
                  padding: 0,
                  flexShrink: 0
                }}
                onMouseEnter={(e) => {
                  if (!collapsed) {
                    e.currentTarget.style.background = "var(--bg-card-hover, rgba(255,255,255,0.1))";
                    e.currentTarget.style.color = "var(--text-primary)";
                  } else {
                    e.currentTarget.style.opacity = "0.9";
                  }
                }}
                onMouseLeave={(e) => {
                  if (!collapsed) {
                    e.currentTarget.style.background = "transparent";
                    e.currentTarget.style.color = "var(--text-secondary)";
                  } else {
                    e.currentTarget.style.opacity = "1";
                  }
                }}
              >
                <PanelLeft size={16} style={{ stroke: collapsed ? "var(--primary-foreground, #000000)" : "currentColor", color: collapsed ? "var(--primary-foreground, #000000)" : "currentColor" }} />
              </button>
            </div>
          )}
        </div>

        <nav className="sidebar-nav" style={{ position: "relative", zIndex: 2 }}>
          <NavLink 
            to="/dashboard" 
            className="sidebar-link" 
            onClick={() => setIsOpen(false)} 
            onMouseEnter={() => preloadRoute('/dashboard')}
            onTouchStart={() => preloadRoute('/dashboard')}
            onFocus={() => preloadRoute('/dashboard')}
            end
          >
            <Home size={20} />
            <span>Dashboard</span>
          </NavLink>
          
          <NavLink 
            to="/dashboard/exams-list" 
            className="sidebar-link" 
            onClick={() => setIsOpen(false)}
            onMouseEnter={() => preloadRoute('/dashboard/exams-list')}
            onTouchStart={() => preloadRoute('/dashboard/exams-list')}
            onFocus={() => preloadRoute('/dashboard/exams-list')}
          >
              <FileText size={20} />
              <span>My Exams</span>
            </NavLink>

          <NavLink 
            to="/dashboard/live-exams" 
            className="sidebar-link" 
            onClick={() => setIsOpen(false)}
            onMouseEnter={() => preloadRoute('/dashboard/live-exams')}
            onTouchStart={() => preloadRoute('/dashboard/live-exams')}
            onFocus={() => preloadRoute('/dashboard/live-exams')}
          >
            <Radio size={20} />
            <span>Live Exams</span>
          </NavLink>

          {hasPurchasedPractice && (
            <NavLink 
              to="/dashboard/practice-list" 
              className="sidebar-link" 
              onClick={() => setIsOpen(false)}
              onMouseEnter={() => preloadRoute('/dashboard/practice-list')}
              onTouchStart={() => preloadRoute('/dashboard/practice-list')}
              onFocus={() => preloadRoute('/dashboard/practice-list')}
            >
              <BookOpen size={20} />
              <span>My Practice</span>
            </NavLink>
          )}

          <NavLink 
            to="/dashboard/exams" 
            className="sidebar-link" 
            onClick={() => setIsOpen(false)}
            onMouseEnter={() => preloadRoute('/dashboard/exams')}
            onTouchStart={() => preloadRoute('/dashboard/exams')}
            onFocus={() => preloadRoute('/dashboard/exams')}
          >
            <FileText size={20} />
            <span>Exams</span>
          </NavLink>
          <button
            className="sidebar-link"
            onClick={() => {
              setIsOpen(false);
              openChangeExamModal();
            }}
            style={{ border: "none", background: "transparent", cursor: "pointer", width: "100%", textAlign: "left", font: "inherit" }}
            title={selectedExam ? `${selectedExam.title}${selectedStructure ? ` → ${selectedStructure.name}` : ''}${selectedSubject ? ` → ${selectedSubject}` : ''}` : "Change Target Exam"}
          >
            <RefreshCw size={20} />
            <span>{selectedExam ? selectedExam.title : "Change Exam"}</span>
          </button>
          <NavLink 
            to="/dashboard/practice" 
            className="sidebar-link" 
            onClick={() => setIsOpen(false)}
            onMouseEnter={() => preloadRoute('/dashboard/practice')}
            onTouchStart={() => preloadRoute('/dashboard/practice')}
            onFocus={() => preloadRoute('/dashboard/practice')}
          >
            <BookOpen size={20} />
            <span>Practice</span>
          </NavLink>
          <NavLink 
            to="/dashboard/create-custom-quiz" 
            className="sidebar-link" 
            onClick={() => setIsOpen(false)}
            onMouseEnter={() => preloadRoute('/dashboard/create-custom-quiz')}
            onTouchStart={() => preloadRoute('/dashboard/create-custom-quiz')}
            onFocus={() => preloadRoute('/dashboard/create-custom-quiz')}
          >
            <PlusCircle size={20} />
            <span>Custom Test</span>
          </NavLink>
          <NavLink 
            to="/dashboard/results" 
            className="sidebar-link" 
            onClick={() => setIsOpen(false)}
            onMouseEnter={() => preloadRoute('/dashboard/results')}
            onTouchStart={() => preloadRoute('/dashboard/results')}
            onFocus={() => preloadRoute('/dashboard/results')}
          >
            <LineChart size={20} />
            <span>Results</span>
          </NavLink>
          <NavLink 
            to="/dashboard/leaderboard" 
            className="sidebar-link" 
            onClick={() => setIsOpen(false)}
            onMouseEnter={() => preloadRoute('/dashboard/leaderboard')}
            onTouchStart={() => preloadRoute('/dashboard/leaderboard')}
            onFocus={() => preloadRoute('/dashboard/leaderboard')}
          >
            <Trophy size={20} />
            <span>Leaderboard</span>
          </NavLink>
          <NavLink 
            to="/dashboard/help" 
            className="sidebar-link" 
            onClick={() => setIsOpen(false)}
            onMouseEnter={() => preloadRoute('/dashboard/help')}
            onTouchStart={() => preloadRoute('/dashboard/help')}
            onFocus={() => preloadRoute('/dashboard/help')}
          >
            <LifeBuoy size={20} />
            <span>Help & Support</span>
          </NavLink>
          
          <button aria-label="Customize theme" onClick={() => { toggleThemePicker(); setIsOpen(false); }} className="sidebar-link" style={{ marginTop: "auto", borderRadius: "12px", border: "none", background: "transparent", cursor: "pointer", width: "100%", textAlign: "left" }}>
            <Palette size={20} />
            <span>Theme</span>
          </button>
          <button 
            onClick={() => setShowLogoutConfirm(true)} 
            className="sidebar-link logout-btn" 
            style={{ 
              borderRadius: "12px",
              border: "none",
              background: "transparent",
              cursor: "pointer",
              width: "100%",
              textAlign: "left"
            }}
          >
            <LogOut size={20} />
            <span>Log Out</span>
          </button>
        </nav>
      </aside>
      <StudentBottomNav />

      {/* Logout Confirmation Modal */}
      {showLogoutConfirm && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "rgba(10, 10, 20, 0.75)",
          backdropFilter: "blur(10px)",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          zIndex: 200000,
        }}>
          <div style={{
            background: "var(--bg-card, #131428)",
            border: "1.5px solid var(--border-color, rgba(255, 255, 255, 0.08))",
            borderRadius: "20px",
            padding: "32px 28px",
            maxWidth: "420px",
            width: "90%",
            textAlign: "center",
            boxShadow: "0 24px 60px rgba(0, 0, 0, 0.4)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "20px"
          }}>
            <div style={{
              width: "56px",
              height: "56px",
              borderRadius: "50%",
              background: "rgba(239, 68, 68, 0.15)",
              color: "#ef4444",
              display: "flex",
              alignItems: "center",
              justifyContent: "center"
            }}>
              <LogOut size={28} />
            </div>

            <div>
              <h3 style={{
                fontSize: "20px",
                fontWeight: "700",
                color: "var(--text-primary)",
                marginBottom: "8px"
              }}>
                Ready to leave?
              </h3>
              <p style={{
                fontSize: "14px",
                color: "var(--text-muted)",
                lineHeight: "1.5"
              }}>
                Are you sure you want to log out of your account? You will need to sign back in to access your tests.
              </p>
            </div>

            <div style={{
              display: "flex",
              gap: "12px",
              width: "100%",
              marginTop: "8px"
            }}>
              <button
                onClick={() => setShowLogoutConfirm(false)}
                style={{
                  flex: 1,
                  padding: "12px",
                  borderRadius: "12px",
                  border: "1.5px solid var(--border-color, rgba(255, 255, 255, 0.1))",
                  background: "transparent",
                  color: "var(--text-primary)",
                  fontSize: "14px",
                  fontWeight: "600",
                  cursor: "pointer",
                  transition: "all 0.2s"
                }}
                onMouseOver={(e) => e.target.style.background = "var(--bg-input, rgba(255, 255, 255, 0.05))"}
                onMouseOut={(e) => e.target.style.background = "transparent"}
              >
                Cancel
              </button>

              <button
                onClick={handleLogout}
                style={{
                  flex: 1,
                  padding: "12px",
                  borderRadius: "12px",
                  border: "none",
                  background: "#ef4444",
                  color: "#ffffff",
                  fontSize: "14px",
                  fontWeight: "600",
                  cursor: "pointer",
                  boxShadow: "0 4px 14px rgba(239, 68, 68, 0.4)",
                  transition: "all 0.2s"
                }}
                onMouseOver={(e) => e.target.style.background = "#dc2626"}
                onMouseOut={(e) => e.target.style.background = "#ef4444"}
              >
                Log Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Embedded Floating AI Chatbot */}
      <StudentChatbot />
    </>
  );
}

export default StudentSidebar;

