import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  Folder,
  MoreVertical,
  Edit2,
  FolderInput,
  Trash2,
  Layers,
  CheckCircle2,
  EyeOff,
  Copy,
  BarChart3,
  Download,
  GripVertical,
  ChevronRight,
  FileText
} from "lucide-react";

export default function QuizFolderGrid({
  folders = [],
  onNavigateFolder,
  onDropOnFolder,
  onEditFolder,
  onMoveFolder,
  onDeleteFolder,
  onTogglePublish,
  onCloneFolder,
  onViewAnalytics,
  onExportFolder
}) {
  const [activeMenuId, setActiveMenuId] = useState(null);
  const [menuPosition, setMenuPosition] = useState(null);
  const [activeFolder, setActiveFolder] = useState(null);
  const [dragOverFolderId, setDragOverFolderId] = useState(null);

  // Close menu on scroll or resize
  useEffect(() => {
    const handleClose = () => {
      setActiveMenuId(null);
      setMenuPosition(null);
    };
    window.addEventListener("scroll", handleClose, true);
    window.addEventListener("resize", handleClose);
    return () => {
      window.removeEventListener("scroll", handleClose, true);
      window.removeEventListener("resize", handleClose);
    };
  }, []);

  if (!folders || folders.length === 0) return null;

  const handleOpenMenu = (e, folder) => {
    e.stopPropagation();
    if (activeMenuId === folder._id) {
      setActiveMenuId(null);
      setMenuPosition(null);
      setActiveFolder(null);
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const dropdownHeight = 250;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward = spaceBelow < dropdownHeight && rect.top > dropdownHeight;

    setMenuPosition({
      top: openUpward ? rect.top - dropdownHeight + 10 : rect.bottom + 6,
      right: window.innerWidth - rect.right
    });
    setActiveMenuId(folder._id);
    setActiveFolder(folder);
  };

  return (
    <div className="mt-6 mb-6">
      {/* Section Header with generous breathing space */}
      <div className="flex items-center justify-between mb-3 px-1">
        <div className="flex items-center gap-2">
          <Layers size={16} className="text-primary" />
          <h3 className="text-xs font-bold uppercase tracking-wider m-0" style={{ color: "var(--text-secondary)" }}>
            Folders & Courses ({folders.length})
          </h3>
        </div>
      </div>

      {/* Table Container */}
      <div
        className="rounded-2xl border overflow-hidden"
        style={{
          backgroundColor: "var(--bg-card)",
          borderColor: "var(--border-color)",
          boxShadow: "0 2px 8px rgba(0,0,0,0.04)"
        }}
      >
        <div className="overflow-x-auto scrollbar-none">
          <table className="w-full text-left border-collapse" style={{ minWidth: "750px" }}>
            <thead>
              <tr
                style={{
                  borderBottom: "1px solid var(--border-color)",
                  backgroundColor: "var(--bg-input, rgba(255, 255, 255, 0.03))"
                }}
              >
                {/* 1. S. NO. - all in one line */}
                <th
                  style={{
                    padding: "12px 16px",
                    fontSize: "11px",
                    fontWeight: "700",
                    color: "var(--text-secondary)",
                    textTransform: "uppercase",
                    letterSpacing: "0.5px",
                    width: "80px",
                    whiteSpace: "nowrap"
                  }}
                >
                  S. NO.
                </th>

                {/* 2. PRODUCT NAME */}
                <th
                  style={{
                    padding: "12px 16px",
                    fontSize: "11px",
                    fontWeight: "700",
                    color: "var(--text-secondary)",
                    textTransform: "uppercase",
                    letterSpacing: "0.5px",
                    width: "30%",
                    whiteSpace: "nowrap"
                  }}
                >
                  PRODUCT NAME
                </th>

                {/* 3. CATEGORY */}
                <th
                  style={{
                    padding: "12px 16px",
                    fontSize: "11px",
                    fontWeight: "700",
                    color: "var(--text-secondary)",
                    textTransform: "uppercase",
                    letterSpacing: "0.5px",
                    width: "24%",
                    whiteSpace: "nowrap"
                  }}
                >
                  CATEGORY
                </th>

                {/* 4. PRICE */}
                <th
                  style={{
                    padding: "12px 16px",
                    fontSize: "11px",
                    fontWeight: "700",
                    color: "var(--text-secondary)",
                    textTransform: "uppercase",
                    letterSpacing: "0.5px",
                    width: "12%",
                    whiteSpace: "nowrap"
                  }}
                >
                  PRICE
                </th>

                {/* 5. QUIZZES & TESTS */}
                <th
                  style={{
                    padding: "12px 16px",
                    fontSize: "11px",
                    fontWeight: "700",
                    color: "var(--text-secondary)",
                    textTransform: "uppercase",
                    letterSpacing: "0.5px",
                    width: "18%",
                    whiteSpace: "nowrap"
                  }}
                >
                  QUIZZES & TESTS
                </th>

                {/* 6. ACTIONS */}
                <th
                  style={{
                    padding: "12px 16px",
                    fontSize: "11px",
                    fontWeight: "700",
                    color: "var(--text-secondary)",
                    textTransform: "uppercase",
                    letterSpacing: "0.5px",
                    textAlign: "right",
                    width: "70px",
                    whiteSpace: "nowrap"
                  }}
                >
                  ACTIONS
                </th>
              </tr>
            </thead>

            <tbody>
              {folders.map((folder, index) => {
                const isMenuOpen = activeMenuId === folder._id;
                const isDragOver = dragOverFolderId === folder._id;
                const isPublished = folder.isPublished !== false;
                const priceDisplay = folder.price && Number(folder.price) > 0 ? `₹${folder.price}` : "Free";
                const categoryDisplay = folder.examSeriesId?.title || folder.category || "General Studies";
                const count = folder.quizCount || 0;

                return (
                  <tr
                    key={folder._id}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      e.dataTransfer.dropEffect = "move";
                      if (dragOverFolderId !== folder._id) {
                        setDragOverFolderId(folder._id);
                      }
                    }}
                    onDragLeave={(e) => {
                      if (e.currentTarget.contains(e.relatedTarget)) return;
                      setDragOverFolderId(null);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setDragOverFolderId(null);
                      try {
                        const raw =
                          e.dataTransfer.getData("text/plain") ||
                          e.dataTransfer.getData("application/json") ||
                          e.dataTransfer.getData("text");
                        if (!raw) return;
                        const item = JSON.parse(raw);
                        if (!item.id) return;
                        if (item.type === "folder" && item.id === folder._id) return;
                        if (onDropOnFolder) {
                          onDropOnFolder(item.id, item.type, folder._id);
                        }
                      } catch (err) {
                        console.error("Failed to parse drop data:", err);
                      }
                    }}
                    className="transition-colors group"
                    style={{
                      borderBottom: "1px solid var(--border-color)",
                      backgroundColor: isDragOver
                        ? "rgba(245, 158, 11, 0.14)"
                        : isMenuOpen
                        ? "var(--bg-input)"
                        : "transparent",
                      outline: isDragOver ? "2px dashed #f59e0b" : "none"
                    }}
                    onMouseEnter={(e) => {
                      if (!isDragOver && !isMenuOpen) {
                        e.currentTarget.style.backgroundColor = "var(--bg-input, rgba(255, 255, 255, 0.03))";
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isDragOver && !isMenuOpen) {
                        e.currentTarget.style.backgroundColor = "transparent";
                      }
                    }}
                  >
                    {/* 1. S. NO. - all in one line with grip handle */}
                    <td
                      style={{
                        padding: "16px",
                        fontSize: "13px",
                        fontWeight: "600",
                        color: "var(--text-secondary)",
                        whiteSpace: "nowrap"
                      }}
                    >
                      <div className="flex items-center gap-2">
                        <div
                          draggable
                          onDragStart={(e) => {
                            e.stopPropagation();
                            e.dataTransfer.effectAllowed = "move";
                            const payload = JSON.stringify({ id: folder._id, type: "folder" });
                            e.dataTransfer.setData("text/plain", payload);
                            e.dataTransfer.setData("application/json", payload);
                          }}
                          onClick={(e) => e.stopPropagation()}
                          title="Drag to reshuffle"
                          className="cursor-grab active:cursor-grabbing text-gray-400 hover:text-primary transition-colors"
                        >
                          <GripVertical size={14} />
                        </div>
                        <span className="font-bold">{index + 1}</span>
                      </div>
                    </td>

                    {/* 2. PRODUCT NAME */}
                    <td
                      style={{
                        padding: "16px",
                        cursor: "pointer"
                      }}
                      onClick={() => onNavigateFolder(folder._id)}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border"
                          style={{
                            backgroundColor: "var(--bg-input)",
                            borderColor: "var(--border-color)",
                            color: "#f59e0b"
                          }}
                        >
                          <Folder size={18} />
                        </div>

                        <div>
                          <div className="flex items-center gap-1.5">
                            <span
                              className="text-sm font-bold group-hover:text-primary transition-colors"
                              style={{ color: "var(--text-primary)", lineHeight: 1.35 }}
                            >
                              {folder.title}
                            </span>
                            <ChevronRight
                              size={14}
                              className="text-gray-400 group-hover:text-primary transition-transform group-hover:translate-x-0.5"
                            />
                          </div>

                          {!isPublished && (
                            <span
                              style={{
                                display: "inline-block",
                                marginTop: "3px",
                                padding: "1px 6px",
                                borderRadius: "5px",
                                fontSize: "10px",
                                fontWeight: "700",
                                backgroundColor: "rgba(239, 68, 68, 0.12)",
                                color: "#ef4444",
                                border: "1px solid rgba(239, 68, 68, 0.25)"
                              }}
                            >
                              Unpublished
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* 3. CATEGORY */}
                    <td
                      style={{
                        padding: "16px",
                        fontSize: "13px",
                        color: "var(--text-secondary)",
                        verticalAlign: "middle"
                      }}
                    >
                      <span className="truncate block max-w-[240px]" title={categoryDisplay}>
                        {categoryDisplay}
                      </span>
                    </td>

                    {/* 4. PRICE */}
                    <td
                      style={{
                        padding: "16px",
                        fontSize: "13px",
                        fontWeight: "700",
                        color: folder.price && Number(folder.price) > 0 ? "var(--text-primary)" : "#10b981",
                        verticalAlign: "middle",
                        whiteSpace: "nowrap"
                      }}
                    >
                      {priceDisplay}
                    </td>

                    {/* 5. QUIZZES & TESTS */}
                    <td
                      style={{
                        padding: "16px",
                        verticalAlign: "middle",
                        whiteSpace: "nowrap"
                      }}
                    >
                      <span
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold"
                        style={{
                          backgroundColor: "var(--bg-input)",
                          border: "1px solid var(--border-color)",
                          color: "var(--text-secondary)"
                        }}
                      >
                        <FileText size={12} style={{ color: "#8b5cf6" }} />
                        <span>{count} Quiz{count !== 1 ? "zes" : ""}</span>
                      </span>
                    </td>

                    {/* 6. ACTIONS */}
                    <td
                      style={{
                        padding: "16px",
                        textAlign: "right",
                        verticalAlign: "middle"
                      }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={(e) => handleOpenMenu(e, folder)}
                        className="w-8 h-8 rounded-lg inline-flex items-center justify-center cursor-pointer transition-all border"
                        style={{
                          backgroundColor: isMenuOpen ? "var(--bg-input)" : "transparent",
                          borderColor: isMenuOpen ? "var(--border-color)" : "transparent",
                          color: isMenuOpen ? "var(--text-primary)" : "var(--text-secondary)"
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = "var(--bg-input, rgba(255, 255, 255, 0.08))";
                          e.currentTarget.style.color = "var(--text-primary)";
                        }}
                        onMouseLeave={(e) => {
                          if (!isMenuOpen) {
                            e.currentTarget.style.backgroundColor = "transparent";
                            e.currentTarget.style.color = "var(--text-secondary)";
                          }
                        }}
                        title="Actions"
                      >
                        <MoreVertical size={16} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Floating Action Menu rendered in Portal to avoid ANY overflow clipping */}
      {activeMenuId && menuPosition && activeFolder && createPortal(
        <>
          {/* Transparent Backdrop to close on outside click */}
          <div
            className="fixed inset-0 z-[9998]"
            onClick={() => {
              setActiveMenuId(null);
              setMenuPosition(null);
              setActiveFolder(null);
            }}
          />

          <div
            className="fixed rounded-xl border py-1.5 z-[9999] animate-fadeIn text-left shadow-2xl"
            style={{
              top: `${menuPosition.top}px`,
              right: `${menuPosition.right}px`,
              backgroundColor: "var(--bg-card, #111111)",
              borderColor: "var(--border-color, #333333)",
              boxShadow: "0 14px 35px rgba(0, 0, 0, 0.75), 0 0 0 1px var(--border-color, #333333)",
              minWidth: "195px"
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => {
                setActiveMenuId(null);
                setMenuPosition(null);
                onNavigateFolder(activeFolder._id);
              }}
              className="w-full text-xs font-medium flex items-center gap-2.5 border-none bg-transparent cursor-pointer text-left transition-colors"
              style={{
                padding: "8px 12px",
                borderRadius: "7px",
                color: "var(--text-primary)",
                margin: "1px 0"
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "var(--bg-input, rgba(255, 255, 255, 0.08))")}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
            >
              <Folder size={14} style={{ color: "#f59e0b" }} />
              <span>Open Folder</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveMenuId(null);
                setMenuPosition(null);
                onEditFolder(activeFolder);
              }}
              className="w-full text-xs font-medium flex items-center gap-2.5 border-none bg-transparent cursor-pointer text-left transition-colors"
              style={{
                padding: "8px 12px",
                borderRadius: "7px",
                color: "var(--text-primary)",
                margin: "1px 0"
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "var(--bg-input, rgba(255, 255, 255, 0.08))")}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
            >
              <Edit2 size={14} style={{ color: "#8b5cf6" }} />
              <span>Edit Folder / Course</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveMenuId(null);
                setMenuPosition(null);
                onMoveFolder(activeFolder._id);
              }}
              className="w-full text-xs font-medium flex items-center gap-2.5 border-none bg-transparent cursor-pointer text-left transition-colors"
              style={{
                padding: "8px 12px",
                borderRadius: "7px",
                color: "var(--text-primary)",
                margin: "1px 0"
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "var(--bg-input, rgba(255, 255, 255, 0.08))")}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
            >
              <FolderInput size={14} style={{ color: "#f59e0b" }} />
              <span>Move Folder</span>
            </button>

            {onCloneFolder && (
              <button
                type="button"
                onClick={() => {
                  setActiveMenuId(null);
                  setMenuPosition(null);
                  onCloneFolder(activeFolder);
                }}
                className="w-full text-xs font-medium flex items-center gap-2.5 border-none bg-transparent cursor-pointer text-left transition-colors"
                style={{
                  padding: "8px 12px",
                  borderRadius: "7px",
                  color: "var(--text-primary)",
                  margin: "1px 0"
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "var(--bg-input, rgba(255, 255, 255, 0.08))")}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
              >
                <Copy size={14} style={{ color: "#10b981" }} />
                <span>Clone Tree</span>
              </button>
            )}

            {onViewAnalytics && (
              <button
                type="button"
                onClick={() => {
                  setActiveMenuId(null);
                  setMenuPosition(null);
                  onViewAnalytics(activeFolder);
                }}
                className="w-full text-xs font-medium flex items-center gap-2.5 border-none bg-transparent cursor-pointer text-left transition-colors"
                style={{
                  padding: "8px 12px",
                  borderRadius: "7px",
                  color: "var(--text-primary)",
                  margin: "1px 0"
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "var(--bg-input, rgba(255, 255, 255, 0.08))")}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
              >
                <BarChart3 size={14} style={{ color: "#06b6d4" }} />
                <span>View Analytics</span>
              </button>
            )}

            {onExportFolder && (
              <button
                type="button"
                onClick={() => {
                  setActiveMenuId(null);
                  setMenuPosition(null);
                  onExportFolder(activeFolder);
                }}
                className="w-full text-xs font-medium flex items-center gap-2.5 border-none bg-transparent cursor-pointer text-left transition-colors"
                style={{
                  padding: "8px 12px",
                  borderRadius: "7px",
                  color: "var(--text-primary)",
                  margin: "1px 0"
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "var(--bg-input, rgba(255, 255, 255, 0.08))")}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
              >
                <Download size={14} style={{ color: "#3b82f6" }} />
                <span>Export Course JSON</span>
              </button>
            )}

            {onTogglePublish && (
              <button
                type="button"
                onClick={() => {
                  setActiveMenuId(null);
                  setMenuPosition(null);
                  onTogglePublish(activeFolder._id, !activeFolder.isPublished);
                }}
                className="w-full text-xs font-medium flex items-center gap-2.5 border-none bg-transparent cursor-pointer text-left transition-colors"
                style={{
                  padding: "8px 12px",
                  borderRadius: "7px",
                  color: "var(--text-primary)",
                  margin: "1px 0"
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "var(--bg-input, rgba(255, 255, 255, 0.08))")}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
              >
                {activeFolder.isPublished ? (
                  <EyeOff size={14} style={{ color: "#f59e0b" }} />
                ) : (
                  <CheckCircle2 size={14} style={{ color: "#10b981" }} />
                )}
                <span>{activeFolder.isPublished ? "Unpublish Folder" : "Publish Folder"}</span>
              </button>
            )}

            <div style={{ height: "1px", margin: "4px 8px", backgroundColor: "var(--border-color, #333333)" }} />

            <button
              type="button"
              onClick={() => {
                setActiveMenuId(null);
                setMenuPosition(null);
                onDeleteFolder(activeFolder);
              }}
              className="w-full text-xs font-medium flex items-center gap-2.5 border-none bg-transparent cursor-pointer text-left transition-colors"
              style={{
                padding: "8px 12px",
                borderRadius: "7px",
                color: "#ef4444",
                margin: "1px 0"
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "rgba(239, 68, 68, 0.12)")}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
            >
              <Trash2 size={14} />
              <span>Delete Folder</span>
            </button>
          </div>
        </>,
        document.body
      )}
    </div>
  );
}
