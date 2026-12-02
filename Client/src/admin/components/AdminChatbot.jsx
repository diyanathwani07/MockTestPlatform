import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Bot, Send, X, MessageSquare } from "lucide-react";
import "../../css/admin/AdminChatbot.css";
import useDraggable from "../../hooks/useDraggable";

const AdminChatbot = () => {
  const [isOpen, setIsOpen] = useState(() => {
    return sessionStorage.getItem("adminChatOpen") === "true";
  });
  
  const [messages, setMessages] = useState(() => {
    const saved = sessionStorage.getItem("adminChatMessages");
    if (saved) return JSON.parse(saved);
    return [
      { sender: "bot", text: "Hello Admin! I'm your PrepMarks Assistant. Ask me about PrepMarks or tell me where you'd like to go (e.g., 'Where is Voice Settings?', 'Take me to quizzes', or 'What is PrepMarks?')." }
    ];
  });

  useEffect(() => {
    sessionStorage.setItem("adminChatOpen", isOpen);
  }, [isOpen]);

  useEffect(() => {
    sessionStorage.setItem("adminChatMessages", JSON.stringify(messages));
  }, [messages]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);
  const navigate = useNavigate();
  const { position, wasDragged, handlers } = useDraggable(
    30,
    typeof window !== "undefined" && window.innerWidth < 768 ? 16 : 30
  );

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);



  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMessage = input.trim();
    const newMessages = [...messages, { sender: "user", text: userMessage }];
    setMessages(newMessages);
    setInput("");
    setIsTyping(true);

    try {
      const token = localStorage.getItem("token");
      const res = await axios.post(
        `${import.meta.env.VITE_API_URL}/api/chat`,
        { messages: newMessages },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data.success) {
        const { text, navigateTo } = res.data.data;
        
        setMessages(prev => [...prev, { sender: "bot", text }]);
        
        if (navigateTo) {
          setTimeout(() => {
            navigate(navigateTo);
          }, 3500); // Increased delay so admin has time to read the message before jump
        }
      }
    } catch (error) {
      console.error("Admin Chat API Error:", error);
      const localAnswer = getAdminLocalFallback(userMessage);
      if (localAnswer) {
        setMessages(prev => [...prev, { sender: "bot", text: localAnswer.text }]);
        if (localAnswer.navigateTo) {
          setTimeout(() => {
            navigate(localAnswer.navigateTo);
          }, 2500);
        }
      } else {
        setMessages(prev => [
          ...prev, 
          { sender: "bot", text: "I'm having trouble connecting to the network right now. You can navigate directly using the left sidebar menu." }
        ]);
      }
    } finally {
      setIsTyping(false);
    }
  };

  const handleFabClick = () => {
    if (wasDragged.current) return;
    setIsOpen(!isOpen);
  };

  const isUpperHalf = position.bottom > window.innerHeight / 2;
  const isLeftHalf = position.right > window.innerWidth / 2;
  const isMobile = window.innerWidth <= 640;

  const windowStyle = {
    position: isMobile ? "fixed" : "absolute",
    zIndex: 9999,
    width: isMobile ? "calc(100vw - 32px)" : "350px",
    height: isMobile ? "420px" : "500px",
    maxHeight: isMobile ? "70vh" : "calc(100vh - 120px)",
    borderRadius: "20px",
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
    border: "1.5px solid var(--border-color, #E2E8F0)",
    boxShadow: "0 10px 40px rgba(0, 0, 0, 0.15)",
    
    // Dynamic Positioning
    bottom: isMobile ? "90px" : (isUpperHalf ? "auto" : "70px"),
    top: isMobile ? "auto" : (isUpperHalf ? "70px" : "auto"),
    right: isMobile ? "16px" : (isLeftHalf ? "auto" : "0"),
    left: isMobile ? "16px" : (isLeftHalf ? "0" : "auto"),
    transformOrigin: isMobile ? "bottom right" : `${isUpperHalf ? "top" : "bottom"} ${isLeftHalf ? "left" : "right"}`
  };

  return (
    <div className="admin-chatbot-container" style={{ bottom: position.bottom, right: position.right }}>
      {/* Circular Sidebar Button */}
      <div>
        <button 
          className={`acb-fab ${isOpen ? "open" : ""}`} 
          data-react-draggable="true"
          onClick={handleFabClick}
          title="AI Assistant"
          {...handlers}
          style={{ touchAction: 'none' }}
        >
          <Bot size={24} />
        </button>
      </div>

      {/* Chat Window */}
      {isOpen && (
        <div className="acb-window slide-up" style={windowStyle}>
          <div className="acb-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%" }}>
            <div className="acb-header-info">
              <div className="acb-avatar">
                <Bot size={20} />
              </div>
              <div>
                <h3>Admin Assistant</h3>
                <p>Online</p>
              </div>
            </div>
            <button 
              onClick={() => setIsOpen(false)}
              style={{ background: "transparent", border: "none", color: "var(--text-primary, #1a1a2e)", opacity: 0.8, cursor: "pointer", padding: "4px", display: "flex", alignItems: "center", justifyContent: "center" }}
              title="Close Chat"
            >
              <X size={18} />
            </button>
          </div>
          
          <div className="acb-messages">
            {messages.map((msg, idx) => (
              <div key={idx} className={`acb-bubble-wrapper ${msg.sender}`}>
                <div className={`acb-bubble ${msg.sender}`}>
                  {msg.text}
                </div>
              </div>
            ))}
            {isTyping && (
              <div className="acb-bubble-wrapper bot">
                <div className="acb-bubble bot typing">
                  <span></span><span></span><span></span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
          
          <form onSubmit={handleSend} className="acb-input-area">
            <input 
              type="text" 
              placeholder="e.g. 'Where is Voice Settings?', 'Take me to users...'" 
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={isTyping}
            />
            <button type="submit" disabled={isTyping || !input.trim()} aria-label="Send message">
              <Send size={18} color="#FFFFFF" strokeWidth={2.2} />
            </button>
          </form>
        </div>
      )}
    </div>
  );
};


