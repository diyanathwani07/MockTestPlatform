import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  Folder,
  HelpCircle,
  MoreVertical,
  Edit2,
  Edit3,
  FolderInput,
  Copy,
  Trash2,
  GripVertical,
  CheckCircle2,
  EyeOff,
  BarChart3,
  Download,
  BookOpen,
  FileText,
  Share2
} from "lucide-react";

export default function QuizTableView({
  folders = [],
  quizzes = [],
  currentFolderName = "Home",
  onNavigateFolder,
  onEditFolder,
  onMoveFolder,
  onDeleteFolder,
  onEditQuiz,
  onManageQuestions,
  onMoveQuiz,
  onDuplicateQuiz,
  onDeleteQuiz,
  onReorderItems,
  onTogglePublish,
  onCloneFolder,
  onViewAnalytics,
  onExportFolder,
  onShareQuiz
}) {
  const [activeMenuId, setActiveMenuId] = useState(null);
  const [menuPosition, setMenuPosition] = useState(null);
  const [activeItem, setActiveItem] = useState(null);
  const [draggedIndex, setDraggedIndex] = useState(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);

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

  // Combine items for unified table
  const allItems = [
    ...folders.map((f) => ({ ...f, itemType: "folder" })),
    ...quizzes.map((q) => ({ ...q, itemType: "quiz" }))
  ];

  if (allItems.length === 0) {
    return (
      <div
        className="rounded-2xl border p-12 text-center"
        style={{ backgroundColor: "var(--bg-card)", borderColor: "var(--border-color)" }}
      >
        <Folder size={40} className="mx-auto mb-3" style={{ color: "var(--text-muted)" }} />
        <p className="text-sm font-semibold m-0" style={{ color: "var(--text-primary)" }}>
          No items in this directory
        </p>
        <p className="text-xs mt-1" style={{ color: "var(--text-secondary)" }}>
          Use the buttons above to create folders or exams
        </p>
      </div>
    );
  }

  // Drag and drop handlers
  const handleDragStart = (e, index, item) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = "move";
    if (item) {
      const payload = JSON.stringify({ id: item._id, type: item.itemType });
      e.dataTransfer.setData("text/plain", payload);
      e.dataTransfer.setData("application/json", payload);
    }
  };

  const handleDragOver = (e, index) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;
    setDragOverIndex(index);
  };

  const handleDragLeave = () => {
    setDragOverIndex(null);
  };

  const handleDrop = (e, targetIndex) => {
    e.preventDefault();
    setDragOverIndex(null);
    if (draggedIndex === null || draggedIndex === targetIndex) return;

    const updated = [...allItems];
    const [moved] = updated.splice(draggedIndex, 1);
    updated.splice(targetIndex, 0, moved);
    setDraggedIndex(null);

    if (onReorderItems) {
      onReorderItems(updated);
    }
  };

  const handleOpenMenu = (e, item) => {
    e.stopPropagation();
    if (activeMenuId === item._id) {
      setActiveMenuId(null);
      setMenuPosition(null);
      setActiveItem(null);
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
    setActiveMenuId(item._id);
    setActiveItem(item);
  };

  return (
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
              {/* 1. S. NO. */}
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
            {allItems.map((item, index) => {
              const isFolder = item.itemType === "folder";
              const isMenuOpen = activeMenuId === item._id;
              const isPublished = isFolder
                ? item.isPublished !== false
                : item.status === "Published" || item.published;
              const isDragOver = dragOverIndex === index;
              const priceDisplay = item.price && Number(item.price) > 0 ? `₹${item.price}` : "Free";
              const categoryDisplay =
                item.examSeriesId?.title ||
                item.category ||
                (isFolder ? "General Studies" : item.subject || "General");

              return (
                <tr
                  key={item._id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, index, item)}
                  onDragOver={(e) => handleDragOver(e, index)}
                  onDragLeave={handleDragLeave}
                  onDrop={(e) => handleDrop(e, index)}
                  className="transition-colors group"
                  style={{
                    borderBottom: "1px solid var(--border-color)",
                    backgroundColor: isDragOver
                      ? "rgba(245, 158, 11, 0.14)"
                      : isMenuOpen
                        ? "var(--bg-input)"
                        : "transparent"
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
                  {/* 1. S. NO. */}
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
                        className="cursor-grab active:cursor-grabbing text-gray-400 hover:text-primary transition-colors"
                        title="Drag to reshuffle"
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
                      cursor: isFolder ? "pointer" : "default"
                    }}
                    onClick={() => {
                      if (isFolder && onNavigateFolder) {
                        onNavigateFolder(item._id);
                      }
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border"
                        style={{
                          backgroundColor: "var(--bg-input)",
                          borderColor: "var(--border-color)",
                          color: isFolder ? "#f59e0b" : "#8b5cf6"
                        }}
                      >
                        {isFolder ? <Folder size={18} /> : <BookOpen size={18} />}
                      </div>

                      <div>
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`text-sm font-bold transition-colors ${isFolder ? "group-hover:text-primary" : ""
                              }`}
                            style={{ color: "var(--text-primary)", lineHeight: 1.35 }}
                          >
                            {item.title}
                          </span>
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
                      color: item.price && Number(item.price) > 0 ? "var(--text-primary)" : "#10b981",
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
                      {isFolder ? (
                        <>
                          <FileText size={12} style={{ color: "#f59e0b" }} />
                          <span>{item.quizCount || 0} Quiz{item.quizCount !== 1 ? "zes" : ""}</span>
                        </>
                      ) : (
                        <>
                          <HelpCircle size={12} style={{ color: "#06b6d4" }} />
                          <span>{item.questionCount || 0} Questions</span>
                        </>
                      )}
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
                      onClick={(e) => handleOpenMenu(e, item)}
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

      {/* Floating Action Menu rendered in Portal to prevent clipping */}
      {activeMenuId && menuPosition && activeItem && createPortal(
        <>
          <div
            className="fixed inset-0 z-[9998]"
            onClick={() => {
              setActiveMenuId(null);
              setMenuPosition(null);
              setActiveItem(null);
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
            {activeItem.itemType === "folder" ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setActiveMenuId(null);
                    setMenuPosition(null);
                    onNavigateFolder && onNavigateFolder(activeItem._id);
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
                    onEditFolder && onEditFolder(activeItem);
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
                  <span>Edit Folder</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveMenuId(null);
                    setMenuPosition(null);
                    onMoveFolder && onMoveFolder(activeItem._id);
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
                      onCloneFolder(activeItem);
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
                      onViewAnalytics(activeItem);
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
                      onExportFolder(activeItem);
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

                <div style={{ height: "1px", margin: "4px 8px", backgroundColor: "var(--border-color, #333333)" }} />

                <button
                  type="button"
                  onClick={() => {
                    setActiveMenuId(null);
                    setMenuPosition(null);
                    onDeleteFolder && onDeleteFolder(activeItem);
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
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setActiveMenuId(null);
                    setMenuPosition(null);
                    onEditQuiz && onEditQuiz(activeItem._id);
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
                  <Edit3 size={14} style={{ color: "#8b5cf6" }} />
                  <span>Edit Quiz</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveMenuId(null);
                    setMenuPosition(null);
                    onManageQuestions && onManageQuestions(activeItem._id);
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
                  <HelpCircle size={14} style={{ color: "#06b6d4" }} />
                  <span>Manage Questions</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveMenuId(null);
                    setMenuPosition(null);
                    onMoveQuiz && onMoveQuiz(activeItem._id);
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
                  <span>Move to Folder</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveMenuId(null);
                    setMenuPosition(null);
                    onDuplicateQuiz && onDuplicateQuiz(activeItem);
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
                  <span>Duplicate</span>
                </button>

                {onShareQuiz &&
                  !activeItem.isDeleted &&
                  (activeItem.status === "Published" || activeItem.published) &&
                  (!activeItem.scheduledDate || new Date(activeItem.scheduledDate).getTime() <= Date.now()) &&
                  (!activeItem.unpublishDate || new Date(activeItem.unpublishDate).getTime() > Date.now()) && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveMenuId(null);
                        setMenuPosition(null);
                        onShareQuiz(activeItem);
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
                      <Share2 size={14} style={{ color: "#8b5cf6" }} />
                      <span>Share Test</span>
                    </button>
                  )}

                <div style={{ height: "1px", margin: "4px 8px", backgroundColor: "var(--border-color, #333333)" }} />

                <button
                  type="button"
                  onClick={() => {
                    setActiveMenuId(null);
                    setMenuPosition(null);
                    onDeleteQuiz && onDeleteQuiz(activeItem);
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
                  <span>Delete Quiz</span>
                </button>
              </>
            )}
          </div>
        </>,
        document.body
      )}
    </div>
  );
}
