import React, { useState, useEffect } from "react";
import axios from "axios";
import { Folder, FolderInput, X, RefreshCw, Check } from "lucide-react";

export default function MoveQuizModal({
  isOpen,
  onClose,
  onSuccess,
  itemIds = [],
  itemType = "quiz", // "quiz" | "folder"
  currentFolderId = null,
  baseUrl = ""
}) {
  const [folders, setFolders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDestId, setSelectedDestId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    fetchFolderTree();
    setSelectedDestId(null);
    setError("");
  }, [isOpen]);

  const fetchFolderTree = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      // Fetch all folders for picker
      const res = await axios.get(`${baseUrl}/api/quizzes/folders/all`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data?.success) {
        setFolders(res.data.folders || []);
      }
    } catch (err) {
      console.error("Failed to fetch folders for move:", err);
      setError("Failed to load available folders");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const handleMove = async () => {
    setSubmitting(true);
    setError("");
    try {
      const token = localStorage.getItem("token");
      const res = await axios.patch(
        `${baseUrl}/api/quizzes/move`,
        {
          itemIds,
          itemType,
          destinationFolderId: selectedDestId
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data?.success) {
        onSuccess(res.data.message || "Moved successfully");
        onClose();
      } else {
        setError(res.data?.message || "Failed to move items");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Error moving items");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
      <div 
        className="w-full max-w-md rounded-2xl shadow-2xl border overflow-hidden transform transition-all"
        style={{
          backgroundColor: "var(--bg-card, #111111)",
          borderColor: "var(--border-color, #333333)",
          color: "var(--text-primary, #ffffff)"
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center justify-between px-6 py-4 border-b"
          style={{
            backgroundColor: "var(--bg-input, #1c1c1c)",
            borderColor: "var(--border-color, #333333)"
          }}
        >
          <div className="flex items-center gap-3">
            <div
              style={{
                width: "40px",
                height: "40px",
                borderRadius: "12px",
                backgroundColor: "rgba(110, 63, 243, 0.15)",
                color: "var(--violet, #8b5cf6)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: "1px solid rgba(110, 63, 243, 0.25)"
              }}
            >
              <FolderInput size={20} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "700", color: "var(--text-primary, #ffffff)" }}>
                Move {itemType === "folder" ? "Folder" : "Quiz(zes)"}
              </h3>
              <p style={{ margin: 0, fontSize: "12.5px", color: "var(--text-muted, #888888)" }}>
                Select target destination folder
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              width: "32px",
              height: "32px",
              borderRadius: "8px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "var(--text-muted, #888888)",
              backgroundColor: "transparent",
              border: "none",
              cursor: "pointer",
              transition: "all 0.15s ease"
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = "var(--bg-input, #222222)";
              e.currentTarget.style.color = "var(--text-primary, #ffffff)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = "transparent";
              e.currentTarget.style.color = "var(--text-muted, #888888)";
            }}
          >
            <X size={18} />
          </button>
        </div>

        <div style={{ padding: "20px 24px" }}>
          {error && (
            <div
              style={{
                padding: "10px 14px",
                marginBottom: "16px",
                fontSize: "12px",
                fontWeight: "600",
                color: "#ef4444",
                backgroundColor: "rgba(239, 68, 68, 0.1)",
                border: "1px solid rgba(239, 68, 68, 0.25)",
                borderRadius: "10px"
              }}
            >
              {error}
            </div>
          )}

          <p
            style={{
              margin: "0 0 10px 0",
              fontSize: "11px",
              fontWeight: "700",
              textTransform: "uppercase",
              letterSpacing: "0.5px",
              color: "var(--text-muted, #888888)"
            }}
          >
            Destination Folder
          </p>

          <div
            style={{
              maxHeight: "260px",
              overflowY: "auto",
              padding: "6px",
              border: "1px solid var(--border-color, #333333)",
              borderRadius: "12px",
              backgroundColor: "var(--bg-input, #1c1c1c)",
              display: "flex",
              flexDirection: "column",
              gap: "4px"
            }}
          >
            {/* Root / Home Option */}
            <div
              onClick={() => setSelectedDestId(null)}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "10px 14px",
                borderRadius: "9px",
                cursor: "pointer",
                transition: "all 0.15s ease",
                backgroundColor: selectedDestId === null ? "var(--sidebar-active-bg, #ffffff)" : "transparent",
                color: selectedDestId === null ? "var(--sidebar-active-text, #000000)" : "var(--text-primary, #ffffff)",
                fontWeight: selectedDestId === null ? "700" : "500",
                boxShadow: selectedDestId === null ? "0 2px 8px rgba(0,0,0,0.15)" : "none"
              }}
              onMouseEnter={(e) => {
                if (selectedDestId !== null) {
                  e.currentTarget.style.backgroundColor = "var(--bg-card, #222222)";
                }
              }}
              onMouseLeave={(e) => {
                if (selectedDestId !== null) {
                  e.currentTarget.style.backgroundColor = "transparent";
                }
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <Folder
                  size={16}
                  style={{
                    color: selectedDestId === null ? "var(--sidebar-active-text, #000000)" : "var(--violet, #8b5cf6)"
                  }}
                />
                <span style={{ fontSize: "13.5px" }}>Home (Root Level)</span>
              </div>
              {selectedDestId === null && <Check size={16} />}
            </div>

            {/* Subfolders */}
            {loading ? (
              <div style={{ padding: "16px", textAlign: "center", fontSize: "12px", color: "var(--text-muted)" }}>
                Loading directories...
              </div>
            ) : (
              folders
                .filter((f) => {
                  if (itemIds.includes(f._id)) return false;
                  if (Array.isArray(f.ancestors) && f.ancestors.some(a => itemIds.includes(a._id || a))) return false;
                  return true;
                })
                .map((folder) => {
                  const isSelected = selectedDestId === folder._id;
                  return (
                    <div
                      key={folder._id}
                      onClick={() => setSelectedDestId(folder._id)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: "10px 14px",
                        borderRadius: "9px",
                        cursor: "pointer",
                        transition: "all 0.15s ease",
                        backgroundColor: isSelected ? "var(--sidebar-active-bg, #ffffff)" : "transparent",
                        color: isSelected ? "var(--sidebar-active-text, #000000)" : "var(--text-primary, #ffffff)",
                        fontWeight: isSelected ? "700" : "500",
                        boxShadow: isSelected ? "0 2px 8px rgba(0,0,0,0.15)" : "none"
                      }}
                      onMouseEnter={(e) => {
                        if (!isSelected) {
                          e.currentTarget.style.backgroundColor = "var(--bg-card, #222222)";
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!isSelected) {
                          e.currentTarget.style.backgroundColor = "transparent";
                        }
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "10px", overflow: "hidden" }}>
                        <Folder
                          size={16}
                          style={{
                            color: isSelected ? "var(--sidebar-active-text, #000000)" : "var(--violet, #8b5cf6)",
                            flexShrink: 0
                          }}
                        />
                        <span style={{ fontSize: "13.5px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                          {folder.title}
                        </span>
                      </div>
                      {isSelected && <Check size={16} style={{ flexShrink: 0 }} />}
                    </div>
                  );
                })
            )}
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "flex-end",
              gap: "10px",
              paddingTop: "16px",
              marginTop: "16px",
              borderTop: "1px solid var(--border-color, #333333)"
            }}
          >
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              style={{
                padding: "8px 16px",
                fontSize: "12.5px",
                fontWeight: "600",
                color: "var(--text-secondary, #888888)",
                backgroundColor: "transparent",
                border: "1px solid var(--border-color, #333333)",
                borderRadius: "10px",
                cursor: "pointer",
                transition: "all 0.15s ease"
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = "var(--bg-input, #222222)";
                e.currentTarget.style.color = "var(--text-primary, #ffffff)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = "transparent";
                e.currentTarget.style.color = "var(--text-secondary, #888888)";
              }}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleMove}
              disabled={submitting}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "8px 20px",
                fontSize: "12.5px",
                fontWeight: "700",
                backgroundColor: "var(--sidebar-active-bg, #ffffff)",
                color: "var(--sidebar-active-text, #000000)",
                borderRadius: "10px",
                border: "none",
                cursor: submitting ? "not-allowed" : "pointer",
                boxShadow: "0 2px 10px rgba(0,0,0,0.2)",
                opacity: submitting ? 0.6 : 1,
                transition: "all 0.15s ease"
              }}
            >
              {submitting ? (
                <>
                  <RefreshCw size={14} className="animate-spin" />
                  <span>Moving...</span>
                </>
              ) : (
                <span>Confirm Move</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
