import React, { useState, useEffect } from "react";
import { X, Share2, Copy, Check, ExternalLink, AlertCircle, ShieldCheck } from "lucide-react";

export default function ShareQuizModal({
  isOpen,
  onClose,
  title = "",
  shareUrl = "",
  loading = false,
  error = null,
}) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setCopied(false);
    }
  }, [isOpen, shareUrl]);

  if (!isOpen) return null;

  const handleCopy = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      const input = document.getElementById("share-quiz-url-input");
      if (input) {
        input.select();
        document.execCommand("copy");
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      }
    }
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
        backgroundColor: "rgba(0, 0, 0, 0.72)",
        backdropFilter: "blur(6px)",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: "480px",
          borderRadius: "18px",
          border: "1px solid var(--border-color, #2b2b36)",
          backgroundColor: "var(--bg-card, #16161d)",
          color: "var(--text-primary, #ffffff)",
          padding: "24px",
          boxShadow: "0 24px 60px rgba(0, 0, 0, 0.55)",
          display: "flex",
          flexDirection: "column",
          gap: "18px",
        }}
      >
        {/* Header */}
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "12px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                width: "40px",
                height: "40px",
                borderRadius: "12px",
                backgroundColor: "rgba(110, 63, 243, 0.16)",
                border: "1px solid rgba(110, 63, 243, 0.3)",
                color: "#8b5cf6",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <Share2 size={18} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "700", color: "var(--text-primary, #ffffff)" }}>
                Share Test Link
              </h3>
              <p style={{ margin: "2px 0 0", fontSize: "12.5px", color: "var(--text-secondary, #9ca3af)" }}>
                Share this direct link with students to open the test
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            style={{
              background: "transparent",
              border: "none",
              color: "var(--text-secondary, #9ca3af)",
              cursor: "pointer",
              padding: "6px",
              borderRadius: "8px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <X size={18} />
          </button>
        </div>

        {loading ? (
          <div style={{ padding: "28px 0", textAlign: "center", fontSize: "13.5px", color: "var(--text-secondary, #9ca3af)" }}>
            Validating published test link...
          </div>
        ) : error ? (
          <div
            style={{
              borderRadius: "12px",
              padding: "14px 16px",
              backgroundColor: "rgba(239, 68, 68, 0.12)",
              border: "1px solid rgba(239, 68, 68, 0.35)",
              color: "#ef4444",
              display: "flex",
              alignItems: "flex-start",
              gap: "10px",
              fontSize: "13px",
              lineHeight: "1.45",
            }}
          >
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: "1px" }} />
            <span>{error}</span>
          </div>
        ) : (
          <>
            {/* Test Title Box */}
            <div
              style={{
                borderRadius: "12px",
                padding: "12px 14px",
                backgroundColor: "var(--bg-input, rgba(255, 255, 255, 0.04))",
                border: "1px solid var(--border-color, #2b2b36)",
              }}
            >
              <div
                style={{
                  fontSize: "11px",
                  fontWeight: "700",
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                  color: "var(--text-secondary, #9ca3af)",
                  marginBottom: "4px",
                }}
              >
                Test Title
              </div>
              <div style={{ fontSize: "14px", fontWeight: "700", color: "var(--text-primary, #ffffff)" }}>
                {title}
              </div>
            </div>

            {/* URL Input + Open Button */}
            <div>
              <label
                htmlFor="share-quiz-url-input"
                style={{
                  display: "block",
                  fontSize: "11px",
                  fontWeight: "700",
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                  color: "var(--text-secondary, #9ca3af)",
                  marginBottom: "8px",
                }}
              >
                Direct Test URL
              </label>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <input
                  id="share-quiz-url-input"
                  type="text"
                  readOnly
                  value={shareUrl}
                  onClick={(e) => e.target.select()}
                  style={{
                    flex: 1,
                    minWidth: 0,
                    fontSize: "12.5px",
                    padding: "10px 12px",
                    borderRadius: "10px",
                    border: "1px solid var(--border-color, #2b2b36)",
                    backgroundColor: "var(--bg-input, rgba(255, 255, 255, 0.04))",
                    color: "var(--text-primary, #ffffff)",
                    outline: "none",
                  }}
                />
                <button
                  type="button"
                  onClick={() => window.open(shareUrl, "_blank", "noopener,noreferrer")}
                  title="Open test link in new tab"
                  style={{
                    padding: "10px 12px",
                    borderRadius: "10px",
                    border: "1px solid var(--border-color, #2b2b36)",
                    backgroundColor: "var(--bg-input, rgba(255, 255, 255, 0.04))",
                    color: "var(--text-secondary, #9ca3af)",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <ExternalLink size={16} />
                </button>
              </div>
            </div>

            {/* Primary Action */}
            <button
              type="button"
              onClick={handleCopy}
              style={{
                width: "100%",
                padding: "11px 16px",
                borderRadius: "11px",
                border: "none",
                backgroundColor: copied ? "#10b981" : "#6E3FF3",
                color: "#ffffff",
                fontSize: "13.5px",
                fontWeight: "600",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                transition: "background-color 0.2s ease",
              }}
            >
              {copied ? <Check size={16} /> : <Copy size={16} />}
              <span>{copied ? "Link Copied to Clipboard!" : "Copy Link"}</span>
            </button>

            {/* Security Note */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                fontSize: "12px",
                color: "var(--text-secondary, #9ca3af)",
              }}
            >
              <ShieldCheck size={15} style={{ color: "#10b981", flexShrink: 0 }} />
              <span>Login, schedule, and purchase eligibility checks remain enforced.</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