// Client-side fallback navigation resolver for immediate offline & direct routing
function getAdminLocalFallback(query) {
  const q = (query || "").toLowerCase();
  if (q.includes("voice") || q.includes("speech") || q.includes("audio") || q.includes("tts")) {
    return {
      text: "Navigating you to Voice Settings. Here you can configure Word-to-Speech audio reader, voice reminders, speech synthesis, and language accents.",
      navigateTo: "/admin/voice-settings"
    };
  }
  if (q.includes("prepmark") || q.includes("about platform") || q.includes("what is prepmark")) {
    return {
      text: "PrepMarks is an advanced AI-powered online examination and learning platform featuring multi-section modular assessments, live examinations, question banks, flashcards, AI subscription plans, voice reading, and student analytics.",
      navigateTo: null
    };
  }
  if (q.includes("multi") || q.includes("modular")) {
    return { text: "Navigating to Create Multi-Section Assessment.", navigateTo: "/admin/create-quiz-multi" };
  }
  if (q.includes("create quiz") || q.includes("new quiz") || q.includes("new test")) {
    return { text: "Navigating to Create Quiz.", navigateTo: "/admin/create-quiz" };
  }
  if (q.includes("manage quiz") || q.includes("quizzes") || q.includes("all quiz")) {
    return { text: "Navigating to Manage Quizzes.", navigateTo: "/admin/manage-quizzes" };
  }
  if (q.includes("live exam") || q.includes("live test")) {
    return { text: "Navigating to Live Examinations.", navigateTo: "/admin/live-exams" };
  }
  if (q.includes("exam") || q.includes("series")) {
    return { text: "Navigating to Manage Exams.", navigateTo: "/admin/exams" };
  }
  if (q.includes("practice")) {
    return { text: "Navigating to Practice Modules.", navigateTo: "/admin/practice" };
  }
  if (q.includes("flashcard")) {
    return { text: "Navigating to Flashcards.", navigateTo: "/admin/flashcards" };
  }
  if (q.includes("question")) {
    return { text: "Navigating to Questions Bank.", navigateTo: "/admin/questions" };
  }
  if (q.includes("user") || q.includes("student") || q.includes("teacher")) {
    return { text: "Navigating to User Management.", navigateTo: "/admin/users" };
  }
  if (q.includes("banner")) {
    return { text: "Navigating to Banners.", navigateTo: "/admin/banners" };
  }
  if (q.includes("ai plan") || q.includes("subscription")) {
    return { text: "Navigating to AI Plans.", navigateTo: "/admin/ai-plans" };
  }
  if (q.includes("revenue") || q.includes("financial")) {
    return { text: "Navigating to Revenue Dashboard.", navigateTo: "/admin/revenue" };
  }
  if (q.includes("result") || q.includes("attempt") || q.includes("score")) {
    return { text: "Navigating to Results.", navigateTo: "/admin/results" };
  }
  if (q.includes("report") || q.includes("analytic")) {
    return { text: "Navigating to Reports.", navigateTo: "/admin/reports" };
  }
  if (q.includes("audit") || q.includes("log")) {
    return { text: "Navigating to Audit Log.", navigateTo: "/admin/audit-log" };
  }
  if (q.includes("ticket") || q.includes("support")) {
    return { text: "Navigating to Support Tickets.", navigateTo: "/admin/tickets" };
  }
  if (q.includes("role") || q.includes("permission")) {
    return { text: "Navigating to Roles & Permissions.", navigateTo: "/admin/roles" };
  }
  if (q.includes("dashboard") || q.includes("home")) {
    return { text: "Navigating to Dashboard.", navigateTo: "/admin/dashboard" };
  }
  return null;
}

export default AdminChatbot;
