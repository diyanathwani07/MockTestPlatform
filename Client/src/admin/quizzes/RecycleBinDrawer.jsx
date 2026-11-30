import React, { useState, useEffect } from "react";
import axios from "axios";
import {
  X,
  Trash2,
  RotateCcw,
  RefreshCw,
  Folder,
  AlertTriangle,
  Clock,
  CheckCircle2,
  FileQuestion,
  Sparkles
} from "lucide-react";

export default function RecycleBinDrawer({
  isOpen,
  onClose,
  onItemRestored,
  baseUrl = ""
}) {
  const [loading, setLoading] = useState(true);
  const [quizzes, setQuizzes] = useState([]);
  const [actionLoadingId, setActionLoadingId] = useState(null);

  const getAuthHeaders = () => {
    const token = localStorage.getItem("token");
    return { headers: { Authorization: `Bearer ${token}` } };
  };

  useEffect(() => {
    if (!isOpen) return;
    fetchRecycleBin();

    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  const fetchRecycleBin = async () => {
    setLoading(true);
    try {
      const res = await axios.get(
        `${baseUrl}/api/quizzes/recycle-bin`,
        getAuthHeaders()
      );
      if (res.data?.success) {
        setQuizzes(res.data.quizzes || []);
      }
    } catch (err) {
      console.error("Failed to load recycle bin:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleRestore = async (quizId) => {
    setActionLoadingId(quizId);
    try {
      await axios.put(`${baseUrl}/api/quizzes/${quizId}/restore`, {}, getAuthHeaders());
      setQuizzes((prev) => prev.filter((q) => q._id !== quizId));
      if (onItemRestored) onItemRestored();
    } catch (err) {
      console.error("Failed to restore quiz:", err);
      alert(err.response?.data?.message || "Failed to restore quiz.");
    } finally {
      setActionLoadingId(null);
    }
  };

  const handlePermanentDelete = async (quiz) => {
    if (!window.confirm(`Permanently destroy "${quiz.title}"? This action CANNOT be undone.`)) {
      return;
    }
    setActionLoadingId(quiz._id);
    try {
      await axios.delete(`${baseUrl}/api/quizzes/${quiz._id}/permanent`, getAuthHeaders());
      setQuizzes((prev) => prev.filter((q) => q._id !== quiz._id));
    } catch (err) {
      console.error("Failed to permanently delete quiz:", err);
      alert(err.response?.data?.message || "Failed to permanently delete quiz.");
    } finally {
      setActionLoadingId(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 99999,
        backgroundColor: "rgba(0, 0, 0, 0.65)",
        backdropFilter: "blur(6px)",
        display: "flex",
        justifyContent: "flex-end",
        animation: "fadeIn 0.2s ease"
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "480px",
          height: "100%",
          backgroundColor: "var(--bg-card)",
          borderLeft: "1px solid var(--border-color)",
          color: "var(--text-primary)",
          boxShadow: "-10px 0 35px rgba(0, 0, 0, 0.4)",
          display: "flex",
          flexDirection: "column",
          animation: "slideInRight 0.25s ease"
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "20px 24px",
            borderBottom: "1px solid var(--border-color)",
            backgroundColor: "var(--bg-input)"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                width: "40px",
                height: "40px",
                borderRadius: "12px",
                backgroundColor: "rgba(239, 68, 68, 0.12)",
                color: "#ef4444",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: "1px solid rgba(239, 68, 68, 0.25)"
              }}
            >
              <Trash2 size={20} />
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <h3 style={{ margin: 0, fontSize: "15px", fontWeight: "700", color: "var(--text-primary)" }}>
                  Recycle Bin
                </h3>
                <span
                  style={{
                    padding: "2px 8px",
                    borderRadius: "10px",
                    fontSize: "11px",
                    fontWeight: "700",
                    backgroundColor: "rgba(239, 68, 68, 0.15)",
                    color: "#ef4444"
                  }}
                >
                  {quizzes.length}
                </span>
              </div>
              <p style={{ margin: "2px 0 0 0", fontSize: "12px", color: "var(--text-secondary)" }}>
                Restore deleted tests or permanently destroy them
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            style={{
              width: "34px",
              height: "34px",
              borderRadius: "10px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "var(--text-secondary)",
              backgroundColor: "transparent",
              border: "1px solid var(--border-color)",
              cursor: "pointer",
              transition: "all 0.15s ease"
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* List of Deleted Quizzes */}
        <div style={{ padding: "16px", overflowY: "auto", flex: 1, display: "flex", flexDirection: "column", gap: "12px" }}>
          {loading ? (
            <div style={{ padding: "60px 0", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: "10px" }}>
              <RefreshCw size={24} className="animate-spin" style={{ color: "#6E3FF3" }} />
              <span style={{ fontSize: "13px", fontWeight: "600", color: "var(--text-secondary)" }}>Loading recycle bin...</span>
            </div>
          ) : quizzes.length === 0 ? (
            <div style={{ padding: "60px 20px", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: "10px" }}>
              <div
                style={{
                  width: "56px",
                  height: "56px",
                  borderRadius: "16px",
                  backgroundColor: "rgba(16, 185, 129, 0.1)",
                  color: "#10b981",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: "4px"
                }}
              >
                <CheckCircle2 size={28} />
              </div>
              <p style={{ margin: 0, fontSize: "14px", fontWeight: "700", color: "var(--text-primary)" }}>Recycle bin is empty</p>
              <p style={{ margin: 0, fontSize: "12px", color: "var(--text-muted)", maxWidth: "260px" }}>
                Deleted quizzes are safely archived here for instant restoration before permanent removal.
              </p>
            </div>
          ) : (
            quizzes.map((quiz) => {
              const isActioning = actionLoadingId === quiz._id;
              const dateStr = quiz.deletedAt
                ? new Date(quiz.deletedAt).toLocaleDateString("en-IN", {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit"
                  })
                : "Recently";

              return (
                <div
                  key={quiz._id}
                  style={{
                    padding: "16px",
                    borderRadius: "14px",
                    backgroundColor: "var(--bg-input)",
                    border: "1px solid var(--border-color)",
                    display: "flex",
                    flexDirection: "column",
                    gap: "12px",
                    transition: "all 0.15s ease"
                  }}
                >
                  <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "10px" }}>
                    <div>
                      <h4
                        style={{
                          margin: 0,
                          fontSize: "13.5px",
                          fontWeight: "700",
                          color: "var(--text-primary)",
                          lineHeight: "1.4"
                        }}
                      >
                        {quiz.title}
                      </h4>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", marginTop: "6px" }}>
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "4px",
                            fontSize: "11px",
                            fontWeight: "600",
                            color: "var(--text-secondary)",
                            padding: "2px 8px",
                            borderRadius: "6px",
                            backgroundColor: "var(--bg-card)",
                            border: "1px solid var(--border-color)"
                          }}
                        >
                          <Folder size={11} style={{ color: "#f59e0b" }} />
                          <span>{quiz.originalFolderName || "Home"}</span>
                        </span>

                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "4px",
                            fontSize: "11px",
                            fontWeight: "600",
                            color: "var(--text-secondary)",
                            padding: "2px 8px",
                            borderRadius: "6px",
                            backgroundColor: "var(--bg-card)",
                            border: "1px solid var(--border-color)"
                          }}
                        >
                          <FileQuestion size={11} style={{ color: "#6E3FF3" }} />
                          <span>{quiz.questionCount || 0} Qs</span>
                        </span>

                        <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                          Deleted {dateStr}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Actions Row */}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "flex-end",
                      gap: "8px",
                      paddingTop: "10px",
                      borderTop: "1px solid var(--border-color)"
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => handleRestore(quiz._id)}
                      disabled={isActioning}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                        padding: "6px 14px",
                        fontSize: "12px",
                        fontWeight: "700",
                        color: "#10b981",
                        backgroundColor: "rgba(16, 185, 129, 0.12)",
                        border: "1px solid rgba(16, 185, 129, 0.3)",
                        borderRadius: "8px",
                        cursor: isActioning ? "not-allowed" : "pointer",
                        transition: "all 0.15s ease"
                      }}
                    >
                      <RotateCcw size={13} className={isActioning ? "animate-spin" : ""} />
                      <span>{isActioning ? "Restoring..." : "Restore"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handlePermanentDelete(quiz)}
                      disabled={isActioning}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                        padding: "6px 14px",
                        fontSize: "12px",
                        fontWeight: "700",
                        color: "#ef4444",
                        backgroundColor: "rgba(239, 68, 68, 0.08)",
                        border: "1px solid rgba(239, 68, 68, 0.25)",
                        borderRadius: "8px",
                        cursor: isActioning ? "not-allowed" : "pointer",
                        transition: "all 0.15s ease"
                      }}
                    >
                      <Trash2 size={13} />
                      <span>Purge</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div
          style={{
            padding: "16px 24px",
            borderTop: "1px solid var(--border-color)",
            backgroundColor: "var(--bg-input)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: "12px",
            color: "var(--text-secondary)"
          }}
        >
          <span>Items retained for recovery</span>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: "8px 18px",
              borderRadius: "10px",
              fontSize: "12.5px",
              fontWeight: "600",
              color: "var(--text-primary)",
              backgroundColor: "var(--bg-card)",
              border: "1px solid var(--border-color)",
              cursor: "pointer"
            }}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
