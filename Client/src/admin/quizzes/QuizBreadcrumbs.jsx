import React, { useState } from "react";
import { Home, ChevronRight, Folder, FolderOpen } from "lucide-react";

export default function QuizBreadcrumbs({
  breadcrumbs = [],
  onNavigate,
  onDropOnBreadcrumb
}) {
  const [dragOverCrumbId, setDragOverCrumbId] = useState(null);

  const handleDragOver = (e, crumbId) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDragOverCrumbId(crumbId);
  };

  const handleDragLeave = () => {
    setDragOverCrumbId(null);
  };

  const handleDrop = (e, crumbId) => {
    e.preventDefault();
    setDragOverCrumbId(null);

    const data =
      e.dataTransfer.getData("text/plain") ||
      e.dataTransfer.getData("application/json") ||
      e.dataTransfer.getData("text");
    if (!data) return;

    try {
      const item = JSON.parse(data);
      if (item.id && onDropOnBreadcrumb) {
        onDropOnBreadcrumb(item.id, item.type, crumbId);
      }
    } catch (err) {
      console.error("Error parsing dropped breadcrumb data:", err);
    }
  };

  const isAtRoot = !breadcrumbs || breadcrumbs.length <= 1;

  if (isAtRoot) {
    const isRootDragOver = dragOverCrumbId === "root";
    return (
      <nav className="flex items-center" aria-label="Breadcrumb">
        <button
          type="button"
          onClick={() => onNavigate(null)}
          onDragOver={(e) => handleDragOver(e, "root")}
          onDragLeave={handleDragLeave}
          onDrop={(e) => handleDrop(e, null)}
          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl font-bold text-xs transition-all cursor-pointer border ${
            isRootDragOver ? "ring-2 ring-primary scale-105" : "hover:bg-white/5"
          }`}
          style={{
            backgroundColor: isRootDragOver ? "rgba(110, 63, 243, 0.15)" : "transparent",
            color: "var(--text-primary)",
            borderColor: isRootDragOver ? "#6E3FF3" : "transparent"
          }}
          title="Root directory (Home)"
        >
          <div
            className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0"
            style={{ backgroundColor: "rgba(110, 63, 243, 0.14)", color: "#8b5cf6" }}
          >
            <Home size={14} />
          </div>
          <span className="text-sm font-bold tracking-tight" style={{ color: "var(--text-primary)" }}>
            Home
          </span>
          {isRootDragOver && (
            <span
              style={{
                fontSize: "10px",
                backgroundColor: "#6E3FF3",
                color: "#ffffff",
                padding: "2px 7px",
                borderRadius: "5px",
                fontWeight: "700"
              }}
            >
              Drop to Move
            </span>
          )}
        </button>
      </nav>
    );
  }

  return (
    <nav className="flex items-center gap-1.5 text-xs py-0.5 overflow-x-auto scrollbar-none" aria-label="Breadcrumb">
      {breadcrumbs.map((crumb, index) => {
        const isLast = index === breadcrumbs.length - 1;
        const isFirst = index === 0;
        const crumbKey = crumb._id || "root";
        const isDragOver = dragOverCrumbId === crumbKey;

        return (
          <React.Fragment key={crumbKey}>
            {index > 0 && (
              <ChevronRight size={13} className="text-gray-400 shrink-0 opacity-50" />
            )}

            {isLast ? (
              <span
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl font-bold border shrink-0 max-w-[220px]"
                style={{
                  backgroundColor: "var(--bg-input)",
                  color: "var(--text-primary)",
                  borderColor: "var(--border-color)",
                  boxShadow: "0 1px 3px rgba(0,0,0,0.04)"
                }}
                title={crumb.title}
              >
                {!isFirst ? (
                  <FolderOpen size={14} style={{ color: "#f59e0b", flexShrink: 0 }} />
                ) : (
                  <Home size={14} style={{ color: "#8b5cf6", flexShrink: 0 }} />
                )}
                <span className="truncate text-xs font-bold">{crumb.title}</span>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate(crumb._id)}
                onDragOver={(e) => handleDragOver(e, crumbKey)}
                onDragLeave={handleDragLeave}
                onDrop={(e) => handleDrop(e, crumb._id)}
                className={`inline-flex items-center gap-1.5 font-medium transition-all cursor-pointer border px-2.5 py-1.5 rounded-xl shrink-0 truncate max-w-[180px] ${
                  isDragOver
                    ? "ring-2 ring-primary scale-105 font-bold"
                    : "hover:bg-white/5"
                }`}
                style={{
                  backgroundColor: isDragOver ? "rgba(110, 63, 243, 0.15)" : "transparent",
                  color: "var(--text-secondary)",
                  borderColor: isDragOver ? "#6E3FF3" : "transparent"
                }}
                title={isDragOver ? `Drop to move into "${crumb.title}"` : `Navigate to ${crumb.title}`}
              >
                {isFirst ? (
                  <Home size={13} style={{ color: isDragOver ? "#6E3FF3" : "var(--text-muted)" }} />
                ) : (
                  <Folder size={13} style={{ color: isDragOver ? "#6E3FF3" : "#f59e0b" }} />
                )}
                <span className="truncate text-xs">{crumb.title}</span>
                {isDragOver && (
                  <span
                    style={{
                      fontSize: "9px",
                      backgroundColor: "#6E3FF3",
                      color: "#ffffff",
                      padding: "2px 5px",
                      borderRadius: "4px",
                      fontWeight: "700",
                      flexShrink: 0
                    }}
                  >
                    Drop
                  </span>
                )}
              </button>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
}
