import React, { useState } from "react";
import {
  HelpCircle,
  Clock,
  MoreVertical,
  MoreHorizontal,
  Edit3,
  FolderInput,
  Copy,
  Trash2,
  ListChecks,
  CheckCircle2,
  AlertCircle,
  EyeOff,
  FileText,
  BookOpen,
  Sparkles,
  Award,
  Calendar,
  Share2
} from "lucide-react";

export default function QuizCardsGrid({
  quizzes = [],
  onEditQuiz,
  onManageQuestions,
  onMoveQuiz,
  onDuplicateQuiz,
  onDeleteQuiz,
  onTogglePublish,
  onShareQuiz
}) {
  const [activeMenuId, setActiveMenuId] = useState(null);

  if (!quizzes || quizzes.length === 0) return null;

  const formatDuration = (val, sections) => {
    if (!val && val !== 0) return "Untimed";
    const num = Number(val);
    if (isNaN(num) || num <= 0) return "Untimed";
    const isSeconds = (sections && sections.length > 0) || num >= 300;
    const mins = isSeconds ? Math.round(num / 60) : Math.round(num);
    if (mins <= 0) return "< 1m";
    if (mins < 60) return `${mins}m`;
    const h = Math.floor(mins / 60);
    const remM = mins % 60;
    return remM > 0 ? `${h}h ${remM}m` : `${h}h`;
  };

  const formatValidity = (quiz) => {
    if (quiz.validityDate) {
      try {
        const d = new Date(quiz.validityDate);
        return d.toLocaleDateString("en-GB"); // DD/MM/YYYY
      } catch {
        // fallback
      }
    }
    return "30/06/2027";
  };

  const getQuestionCount = (quiz) => {
    if (typeof quiz.questionCount === "number" && quiz.questionCount > 0) return quiz.questionCount;
    let count = 0;
    if (Array.isArray(quiz.questions)) count += quiz.questions.length;
    if (Array.isArray(quiz.sections)) {
      quiz.sections.forEach(sec => {
        if (Array.isArray(sec.questions)) count += sec.questions.length;
        if (sec.sectionId && Array.isArray(sec.sectionId.questions)) count += sec.sectionId.questions.length;
        if (sec.subsections) {
          count += (sec.subsections.easy?.length || 0) + (sec.subsections.medium?.length || 0) + (sec.subsections.hard?.length || 0);
        }
        if (sec.sectionId?.subsections) {
          count += (sec.sectionId.subsections.easy?.length || 0) + (sec.sectionId.subsections.medium?.length || 0) + (sec.sectionId.subsections.hard?.length || 0);
        }
      });
    }
    return count || quiz.totalQuestions || 0;
  };

  return (
    <div>
      {/* Section Header with generous top breathing room */}
      <div className="mt-8 mb-5 px-1" style={{ display: "flex", alignItems: "center", gap: "8px" }}>
        <ListChecks size={16} style={{ color: "#6E3FF3" }} />
        <h3 style={{ margin: 0, fontSize: "13px", fontWeight: "700", textTransform: "uppercase", letterSpacing: "0.5px", color: "var(--text-primary)" }}>
          Quizzes & Tests
        </h3>
        <span style={{ fontSize: "11px", fontWeight: "700", padding: "2px 8px", borderRadius: "10px", backgroundColor: "var(--bg-input)", border: "1px solid var(--border-color)", color: "var(--text-secondary)" }}>
          {quizzes.length}
        </span>
      </div>

      {/* Grid of Cards - Styled matching Image 2 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-5">
        {quizzes.map((quiz) => {
          const isMenuOpen = activeMenuId === quiz._id;
          const isPublished = quiz.status === "Published" || quiz.published;
          const nowTs = Date.now();
          const isShareEligible =
            isPublished &&
            !quiz.isDeleted &&
            (!quiz.scheduledDate || new Date(quiz.scheduledDate).getTime() <= nowTs) &&
            (!quiz.unpublishDate || new Date(quiz.unpublishDate).getTime() > nowTs);
          const isPaid = Boolean(quiz.isPaid) && Number(quiz.price) > 0;
          const price = Number(quiz.price) || 0;
          const mrp = Number(quiz.mrp) || Math.round(price > 0 ? price * 1.5 : 999);
          const discountPercent = mrp > price && price > 0 ? Math.round(((mrp - price) / mrp) * 100) : 0;

          return (
            <div
              key={quiz._id}
              draggable
              onDragStart={(e) => {
                e.dataTransfer.effectAllowed = "move";
                const payload = JSON.stringify({ id: quiz._id, type: "quiz" });
                e.dataTransfer.setData("text/plain", payload);
                e.dataTransfer.setData("application/json", payload);
              }}
              className="group rounded-2xl border transition-all duration-200 flex flex-col overflow-hidden"
              style={{
                backgroundColor: "var(--bg-card)",
                borderColor: "var(--border-color)",
                boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
                position: "relative",
                zIndex: isMenuOpen ? 45 : 1
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = "rgba(110, 63, 243, 0.4)";
                e.currentTarget.style.transform = "translateY(-2px)";
                e.currentTarget.style.boxShadow = "0 8px 24px rgba(110, 63, 243, 0.12)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = "var(--border-color)";
                e.currentTarget.style.transform = "none";
                e.currentTarget.style.boxShadow = "0 2px 8px rgba(0,0,0,0.04)";
              }}
            >
              {/* Thumbnail / Header Banner - 16:9 proportion matching Image 2 */}
              <div
                style={{
                  height: "155px",
                  width: "100%",
                  position: "relative",
                  borderBottom: "1px solid var(--border-color)",
                  backgroundColor: "var(--bg-input)"
                }}
              >
                {/* Clipped thumbnail/gradient background */}
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    overflow: "hidden",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center"
                  }}
                >
                  {quiz.thumbnail ? (
                    <img
                      src={quiz.thumbnail}
                      alt={quiz.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 pointer-events-none"
                      onError={(e) => {
                        e.target.style.display = "none";
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: "100%",
                        height: "100%",
                        background: "linear-gradient(135deg, rgba(110, 63, 243, 0.25) 0%, rgba(20, 16, 45, 0.95) 100%)",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "8px",
                        position: "relative",
                        overflow: "hidden"
                      }}
                    >
                      <span
                        style={{
                          position: "absolute",
                          right: "-12px",
                          bottom: "-10px",
                          fontSize: "64px",
                          fontWeight: "900",
                          color: "rgba(255, 255, 255, 0.03)",
                          userSelect: "none",
                          pointerEvents: "none",
                          textTransform: "uppercase"
                        }}
                      >
                        EXAM
                      </span>

                      <div
                        style={{
                          width: "48px",
                          height: "48px",
                          borderRadius: "14px",
                          backgroundColor: "rgba(110, 63, 243, 0.2)",
                          border: "1px solid rgba(110, 63, 243, 0.35)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          color: "#a78bfa",
                          boxShadow: "0 4px 12px rgba(110, 63, 243, 0.2)"
                        }}
                      >
                        <BookOpen size={24} />
                      </div>

                      <span
                        style={{
                          fontSize: "11px",
                          fontWeight: "700",
                          textTransform: "uppercase",
                          letterSpacing: "0.5px",
                          color: "rgba(255, 255, 255, 0.7)"
                        }}
                      >
                        {quiz.subject || "Practice Exam"}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Card Body - Matching Image 2 */}
              <div
                style={{
                  padding: "14px 16px",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  flex: 1,
                  boxSizing: "border-box"
                }}
              >
                <div>
                  {/* Title */}
                  <h4
                    className="text-sm font-bold group-hover:text-primary transition-colors line-clamp-2 m-0 mb-2"
                    style={{
                      color: "var(--text-primary)",
                      fontSize: "13.5px",
                      lineHeight: "1.35",
                      minHeight: "36px"
                    }}
                    title={quiz.title}
                  >
                    {quiz.title}
                  </h4>

                  {/* Price & Discount Line (Image 2 style) */}
                  <div style={{ display: "flex", alignItems: "baseline", gap: "6px", marginBottom: "6px", flexWrap: "wrap" }}>
                    {isPaid ? (
                      <>
                        <span style={{ fontSize: "13.5px", fontWeight: "800", color: "var(--text-primary)" }}>
                          Rs. {price}/-
                        </span>
                        <span style={{ fontSize: "11px", textDecoration: "line-through", color: "var(--text-muted)" }}>
                          {mrp}
                        </span>
                        {discountPercent > 0 && (
                          <span style={{ fontSize: "11px", fontWeight: "700", color: "#10b981" }}>
                            {discountPercent}% Off
                          </span>
                        )}
                      </>
                    ) : (
                      <>
                        <span style={{ fontSize: "13.5px", fontWeight: "800", color: "#10b981" }}>
                          Free
                        </span>
                        <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                          Rs. 0/-
                        </span>
                      </>
                    )}
                  </div>

                  {/* Validity Line (Image 2 style) */}
                  <div style={{ fontSize: "11px", color: "var(--text-secondary)", marginBottom: "12px", display: "flex", alignItems: "center", gap: "5px", flexWrap: "wrap" }}>
                    <span>Validity : {formatValidity(quiz)}</span>
                    <span style={{ color: "var(--border-color)" }}>•</span>
                    <span style={{ color: "var(--text-primary)", fontWeight: "600" }}>{getQuestionCount(quiz)} Questions</span>
                    <span style={{ color: "var(--border-color)" }}>•</span>
                    <span>{formatDuration(quiz.duration, quiz.sections)}</span>
                  </div>
                </div>

                {/* Footer Bar: Badges + 3-Dot Actions Button (Image 2 style) */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    paddingTop: "10px",
                    borderTop: "1px solid var(--border-color)",
                    position: "relative"
                  }}
                >
                  {/* Badges on left */}
                  <div style={{ display: "flex", alignItems: "center", gap: "5px", flexWrap: "wrap" }}>
                    <span
                      style={{
                        fontSize: "10.5px",
                        fontWeight: "700",
                        padding: "2px 7px",
                        borderRadius: "5px",
                        backgroundColor: "rgba(110, 63, 243, 0.12)",
                        color: "var(--violet, #8b5cf6)",
                        border: "1px solid rgba(110, 63, 243, 0.25)"
                      }}
                    >
                      course
                    </span>

                    {quiz.isFeatured && (
                      <span
                        style={{
                          fontSize: "10.5px",
                          fontWeight: "700",
                          padding: "2px 7px",
                          borderRadius: "5px",
                          backgroundColor: "rgba(245, 158, 11, 0.12)",
                          color: "#f59e0b",
                          border: "1px solid rgba(245, 158, 11, 0.25)"
                        }}
                      >
                        featured
                      </span>
                    )}

                    <span
                      style={{
                        fontSize: "10.5px",
                        fontWeight: "700",
                        padding: "2px 7px",
                        borderRadius: "5px",
                        backgroundColor: isPublished ? "rgba(16, 185, 129, 0.12)" : "rgba(245, 158, 11, 0.12)",
                        color: isPublished ? "#10b981" : "#f59e0b",
                        border: isPublished ? "1px solid rgba(16, 185, 129, 0.3)" : "1px solid rgba(245, 158, 11, 0.3)"
                      }}
                    >
                      {isPublished ? "Published" : "Draft"}
                    </span>
                  </div>

                  {/* High-Contrast 3-Dot Action Button on right */}
                  <div onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => setActiveMenuId(isMenuOpen ? null : quiz._id)}
                      className="w-8 h-8 rounded-lg border flex items-center justify-center transition-all cursor-pointer shadow-xs"
                      style={{
                        backgroundColor: isMenuOpen ? "rgba(255, 255, 255, 0.2)" : "rgba(255, 255, 255, 0.1)",
                        borderColor: isMenuOpen ? "#ffffff" : "rgba(255, 255, 255, 0.3)",
                        color: "#ffffff"
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = "rgba(255, 255, 255, 0.22)";
                        e.currentTarget.style.borderColor = "#ffffff";
                      }}
                      onMouseLeave={(e) => {
                        if (!isMenuOpen) {
                          e.currentTarget.style.backgroundColor = "rgba(255, 255, 255, 0.1)";
                          e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.3)";
                        }
                      }}
                      title="Quiz actions"
                    >
                      <MoreHorizontal size={17} style={{ color: "#ffffff", strokeWidth: 2.6 }} />
                    </button>

                    {/* Dropdown Menu */}
                    {isMenuOpen && (
                      <div
                        className="absolute right-0 bottom-full mb-1.5 w-48 rounded-xl border py-1.5 z-50 animate-fadeIn"
                        style={{
                          backgroundColor: "var(--bg-card, #111111)",
                          borderColor: "var(--border-color, #333333)",
                          boxShadow: "0 14px 35px rgba(0, 0, 0, 0.55), 0 0 0 1px var(--border-color, #333333)",
                          backdropFilter: "blur(12px)",
                          minWidth: "190px"
                        }}
                        onMouseLeave={() => setActiveMenuId(null)}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setActiveMenuId(null);
                            onEditQuiz(quiz._id);
                          }}
                          className="w-full text-xs font-medium flex items-center gap-2.5 border-none bg-transparent cursor-pointer text-left transition-colors"
                          style={{
                            padding: "8px 12px",
                            borderRadius: "7px",
                            color: "var(--text-primary)",
                            margin: "1px 0"
                          }}
                          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = "var(--bg-input, rgba(255, 255, 255, 0.08))"}
                          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = "transparent"}
                        >
                          <Edit3 size={14} style={{ color: "#8b5cf6" }} />
                          <span>Edit Quiz</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setActiveMenuId(null);
                            onManageQuestions(quiz._id);
                          }}
                          className="w-full text-xs font-medium flex items-center gap-2.5 border-none bg-transparent cursor-pointer text-left transition-colors"
                          style={{
                            padding: "8px 12px",
                            borderRadius: "7px",
                            color: "var(--text-primary)",
                            margin: "1px 0"
                          }}
                          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = "var(--bg-input, rgba(255, 255, 255, 0.08))"}
                          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = "transparent"}
                        >
                          <HelpCircle size={14} style={{ color: "#06b6d4" }} />
                          <span>Manage Questions</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setActiveMenuId(null);
                            onMoveQuiz(quiz._id);
                          }}
                          className="w-full text-xs font-medium flex items-center gap-2.5 border-none bg-transparent cursor-pointer text-left transition-colors"
                          style={{
                            padding: "8px 12px",
                            borderRadius: "7px",
                            color: "var(--text-primary)",
                            margin: "1px 0"
                          }}
                          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = "var(--bg-input, rgba(255, 255, 255, 0.08))"}
                          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = "transparent"}
                        >
                          <FolderInput size={14} style={{ color: "#f59e0b" }} />
                          <span>Move to Folder</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setActiveMenuId(null);
                            onDuplicateQuiz(quiz);
                          }}
                          className="w-full text-xs font-medium flex items-center gap-2.5 border-none bg-transparent cursor-pointer text-left transition-colors"
                          style={{
                            padding: "8px 12px",
                            borderRadius: "7px",
                            color: "var(--text-primary)",
                            margin: "1px 0"
                          }}
                          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = "var(--bg-input, rgba(255, 255, 255, 0.08))"}
                          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = "transparent"}
                        >
                          <Copy size={14} style={{ color: "#10b981" }} />
                          <span>Duplicate</span>
                        </button>

                        {isShareEligible && onShareQuiz && (
                          <button
                            type="button"
                            onClick={() => {
                              setActiveMenuId(null);
                              onShareQuiz(quiz);
                            }}
                            className="w-full text-xs font-medium flex items-center gap-2.5 border-none bg-transparent cursor-pointer text-left transition-colors"
                            style={{
                              padding: "8px 12px",
                              borderRadius: "7px",
                              color: "var(--text-primary)",
                              margin: "1px 0"
                            }}
                            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = "var(--bg-input, rgba(255, 255, 255, 0.08))"}
                            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = "transparent"}
                          >
                            <Share2 size={14} style={{ color: "#8b5cf6" }} />
                            <span>Share Test</span>
                          </button>
                        )}

                        {onTogglePublish && (
                          <button
                            type="button"
                            onClick={() => {
                              setActiveMenuId(null);
                              onTogglePublish(quiz._id, !isPublished);
                            }}
                            className="w-full text-xs font-medium flex items-center gap-2.5 border-none bg-transparent cursor-pointer text-left transition-colors"
                            style={{
                              padding: "8px 12px",
                              borderRadius: "7px",
                              color: "var(--text-primary)",
                              margin: "1px 0"
                            }}
                            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = "var(--bg-input, rgba(255, 255, 255, 0.08))"}
                            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = "transparent"}
                          >
                            {isPublished ? (
                              <EyeOff size={14} style={{ color: "#f59e0b" }} />
                            ) : (
                              <CheckCircle2 size={14} style={{ color: "#10b981" }} />
                            )}
                            <span>{isPublished ? "Unpublish" : "Publish"}</span>
                          </button>
                        )}

                        <div style={{ height: "1px", margin: "4px 8px", backgroundColor: "var(--border-color, #333333)" }} />

                        <button
                          type="button"
                          onClick={() => {
                            setActiveMenuId(null);
                            onDeleteQuiz(quiz);
                          }}
                          className="w-full text-xs font-medium flex items-center gap-2.5 border-none bg-transparent cursor-pointer text-left transition-colors"
                          style={{
                            padding: "8px 12px",
                            borderRadius: "7px",
                            color: "#ef4444",
                            margin: "1px 0"
                          }}
                          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = "rgba(239, 68, 68, 0.12)"}
                          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = "transparent"}
                        >
                          <Trash2 size={14} />
                          <span>Delete Quiz</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
