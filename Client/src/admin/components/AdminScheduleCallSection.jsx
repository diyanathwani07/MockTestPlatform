import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import {
  PhoneCall,
  Phone,
  PhoneOff,
  User,
  Users,
  Search,
  Sparkles,
  Volume2,
  Play,
  Square,
  Clock,
  Calendar,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Trash2,
  Smartphone,
  Globe,
  Radio,
  Send,
  Save,
  Check,
  CheckSquare,
  Plus,
  X,
  Bookmark,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Layers,
  ListFilter
} from "lucide-react";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

const PRESET_TEMPLATES = [
  {
    id: "mentorship",
    label: "Mentorship & Review",
    lang: "en",
    title: "Mock Test Diagnostic & Mentorship Call",
    text: "Hello {studentName}! This is your mentor from PrepMark AI calling to follow up on your test preparation. Please check your personalized performance analysis and practice your high-yield topics today!"
  },
  {
    id: "study_reminder_hi",
    label: "Study Reminder (Hindi)",
    lang: "hi",
    title: "दैनिक अध्ययन अनुस्मारक (PrepMark)",
    text: "नमस्ते {studentName}! PrepMark की ओर से यह आपका अध्ययन अनुस्मारक है। आपकी परीक्षा की तैयारी को मजबूत करने के लिए कृपया आज का मॉक टेस्ट समय पर पूरा करें। शुभकामनाएं!"
  },
  {
    id: "exam_alert",
    label: "Upcoming Exam Alert",
    lang: "en",
    title: "Important Exam Reminder Call",
    text: "Hello {studentName}! You have an upcoming mock examination scheduled very soon on PrepMark. Log in, check your syllabus topics, and start your revision now. All the best!"
  },
  {
    id: "streak_motivation",
    label: "Daily Motivation",
    lang: "en",
    title: "Daily Practice & Streak Motivation",
    text: "Hello {studentName}! Consistency is the secret to cracking competitive exams. Keep your daily study streak going by taking 15 minutes to review your flashcards on PrepMark today!"
  }
];

// Demo / Preview Broadcast Campaign (Zero SMS/Voice cost, purely simulated for UI review)
const MOCK_DEMO_STUDENTS = [
  // Page 1: 1 to 20
  { name: "Aarav Sharma", email: "aarav.sharma@gmail.com", phone: "9820145671", status: "COMPLETED", duration: 11, time: "10:30 AM" },
  { name: "Priya Patel", email: "priya.patel@outlook.com", phone: "9830256782", status: "COMPLETED", duration: 12, time: "10:30 AM" },
  { name: "Rohan Verma", email: "rohan.v@prepmark.com", phone: "9840367893", status: "DISPATCHED", duration: 10, time: "10:31 AM" },
  { name: "Sneha Reddy", email: "sneha.reddy@gmail.com", phone: "9850478904", status: "FAILED", duration: 0, time: "10:31 AM" },
  { name: "Vikram Joshi", email: "vikram.j@yahoo.com", phone: "9860589015", status: "COMPLETED", duration: 11, time: "10:31 AM" },
  { name: "Ananya Deshmukh", email: "ananya.d@gmail.com", phone: "9870690126", status: "COMPLETED", duration: 9, time: "10:32 AM" },
  { name: "Kabir Mehta", email: "kabir.mehta@gmail.com", phone: "9880701237", status: "PENDING", duration: 0, time: "10:32 AM" },
  { name: "Ishaan Malhotra", email: "ishaan.m@gmail.com", phone: "9890812348", status: "COMPLETED", duration: 11, time: "10:32 AM" },
  { name: "Diya Nathwani", email: "diya.nathwani@gmail.com", phone: "9822506633", status: "COMPLETED", duration: 10, time: "10:33 AM" },
  { name: "Faraz Sheikh", email: "faraz.sheikh@gmail.com", phone: "9811923459", status: "DISPATCHED", duration: 11, time: "10:33 AM" },
  { name: "Tanvi Kulkarni", email: "tanvi.k@gmail.com", phone: "9823034560", status: "COMPLETED", duration: 12, time: "10:33 AM" },
  { name: "Aditya Nair", email: "aditya.nair@gmail.com", phone: "9834145671", status: "COMPLETED", duration: 10, time: "10:34 AM" },
  { name: "Meera Iyer", email: "meera.iyer@gmail.com", phone: "9845256782", status: "FAILED", duration: 0, time: "10:34 AM" },
  { name: "Siddharth Rao", email: "siddharth.r@gmail.com", phone: "9856367893", status: "COMPLETED", duration: 11, time: "10:34 AM" },
  { name: "Kavya Menon", email: "kavya.m@gmail.com", phone: "9867478904", status: "COMPLETED", duration: 11, time: "10:35 AM" },
  { name: "Aryan Kapoor", email: "aryan.k@gmail.com", phone: "9878589015", status: "DISPATCHED", duration: 10, time: "10:35 AM" },
  { name: "Pooja Hegde", email: "pooja.h@gmail.com", phone: "9889690126", status: "COMPLETED", duration: 12, time: "10:35 AM" },
  { name: "Rahul Saxena", email: "rahul.s@gmail.com", phone: "9890701237", status: "COMPLETED", duration: 11, time: "10:36 AM" },
  { name: "Nisha Singhania", email: "nisha.s@gmail.com", phone: "9811812348", status: "FAILED", duration: 0, time: "10:36 AM" },
  { name: "Kunal Bansal", email: "kunal.b@gmail.com", phone: "9822923459", status: "COMPLETED", duration: 10, time: "10:36 AM" },
  // Page 2: 21 to 40
  { name: "Harsh Vardhan", email: "harsh.v@gmail.com", phone: "9833034570", status: "COMPLETED", duration: 11, time: "10:37 AM" },
  { name: "Divya Agarwal", email: "divya.a@gmail.com", phone: "9844145681", status: "COMPLETED", duration: 12, time: "10:37 AM" },
  { name: "Karan Johar", email: "karan.j@gmail.com", phone: "9855256792", status: "DISPATCHED", duration: 10, time: "10:37 AM" },
  { name: "Rhea Chakraborty", email: "rhea.c@gmail.com", phone: "9866367803", status: "COMPLETED", duration: 11, time: "10:38 AM" },
  { name: "Manish Tiwari", email: "manish.t@gmail.com", phone: "9877478914", status: "COMPLETED", duration: 10, time: "10:38 AM" },
  { name: "Shreya Ghoshal", email: "shreya.g@gmail.com", phone: "9888589025", status: "COMPLETED", duration: 12, time: "10:38 AM" },
  { name: "Akash Gupta", email: "akash.g@gmail.com", phone: "9899690136", status: "PENDING", duration: 0, time: "10:39 AM" },
  { name: "Komal Chawla", email: "komal.c@gmail.com", phone: "9810701247", status: "COMPLETED", duration: 11, time: "10:39 AM" },
  { name: "Nitin Gadkari", email: "nitin.g@gmail.com", phone: "9821812358", status: "COMPLETED", duration: 11, time: "10:39 AM" },
  { name: "Smriti Irani", email: "smriti.i@gmail.com", phone: "9832923469", status: "COMPLETED", duration: 10, time: "10:40 AM" },
  { name: "Varun Dhawan", email: "varun.d@gmail.com", phone: "9843034570", status: "DISPATCHED", duration: 11, time: "10:40 AM" },
  { name: "Alia Bhatt", email: "alia.b@gmail.com", phone: "9854145681", status: "COMPLETED", duration: 12, time: "10:40 AM" },
  { name: "Ranbir Kapoor", email: "ranbir.k@gmail.com", phone: "9865256792", status: "COMPLETED", duration: 11, time: "10:41 AM" },
  { name: "Deepika Padukone", email: "deepika.p@gmail.com", phone: "9876367803", status: "COMPLETED", duration: 11, time: "10:41 AM" },
  { name: "Ranveer Singh", email: "ranveer.s@gmail.com", phone: "9887478914", status: "FAILED", duration: 0, time: "10:41 AM" },
  { name: "Kiara Advani", email: "kiara.a@gmail.com", phone: "9898589025", status: "COMPLETED", duration: 11, time: "10:42 AM" },
  { name: "Sidharth Malhotra", email: "sidharth.m@gmail.com", phone: "9819690136", status: "COMPLETED", duration: 10, time: "10:42 AM" },
  { name: "Katrina Kaif", email: "katrina.k@gmail.com", phone: "9820701247", status: "COMPLETED", duration: 12, time: "10:42 AM" },
  { name: "Vicky Kaushal", email: "vicky.k@gmail.com", phone: "9831812358", status: "DISPATCHED", duration: 11, time: "10:43 AM" },
  { name: "Anushka Sharma", email: "anushka.s@gmail.com", phone: "9842923469", status: "COMPLETED", duration: 11, time: "10:43 AM" },
  // Page 3: 41 to 60
  { name: "Virat Kohli", email: "virat.k@gmail.com", phone: "9853034570", status: "COMPLETED", duration: 12, time: "10:44 AM" },
  { name: "Rohit Sharma", email: "rohit.s@gmail.com", phone: "9864145681", status: "COMPLETED", duration: 11, time: "10:44 AM" },
  { name: "Jasprit Bumrah", email: "jasprit.b@gmail.com", phone: "9875256792", status: "COMPLETED", duration: 10, time: "10:44 AM" },
  { name: "Ravindra Jadeja", email: "ravindra.j@gmail.com", phone: "9886367803", status: "COMPLETED", duration: 11, time: "10:45 AM" },
  { name: "Hardik Pandya", email: "hardik.p@gmail.com", phone: "9897478914", status: "COMPLETED", duration: 11, time: "10:45 AM" },
  { name: "Shubman Gill", email: "shubman.g@gmail.com", phone: "9818589025", status: "DISPATCHED", duration: 10, time: "10:45 AM" },
  { name: "KL Rahul", email: "kl.rahul@gmail.com", phone: "9829690136", status: "COMPLETED", duration: 12, time: "10:46 AM" },
  { name: "Rishabh Pant", email: "rishabh.p@gmail.com", phone: "9830701247", status: "COMPLETED", duration: 11, time: "10:46 AM" },
  { name: "Shreyas Iyer", email: "shreyas.i@gmail.com", phone: "9841812358", status: "COMPLETED", duration: 10, time: "10:46 AM" },
  { name: "Mohammed Shami", email: "mohammed.s@gmail.com", phone: "9852923469", status: "FAILED", duration: 0, time: "10:47 AM" },
  { name: "Mohammed Siraj", email: "mohammed.siraj@gmail.com", phone: "9863034570", status: "COMPLETED", duration: 11, time: "10:47 AM" },
  { name: "Kuldeep Yadav", email: "kuldeep.y@gmail.com", phone: "9874145681", status: "COMPLETED", duration: 12, time: "10:47 AM" },
  { name: "Axar Patel", email: "axar.p@gmail.com", phone: "9885256792", status: "COMPLETED", duration: 11, time: "10:48 AM" },
  { name: "Yuzvendra Chahal", email: "yuzi.c@gmail.com", phone: "9896367803", status: "COMPLETED", duration: 11, time: "10:48 AM" },
  { name: "Suryakumar Yadav", email: "sky.y@gmail.com", phone: "9817478914", status: "COMPLETED", duration: 12, time: "10:48 AM" },
  { name: "Ishan Kishan", email: "ishan.k@gmail.com", phone: "9828589025", status: "DISPATCHED", duration: 10, time: "10:49 AM" },
  { name: "Sanju Samson", email: "sanju.s@gmail.com", phone: "9839690136", status: "COMPLETED", duration: 11, time: "10:49 AM" },
  { name: "Washington Sundar", email: "washi.s@gmail.com", phone: "9840701247", status: "COMPLETED", duration: 10, time: "10:49 AM" },
  { name: "Arshdeep Singh", email: "arshdeep.s@gmail.com", phone: "9851812358", status: "COMPLETED", duration: 11, time: "10:50 AM" },
  { name: "Rinku Singh", email: "rinku.s@gmail.com", phone: "9862923469", status: "COMPLETED", duration: 12, time: "10:50 AM" }
];

const SAMPLE_DEMO_CAMPAIGN = {
  _id: "batch_demo_campaign_100",
  batchId: "batch_demo_campaign_100",
  isBroadcast: true,
  isDemoPreview: true,
  broadcastTotal: 60,
  targetAudience: "all",
  taskTitle: "Mock Test Diagnostic & Mentorship Call (Preview Campaign)",
  taskDescription: "Automated broadcast call to all enrolled students for mock exam performance review.",
  reminderAudioText: "Hello {studentName}! This is your mentor from PrepMark AI calling to follow up on your test preparation. Please check your personalized performance analysis today!",
  scheduledTime: new Date(Date.now() - 3600 * 1000).toISOString(),
  createdAt: new Date(Date.now() - 3600 * 1000).toISOString(),
  language: "en",
  voice: "Aoede",
  preGeneratedAudioStatus: "READY",
  audioDurationSeconds: 11,
  stats: {
    total: 60,
    completed: 50,
    dispatched: 6,
    pending: 1,
    failed: 3,
  },
  sampleUsers: [
    { name: "Aarav Sharma", email: "aarav.sharma@gmail.com", phone: "9820145671" },
    { name: "Priya Patel", email: "priya.patel@outlook.com", phone: "9830256782" },
    { name: "Rohan Verma", email: "rohan.v@prepmark.com", phone: "9840367893" },
    { name: "Sneha Reddy", email: "sneha.reddy@gmail.com", phone: "9850478904" }
  ],
  status: "COMPLETED"
};

export default function AdminScheduleCallSection({ voiceSettings, onSettingsUpdated }) {
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [userSearch, setUserSearch] = useState("");
  const [selectedUser, setSelectedUser] = useState(null);

  // Recipient Selection Modes: "single" | "selected" | "all"
  const [audienceMode, setAudienceMode] = useState("single");
  const [selectedUserIds, setSelectedUserIds] = useState([]);
  const [totalEnrolledStudents, setTotalEnrolledStudents] = useState(0);

  // Form states
  const [taskTitle, setTaskTitle] = useState("Mock Test Diagnostic & Mentorship Call");
  const [taskDescription, setTaskDescription] = useState("");
  const [reminderAudioText, setReminderAudioText] = useState(
    "Hello {studentName}! This is your mentor from PrepMark AI calling to follow up on your test preparation. Please check your personalized performance analysis and practice your high-yield topics today!"
  );
  const [voice, setVoice] = useState(voiceSettings?.defaultVoice || "Aoede");
  const [language, setLanguage] = useState("auto");
  const [timingMode, setTimingMode] = useState("NOW"); // "NOW" | "SCHEDULED"
  const [scheduledDate, setScheduledDate] = useState(() => {
    const d = new Date(Date.now() + 60 * 60 * 1000);
    return d.toISOString().split("T")[0];
  });
  const [scheduledTime, setScheduledTime] = useState(() => {
    const d = new Date(Date.now() + 60 * 60 * 1000);
    return d.toTimeString().slice(0, 5);
  });

  // Template Management & Persistence
  const [customTemplates, setCustomTemplates] = useState(
    () => voiceSettings?.reminderDefaults?.customTemplates || []
  );
  const [showSaveDropdown, setShowSaveDropdown] = useState(false);
  const [saveTemplateName, setSaveTemplateName] = useState("");
  const [savingTemplate, setSavingTemplate] = useState(false);
  const [templateFeedback, setTemplateFeedback] = useState("");

  useEffect(() => {
    if (voiceSettings?.reminderDefaults?.customTemplates) {
      setCustomTemplates(voiceSettings.reminderDefaults.customTemplates);
    }
  }, [voiceSettings]);

  // Call Submission & Status
  const [submitting, setSubmitting] = useState(false);
  const [callResult, setCallResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");

  // Audio Preview states
  const [previewingAudio, setPreviewingAudio] = useState(false);
  const [isPlayingPreview, setIsPlayingPreview] = useState(false);
  const [previewAudioUrl, setPreviewAudioUrl] = useState(null);
  const [cachedAudioKey, setCachedAudioKey] = useState("");
  const [isAudioCached, setIsAudioCached] = useState(false);
  const audioPlayerRef = useRef(null);

  // Scheduled Calls History
  const [recentCalls, setRecentCalls] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [userFetchError, setUserFetchError] = useState("");

  // Broadcast Batch Expansion & Drill-down
  const [expandedBatchId, setExpandedBatchId] = useState(null);
  const [batchDetails, setBatchDetails] = useState({});
  const [batchSearch, setBatchSearch] = useState("");
  const [batchStatusFilter, setBatchStatusFilter] = useState("ALL");
  const [batchPage, setBatchPage] = useState(1);

  // Re-call Custom Popup Modal State
  const [recallModalItem, setRecallModalItem] = useState(null);
  const [recallingInProgress, setRecallingInProgress] = useState(false);

  const toggleExpandBatch = async (batchId) => {
    if (expandedBatchId === batchId) {
      setExpandedBatchId(null);
      return;
    }
    setExpandedBatchId(batchId);
    setBatchSearch("");
    setBatchStatusFilter("ALL");
    setBatchPage(1);

    // Intercept demo preview campaign: instant client-side mock drill-down (Zero calls/Zero alerts)
    if (batchId === "batch_demo_campaign_100") {
      setBatchDetails((prev) => ({
        ...prev,
        [batchId]: {
          loading: false,
          data: {
            success: true,
            batchId,
            summary: {
              taskTitle: SAMPLE_DEMO_CAMPAIGN.taskTitle,
              scheduledTime: SAMPLE_DEMO_CAMPAIGN.scheduledTime,
              targetAudience: "all",
              broadcastTotal: 60,
              stats: SAMPLE_DEMO_CAMPAIGN.stats
            },
            recipients: MOCK_DEMO_STUDENTS.map((s, idx) => ({
              _id: "demo_rec_" + (idx + 1),
              user: { fullName: s.name, email: s.email, phone: s.phone },
              status: s.status,
              audioDurationSeconds: s.duration,
              preGeneratedAudioStatus: s.status === "FAILED" ? "FAILED" : "READY",
              scheduledTime: new Date(Date.now() - (idx + 1) * 60 * 1000).toISOString()
            }))
          }
        }
      }));
      return;
    }

    if (!batchDetails[batchId] || !batchDetails[batchId].recipients) {
      setBatchDetails((prev) => ({
        ...prev,
        [batchId]: { loading: true, error: null }
      }));
      try {
        const res = await axios.get(`${API}/api/ai-voice/admin/batch/${batchId}`, {
          headers: getAuthHeaders()
        });
        if (res.data?.success) {
          setBatchDetails((prev) => ({
            ...prev,
            [batchId]: { loading: false, data: res.data }
          }));
        }
      } catch (err) {
        setBatchDetails((prev) => ({
          ...prev,
          [batchId]: { loading: false, error: err.response?.data?.message || err.message }
        }));
      }
    }
  };

  const getAuthHeaders = () => {
    const t = localStorage.getItem("token") || localStorage.getItem("adminToken");
    return t ? { Authorization: `Bearer ${t}` } : {};
  };

  // Fetch candidate users
  const fetchUsers = async () => {
    try {
      setLoadingUsers(true);
      setUserFetchError("");
      const res = await axios.get(`${API}/api/ai-voice/admin/users?search=${encodeURIComponent(userSearch)}&limit=100`, {
        headers: getAuthHeaders()
      });
      if (res.data?.success) {
        setUsers(res.data.data || []);
        if (typeof res.data.totalEnrolledStudents === "number") {
          setTotalEnrolledStudents(res.data.totalEnrolledStudents);
        }
      }
    } catch (err) {
      console.warn("[AdminScheduleCall] Failed to fetch users:", err.message);
      setUserFetchError(err.response?.data?.message || err.message || "Failed to load users");
    } finally {
      setLoadingUsers(false);
    }
  };

  // Fetch recent call schedules
  const fetchRecentCalls = async () => {
    try {
      setLoadingHistory(true);
      const res = await axios.get(`${API}/api/ai-voice/schedule`, {
        headers: getAuthHeaders()
      });
      const serverCalls = res.data?.data || [];
      // Prepend the simulated preview demo campaign so admin can interact with the UI without making calls
      const hasDemo = serverCalls.some((c) => c.batchId === SAMPLE_DEMO_CAMPAIGN.batchId);
      if (!hasDemo) {
        setRecentCalls([SAMPLE_DEMO_CAMPAIGN, ...serverCalls]);
      } else {
        setRecentCalls(serverCalls);
      }
    } catch (err) {
      console.warn("[AdminScheduleCall] Failed to fetch recent calls:", err.message);
      // Fallback: provide demo preview campaign so admin can test UI even if server is offline
      setRecentCalls([SAMPLE_DEMO_CAMPAIGN]);
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    fetchUsers();
    fetchRecentCalls();
  }, []);

  // Search debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchUsers();
    }, 350);
    return () => clearTimeout(timer);
  }, [userSearch]);

  // Recipient multi-selection helpers
  const toggleSelectUser = (userId) => {
    setSelectedUserIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const handleSelectAllFiltered = () => {
    const ids = users.map((u) => u._id);
    setSelectedUserIds((prev) => Array.from(new Set([...prev, ...ids])));
  };

  const handleDeselectAll = () => {
    setSelectedUserIds([]);
  };

  // Apply template
  const applyTemplate = (tmpl) => {
    setTaskTitle(tmpl.title);
    setReminderAudioText(tmpl.text);
    if (tmpl.lang) setLanguage(tmpl.lang);
  };

  // Save as Custom Template
  const handleSaveCustomTemplate = async () => {
    if (!reminderAudioText.trim()) {
      setTemplateFeedback("Please enter the script text first.");
      return;
    }
    const label = saveTemplateName.trim() || `Script (${new Date().toLocaleDateString()})`;
    try {
      setSavingTemplate(true);
      setTemplateFeedback("");
      const res = await axios.post(
        `${API}/api/voice-settings/template`,
        {
          label,
          title: taskTitle.trim() || "PrepMark AI Call",
          text: reminderAudioText.trim(),
          lang: language
        },
        { headers: getAuthHeaders() }
      );
      if (res.data?.success) {
        setCustomTemplates(res.data.customTemplates || []);
        setTemplateFeedback(`Saved "${label}" to templates!`);
        setSaveTemplateName("");
        setShowSaveDropdown(false);
        if (onSettingsUpdated) onSettingsUpdated();
        setTimeout(() => setTemplateFeedback(""), 4000);
      }
    } catch (err) {
      setTemplateFeedback("Failed to save template: " + (err.response?.data?.message || err.message));
    } finally {
      setSavingTemplate(false);
    }
  };

  // Save as Default Hindi or English Script in Voice Settings
  const handleSaveAsDefault = async (lang = "hi") => {
    if (!reminderAudioText.trim()) {
      setTemplateFeedback("Please enter the script text first.");
      return;
    }
    try {
      setSavingTemplate(true);
      setTemplateFeedback("");
      const res = await axios.post(
        `${API}/api/voice-settings/save-default-template`,
        {
          lang,
          text: reminderAudioText.trim()
        },
        { headers: getAuthHeaders() }
      );
      if (res.data?.success) {
        setTemplateFeedback(
          `Saved as default ${lang === "hi" ? "Hindi" : "English"} script in Voice Settings!`
        );
        setShowSaveDropdown(false);
        if (onSettingsUpdated) onSettingsUpdated();
        setTimeout(() => setTemplateFeedback(""), 4500);
      }
    } catch (err) {
      setTemplateFeedback("Failed: " + (err.response?.data?.message || err.message));
    } finally {
      setSavingTemplate(false);
    }
  };

  // Delete a custom template
  const handleDeleteCustomTemplate = async (templateId, e) => {
    e.stopPropagation();
    if (!window.confirm("Delete this saved template?")) return;
    try {
      const res = await axios.delete(`${API}/api/voice-settings/template/${templateId}`, {
        headers: getAuthHeaders()
      });
      if (res.data?.success) {
        setCustomTemplates(res.data.customTemplates || []);
        if (onSettingsUpdated) onSettingsUpdated();
      }
    } catch (err) {
      alert("Failed to delete template: " + (err.response?.data?.message || err.message));
    }
  };

  // Preview TTS voice audio with persistent caching & instant replay
  const handlePreviewAudio = async (forceRefresh = false) => {
    if (!reminderAudioText.trim()) return;

    if (isPlayingPreview && audioPlayerRef.current) {
      audioPlayerRef.current.pause();
      setIsPlayingPreview(false);
      return;
    }

    const sampleText = reminderAudioText
      .replace(/{studentName}/g, selectedUser ? (selectedUser.fullName || selectedUser.name) : "Student")
      .replace(/{taskTitle}/g, taskTitle);

    const provider = voiceSettings?.ttsProvider || "gemini";
    const currentKey = `${provider}|${voice || "Aoede"}|${language}|${sampleText}`;

    // If audio is already loaded in browser for this exact script & voice, replay instantly (0 API calls)
    if (!forceRefresh && audioPlayerRef.current && cachedAudioKey === currentKey && previewAudioUrl) {
      try {
        audioPlayerRef.current.currentTime = 0;
        audioPlayerRef.current.play();
        setIsPlayingPreview(true);
        return;
      } catch (e) {
        console.warn("Local replay error, falling back to fetch:", e);
      }
    }

    try {
      setPreviewingAudio(true);
      setErrorMsg("");

      const payload = {
        provider,
        sampleText,
        text: sampleText,
        lang: language === "auto" ? "en" : language,
        voice: voice || "Aoede",
        forceRefresh
      };

      if (provider === "elevenlabs" && voiceSettings?.elevenlabs) {
        payload.elevenlabsSettings = voiceSettings.elevenlabs;
        payload.voiceId = voice || voiceSettings.elevenlabs.voiceId;
      }

      const res = await axios.post(
        `${API}/api/voice-settings/preview`,
        payload,
        { headers: getAuthHeaders() }
      );

      if (res.data?.success && res.data.audioUrl) {
        setPreviewAudioUrl(res.data.audioUrl);
        setCachedAudioKey(currentKey);
        setIsAudioCached(Boolean(res.data.cached));

        if (audioPlayerRef.current) {
          audioPlayerRef.current.pause();
        }
        const audio = new Audio(res.data.audioUrl);
        audioPlayerRef.current = audio;
        audio.onended = () => setIsPlayingPreview(false);
        audio.onerror = () => setIsPlayingPreview(false);
        audio.play().catch(e => {
          console.warn("Auto-play prevented by browser policy:", e);
        });
        setIsPlayingPreview(true);
      }
    } catch (err) {
      console.error("[AdminScheduleCall] Preview error:", err.message);
      setErrorMsg("Failed to generate voice preview: " + (err.response?.data?.message || err.message));
    } finally {
      setPreviewingAudio(false);
    }
  };

  // Submit / Dispatch Call
  const handleDispatchCall = async () => {
    setErrorMsg("");
    setCallResult(null);

    if (audienceMode === "single" && !selectedUser) {
      setErrorMsg("Please select a student to receive the call.");
      return;
    }
    if (audienceMode === "selected" && selectedUserIds.length === 0) {
      setErrorMsg("Please select at least one student from the list.");
      return;
    }
    if (!taskTitle.trim()) {
      setErrorMsg("Please provide a call title.");
      return;
    }
    if (!reminderAudioText.trim()) {
      setErrorMsg("Please provide the AI voice message for this call.");
      return;
    }

    let finalTime = new Date();
    if (timingMode === "SCHEDULED") {
      try {
        const [y, m, d] = scheduledDate.split("-").map(Number);
        const [hh, mm] = scheduledTime.split(":").map(Number);
        finalTime = new Date(y, m - 1, d, hh, mm);
        if (isNaN(finalTime.getTime())) {
          setErrorMsg("Invalid date or time selected.");
          return;
        }
      } catch (_) {
        setErrorMsg("Invalid schedule date/time format.");
        return;
      }
    }

    try {
      setSubmitting(true);
      const payload = {
        targetAudience: audienceMode,
        targetUserId: audienceMode === "single" ? selectedUser?._id : undefined,
        targetUserIds: audienceMode === "selected" ? selectedUserIds : undefined,
        taskTitle: taskTitle.trim(),
        taskDescription: taskDescription.trim(),
        reminderAudioText: reminderAudioText.trim(),
        voice: voice || "Aoede",
        language: language || "auto",
        callNow: timingMode === "NOW",
        scheduledTime: finalTime.toISOString()
      };

      const res = await axios.post(`${API}/api/ai-voice/admin/schedule-call`, payload, {
        headers: getAuthHeaders()
      });

      if (res.data?.success) {
        const sched = res.data.data?.schedule;
        setCallResult({
          message: res.data.message || (timingMode === "NOW" ? "AI Voice Call dispatched immediately!" : "Call scheduled successfully!"),
          details: res.data.data,
          scheduleId: sched?._id,
          status: sched?.status || (timingMode === "NOW" ? "DISPATCHED" : "PENDING")
        });
        fetchRecentCalls();
      }
    } catch (err) {
      console.error("[AdminScheduleCall] Dispatch error:", err);
      setErrorMsg(err.response?.data?.message || err.message || "Failed to schedule AI voice call.");
    } finally {
      setSubmitting(false);
    }
  };

  // Cancel an existing schedule
  const handleCancelSchedule = async (scheduleId) => {
    if (!window.confirm("Are you sure you want to cancel this scheduled AI voice call?")) return;
    try {
      await axios.patch(`${API}/api/ai-voice/schedule/${scheduleId}/cancel`, {}, {
        headers: getAuthHeaders()
      });
      fetchRecentCalls();
    } catch (err) {
      alert("Failed to cancel schedule: " + (err.response?.data?.message || err.message));
    }
  };

  // Delete an existing schedule record from history
  const handleDeleteSchedule = async (scheduleId, isBatch = false) => {
    if (!window.confirm(`Are you sure you want to delete this ${isBatch ? "broadcast campaign" : "call log"} record?`)) return;
    if (scheduleId === "batch_demo_campaign_100") {
      setRecentCalls((prev) => prev.filter((c) => c._id !== scheduleId && c.batchId !== scheduleId));
      return;
    }
    try {
      await axios.delete(`${API}/api/ai-voice/schedule/${scheduleId}`, {
        headers: getAuthHeaders()
      });
      setRecentCalls((prev) => prev.filter((c) => c._id !== scheduleId && c.batchId !== scheduleId));
      fetchRecentCalls();
    } catch (err) {
      alert("Failed to delete schedule: " + (err.response?.data?.message || err.message));
    }
  };

  // Open custom popup modal to re-call student
  const handleReCall = (item) => {
    setRecallModalItem(item);
  };

  const scrollToForm = () => {
    const section = document.getElementById("admin-call-dispatch-section");
    if (section) section.scrollIntoView({ behavior: "smooth", block: "start" });
    const main = document.querySelector(".admin-main");
    if (main) main.scrollTo({ top: 0, behavior: "smooth" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Immediate dispatch from custom popup modal
  const handleConfirmRecallImmediate = async () => {
    if (!recallModalItem) return;
    const item = recallModalItem;
    const studentName = item.user?.fullName || item.user?.name || "Student";

    try {
      setRecallingInProgress(true);
      setErrorMsg("");
      setCallResult(null);

      const payload = {
        targetAudience: "single",
        targetUserId: item.user?._id || item.user,
        taskTitle: item.taskTitle?.trim() || "AI Voice Call",
        taskDescription: item.taskDescription || "",
        reminderAudioText: item.reminderAudioText?.trim() || "",
        voice: item.voice || "Aoede",
        language: item.language || "auto",
        callNow: true,
        scheduledTime: new Date().toISOString()
      };

      const res = await axios.post(`${API}/api/ai-voice/admin/schedule-call`, payload, {
        headers: getAuthHeaders()
      });

      if (res.data?.success) {
        const sched = res.data.data?.schedule;
        setCallResult({
          message: `⚡ AI Voice Call re-dispatched immediately to ${studentName}! Target device will ring now.`,
          details: res.data.data,
          scheduleId: sched?._id,
          status: sched?.status || "DISPATCHED"
        });
        fetchRecentCalls();
      }
    } catch (err) {
      console.error("[AdminScheduleCall] Re-call dispatch error:", err);
      setErrorMsg(err.response?.data?.message || err.message || "Failed to re-dispatch call.");
    } finally {
      setRecallingInProgress(false);
      setRecallModalItem(null);
      scrollToForm();
    }
  };

  // Pre-fill form from custom popup modal and scroll to editor
  const handleEditRecallInForm = () => {
    if (!recallModalItem) return;
    const item = recallModalItem;
    const studentName = item.user?.fullName || item.user?.name || "Student";

    if (item.user) {
      setAudienceMode("single");
      setSelectedUser(item.user);
    }
    if (item.taskTitle) setTaskTitle(item.taskTitle);
    if (item.reminderAudioText) setReminderAudioText(item.reminderAudioText);
    if (item.voice) setVoice(item.voice);
    if (item.language) setLanguage(item.language);
    setTimingMode("NOW");

    setCallResult({
      message: `Loaded ${studentName}'s call details into the form above. Review and click "Call Now" when ready.`,
      details: null,
      scheduleId: item._id,
      status: `Ready to Re-call (Previous: ${item.status || "COMPLETED"})`
    });

    setRecallModalItem(null);
    scrollToForm();
  };

  const resolvedPreviewText = reminderAudioText
    .replace(/{studentName}/g, selectedUser ? (selectedUser.fullName || selectedUser.name) : "Student")
    .replace(/{taskTitle}/g, taskTitle || "Your Study Task");

  return (
    <div id="admin-call-dispatch-section" style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      {/* SECTION BANNER */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "16px",
          padding: "20px 24px",
          background: "var(--bg-card, #ffffff)",
          borderRadius: "16px",
          border: "1px solid var(--border-color, #e2e8f0)",
          boxShadow: "0 1px 3px rgba(0, 0, 0, 0.03)"
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
          <div
            style={{
              width: "48px",
              height: "48px",
              borderRadius: "12px",
              background: "var(--primary)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "var(--primary-foreground, #ffffff)",
              boxShadow: "0 4px 12px rgba(0, 0, 0, 0.15)"
            }}
          >
            <PhoneCall size={24} />
          </div>
          <div>
            <h2 style={{ margin: "0 0 4px 0", fontSize: "18px", fontWeight: "700", color: "var(--text-primary)" }}>
              FCM AI Voice Calling Agent & Scheduler
            </h2>
            <p style={{ margin: 0, fontSize: "13px", color: "var(--text-secondary)" }}>
              Trigger real-time AI voice phone calls to any registered student. Rings in real-time on Android (even when app is closed) and on Web!
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            fetchUsers();
            fetchRecentCalls();
          }}
          disabled={loadingUsers || loadingHistory}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            padding: "8px 16px",
            borderRadius: "10px",
            border: "1px solid var(--border-color)",
            background: "var(--bg-card)",
            color: "var(--text-secondary)",
            cursor: "pointer",
            fontSize: "13px",
            fontWeight: "600"
          }}
        >
          <RefreshCw size={14} className={loadingUsers || loadingHistory ? "animate-spin" : ""} /> Refresh Data
        </button>
      </div>

      {/* SUCCESS / ERROR ALERTS */}
      {callResult && (
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            gap: "12px",
            padding: "16px 20px",
            background: "rgba(16, 185, 129, 0.12)",
            borderRadius: "12px",
            border: "1px solid rgba(16, 185, 129, 0.3)",
            color: "#10b981"
          }}
        >
          <CheckCircle2 size={20} style={{ flexShrink: 0, marginTop: "2px" }} />
          <div>
            <div style={{ fontWeight: "700", fontSize: "14px", marginBottom: "4px" }}>
              {callResult.message}
            </div>
            {callResult.details?.dispatchedImmediately && (
              <div style={{ fontSize: "12.5px", color: "var(--text-secondary)" }}>
                ⚡ Dispatched via Dual-Channel (High-Priority FCM Data Push + Socket.IO Room). Target device will ring immediately!
              </div>
            )}
            {(callResult.scheduleId || callResult.details?.schedule?._id) && (
              <div style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "4px", display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                <span>
                  Schedule ID:{" "}
                  <code style={{ color: "var(--primary)", fontWeight: "600", padding: "1px 6px", background: "rgba(255, 255, 255, 0.06)", borderRadius: "4px" }}>
                    {callResult.scheduleId || callResult.details?.schedule?._id}
                  </code>
                </span>
                <span>•</span>
                <span>
                  Status:{" "}
                  <strong style={{ color: "var(--text-primary)" }}>
                    {callResult.status || callResult.details?.schedule?.status || "PENDING"}
                  </strong>
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {errorMsg && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            padding: "14px 18px",
            background: "rgba(239, 68, 68, 0.12)",
            borderRadius: "12px",
            border: "1px solid rgba(239, 68, 68, 0.3)",
            color: "#ef4444",
            fontSize: "13.5px"
          }}
        >
          <AlertCircle size={18} style={{ flexShrink: 0 }} />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* TWO-COLUMN WORKFLOW GRID */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: isMobile ? "1fr" : "repeat(auto-fit, minmax(min(100%, 340px), 1fr))",
          gap: isMobile ? "16px" : "24px",
          width: "100%",
          boxSizing: "border-box"
        }}
      >
        {/* COLUMN 1: USER / RECIPIENT SELECTION */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "16px",
            padding: isMobile ? "16px 14px" : "20px",
            background: "var(--bg-card)",
            borderRadius: "16px",
            border: "1px solid var(--border-color)",
            width: "100%",
            boxSizing: "border-box",
            overflow: "hidden"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "8px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <Users size={18} style={{ color: "var(--primary)" }} />
              <h3 style={{ margin: 0, fontSize: "15px", fontWeight: "700", color: "var(--text-primary)" }}>
                Step 1: Select Student / Recipients
              </h3>
            </div>
            {totalEnrolledStudents > 0 && (
              <span
                style={{
                  fontSize: "11.5px",
                  padding: "3px 8px",
                  borderRadius: "6px",
                  background: "var(--bg-input, rgba(0, 0, 0, 0.05))",
                  color: "var(--primary)",
                  fontWeight: "600",
                  border: "1px solid var(--border-color)"
                }}
              >
                {totalEnrolledStudents} Enrolled
              </span>
            )}
          </div>

          <span style={{ fontSize: "12.5px", color: "var(--text-muted)", marginTop: "-8px" }}>
            Choose a single student, pick multiple selected students, or broadcast to all enrolled students.
          </span>

          {/* Mode Tabs: Single | Selected Multi | All Enrolled */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr 1fr",
              gap: isMobile ? "4px" : "6px",
              background: "var(--bg-input, rgba(255, 255, 255, 0.03))",
              padding: "4px",
              borderRadius: "10px",
              border: "1px solid var(--border-color)",
              width: "100%",
              boxSizing: "border-box"
            }}
          >
            <button
              type="button"
              onClick={() => setAudienceMode("single")}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "4px",
                padding: isMobile ? "8px 2px" : "8px 6px",
                borderRadius: "8px",
                border: "none",
                background: audienceMode === "single" ? "var(--primary)" : "transparent",
                color: audienceMode === "single" ? "var(--primary-foreground, #ffffff)" : "var(--text-secondary)",
                boxShadow: audienceMode === "single" ? "0 2px 8px rgba(0, 0, 0, 0.15)" : "none",
                fontSize: isMobile ? "11px" : "12px",
                fontWeight: "600",
                cursor: "pointer",
                transition: "all 0.15s ease",
                whiteSpace: "nowrap"
              }}
            >
              <User size={13} style={{ flexShrink: 0 }} /> <span>Single</span>
            </button>
            <button
              type="button"
              onClick={() => setAudienceMode("selected")}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "4px",
                padding: isMobile ? "8px 2px" : "8px 6px",
                borderRadius: "8px",
                border: "none",
                background: audienceMode === "selected" ? "var(--primary)" : "transparent",
                color: audienceMode === "selected" ? "var(--primary-foreground, #ffffff)" : "var(--text-secondary)",
                boxShadow: audienceMode === "selected" ? "0 2px 8px rgba(0, 0, 0, 0.15)" : "none",
                fontSize: isMobile ? "11px" : "12px",
                fontWeight: "600",
                cursor: "pointer",
                transition: "all 0.15s ease",
                whiteSpace: "nowrap"
              }}
            >
              <CheckSquare size={13} style={{ flexShrink: 0 }} /> <span>Selected ({selectedUserIds.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setAudienceMode("all")}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "4px",
                padding: isMobile ? "8px 2px" : "8px 6px",
                borderRadius: "8px",
                border: "none",
                background: audienceMode === "all" ? "var(--primary)" : "transparent",
                color: audienceMode === "all" ? "var(--primary-foreground, #ffffff)" : "var(--text-secondary)",
                boxShadow: audienceMode === "all" ? "0 2px 8px rgba(0, 0, 0, 0.15)" : "none",
                fontSize: isMobile ? "11px" : "12px",
                fontWeight: "600",
                cursor: "pointer",
                transition: "all 0.15s ease",
                whiteSpace: "nowrap"
              }}
            >
              <Globe size={13} style={{ flexShrink: 0 }} /> <span>All ({totalEnrolledStudents})</span>
            </button>
          </div>

          {/* ALL ENROLLED MODE BANNER */}
          {audienceMode === "all" ? (
            <div
              style={{
                padding: "16px",
                borderRadius: "12px",
                background: "var(--bg-input, rgba(255, 255, 255, 0.04))",
                border: "1.5px solid var(--primary)",
                display: "flex",
                flexDirection: "column",
                gap: "12px"
              }}
            >
              <div style={{ display: "flex", alignItems: "flex-start", gap: "12px" }}>
                <div
                  style={{
                    width: "42px",
                    height: "42px",
                    borderRadius: "10px",
                    background: "var(--primary)",
                    color: "var(--primary-foreground, #ffffff)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0
                  }}
                >
                  <Users size={22} />
                </div>
                <div>
                  <h4 style={{ margin: "0 0 4px 0", fontSize: "14px", fontWeight: "700", color: "var(--text-primary)" }}>
                    Broadcasting to All Enrolled Students ({totalEnrolledStudents})
                  </h4>
                  <p style={{ margin: 0, fontSize: "12px", color: "var(--text-secondary)", lineHeight: "1.4" }}>
                    Every active enrolled student will receive this personalized AI voice call. The greeting will automatically inject each student's name using <code style={{ color: "var(--primary)" }}>{"{studentName}"}</code>.
                  </p>
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "8px 12px",
                  borderRadius: "8px",
                  background: "rgba(0, 0, 0, 0.25)",
                  fontSize: "12px",
                  color: "var(--text-secondary)"
                }}
              >
                <span>Total Active Students:</span>
                <strong style={{ color: "var(--text-primary)", fontSize: "13px" }}>{totalEnrolledStudents} Students</strong>
              </div>
            </div>
          ) : (
            <>
              {/* Search bar for Single or Selected mode */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  padding: "10px 14px",
                  background: "rgba(255, 255, 255, 0.04)",
                  borderRadius: "10px",
                  border: "1px solid var(--border-color)"
                }}
              >
                <Search size={16} style={{ color: "var(--text-muted)" }} />
                <input
                  type="text"
                  placeholder="Search student by name, email, phone..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  style={{
                    background: "transparent",
                    border: "none",
                    outline: "none",
                    color: "var(--text-primary)",
                    fontSize: "13px",
                    width: "100%"
                  }}
                />
              </div>

              {/* SINGLE MODE PREVIEW PILL */}
              {audienceMode === "single" && (
                selectedUser ? (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "12px 14px",
                      background: "var(--bg-input, rgba(255, 255, 255, 0.04))",
                      borderRadius: "10px",
                      border: "1.5px solid var(--primary)"
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <div
                        style={{
                          width: "36px",
                          height: "36px",
                          borderRadius: "50%",
                          background: "var(--primary)",
                          color: "var(--primary-foreground, #ffffff)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontWeight: "700",
                          fontSize: "14px"
                        }}
                      >
                        {(selectedUser.fullName || selectedUser.name || "U").charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div style={{ fontWeight: "700", fontSize: "13.5px", color: "var(--text-primary)" }}>
                          {selectedUser.fullName || selectedUser.name}
                        </div>
                        <div style={{ fontSize: "11.5px", color: "var(--text-secondary)" }}>
                          {selectedUser.email} {selectedUser.phone ? `• ${selectedUser.phone}` : ""}
                        </div>
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <span
                        style={{
                          display: "inline-block",
                          padding: "3px 8px",
                          borderRadius: "6px",
                          fontSize: "10.5px",
                          fontWeight: "700",
                          background: selectedUser.hasAndroid ? "rgba(16, 185, 129, 0.2)" : "rgba(59, 130, 246, 0.15)",
                          color: selectedUser.hasAndroid ? "#10b981" : "#3b82f6"
                        }}
                      >
                        {selectedUser.hasAndroid ? "🟢 Android FCM Ready" : selectedUser.hasWeb ? "💻 Web App" : "⚪ Registered"}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div
                    style={{
                      padding: "12px",
                      background: "rgba(255, 255, 255, 0.02)",
                      borderRadius: "10px",
                      border: "1px dashed var(--border-color)",
                      textAlign: "center",
                      fontSize: "12.5px",
                      color: "var(--text-muted)"
                    }}
                  >
                    No student selected yet. Pick one from the list below.
                  </div>
                )
              )}

              {/* SELECTED MODE TOOLBAR */}
              {audienceMode === "selected" && (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "6px 10px",
                    background: "rgba(255, 255, 255, 0.02)",
                    borderRadius: "8px",
                    border: "1px solid var(--border-color)"
                  }}
                >
                  <span style={{ fontSize: "12px", fontWeight: "600", color: "var(--text-secondary)" }}>
                    {selectedUserIds.length} of {users.length} selected
                  </span>
                  <div style={{ display: "flex", gap: "8px" }}>
                    <button
                      type="button"
                      onClick={handleSelectAllFiltered}
                      style={{
                        padding: "4px 8px",
                        borderRadius: "6px",
                        border: "1px solid var(--primary)",
                        background: "var(--bg-input, rgba(255, 255, 255, 0.04))",
                        color: "var(--primary)",
                        fontSize: "11px",
                        fontWeight: "600",
                        cursor: "pointer"
                      }}
                    >
                      Select All ({users.length})
                    </button>
                    {selectedUserIds.length > 0 && (
                      <button
                        type="button"
                        onClick={handleDeselectAll}
                        style={{
                          padding: "4px 8px",
                          borderRadius: "6px",
                          border: "1px solid var(--border-color)",
                          background: "transparent",
                          color: "var(--text-muted)",
                          fontSize: "11px",
                          cursor: "pointer"
                        }}
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Users List with scroll */}
              <div
                style={{
                  maxHeight: isMobile ? "280px" : "320px",
                  overflowY: "auto",
                  overflowX: "hidden",
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px",
                  paddingRight: "2px",
                  scrollbarWidth: "thin"
                }}
              >
                {loadingUsers ? (
                  <div style={{ padding: "24px", textAlign: "center", color: "var(--text-muted)", fontSize: "13px" }}>
                    <RefreshCw size={18} className="animate-spin" style={{ display: "inline-block", marginRight: "8px" }} />
                    Loading users...
                  </div>
                ) : userFetchError ? (
                  <div style={{ padding: "16px", textAlign: "center", color: "#ef4444", fontSize: "12.5px" }}>
                    ⚠️ {userFetchError}
                  </div>
                ) : users.length === 0 ? (
                  <div style={{ padding: "20px", textAlign: "center", color: "var(--text-muted)", fontSize: "12.5px" }}>
                    No matching students found.
                  </div>
                ) : (
                  users.map((u) => {
                    const isSingleSelected = audienceMode === "single" && selectedUser?._id === u._id;
                    const isMultiSelected = audienceMode === "selected" && selectedUserIds.includes(u._id);
                    const isRowSelected = isSingleSelected || isMultiSelected;

                    return (
                      <div
                        key={u._id}
                        onClick={() => {
                          if (audienceMode === "single") {
                            setSelectedUser(u);
                          } else {
                            toggleSelectUser(u._id);
                          }
                        }}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          padding: isMobile ? "8px 10px" : "10px 12px",
                          borderRadius: "10px",
                          background: isRowSelected ? "var(--bg-input, rgba(255, 255, 255, 0.08))" : "var(--bg-input, rgba(255, 255, 255, 0.02))",
                          border: isRowSelected ? "1.5px solid var(--primary)" : "1px solid var(--border-color)",
                          cursor: "pointer",
                          transition: "all 0.15s ease",
                          width: "100%",
                          boxSizing: "border-box",
                          gap: "8px"
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: "10px", flex: 1, minWidth: 0, overflow: "hidden" }}>
                          {audienceMode === "selected" && (
                            <input
                              type="checkbox"
                              checked={isMultiSelected}
                              onChange={() => toggleSelectUser(u._id)}
                              style={{ accentColor: "var(--primary)", width: "16px", height: "16px", cursor: "pointer", flexShrink: 0 }}
                            />
                          )}
                          <div
                            style={{
                              width: "32px",
                              height: "32px",
                              borderRadius: "50%",
                              background: isRowSelected ? "var(--primary)" : "var(--bg-input, rgba(255, 255, 255, 0.08))",
                              color: isRowSelected ? "var(--primary-foreground, #ffffff)" : "var(--text-secondary)",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontSize: "12px",
                              fontWeight: "700",
                              flexShrink: 0
                            }}
                          >
                            {(u.fullName || u.name || "U").charAt(0).toUpperCase()}
                          </div>
                          <div style={{ minWidth: 0, overflow: "hidden", flex: 1 }}>
                            <div style={{ fontSize: "13px", fontWeight: "600", color: "var(--text-primary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                              {u.fullName || u.name}
                            </div>
                            <div style={{ fontSize: "11px", color: "var(--text-muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                              {u.email}
                            </div>
                          </div>
                        </div>

                        <div style={{ display: "flex", alignItems: "center", gap: "6px", flexShrink: 0 }}>
                          {u.hasAndroid && (
                            <span
                              title="Android device registered with FCM push"
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "3px",
                                padding: "2px 7px",
                                borderRadius: "5px",
                                background: "rgba(16, 185, 129, 0.15)",
                                color: "#10b981",
                                fontSize: "10.5px",
                                fontWeight: "700"
                              }}
                            >
                              <Smartphone size={11} /> Android
                            </span>
                          )}
                          {u.hasWeb && !u.hasAndroid && (
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "3px",
                                padding: "2px 7px",
                                borderRadius: "5px",
                                background: "rgba(59, 130, 246, 0.15)",
                                color: "#3b82f6",
                                fontSize: "10.5px",
                                fontWeight: "600"
                              }}
                            >
                              <Globe size={11} /> Web
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </>
          )}
        </div>

        {/* COLUMN 2: CALL SCRIPT & CONFIGURATION */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "16px",
            padding: "20px",
            background: "var(--bg-card)",
            borderRadius: "16px",
            border: "1px solid var(--border-color)"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <Sparkles size={18} style={{ color: "var(--primary)" }} />
            <h3 style={{ margin: 0, fontSize: "15px", fontWeight: "700", color: "var(--text-primary)" }}>
              Step 2: AI Voice Message & Settings
            </h3>
          </div>

          {/* Quick Preset & Custom Templates */}
          <div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "6px" }}>
              <label style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                Quick Templates:
              </label>
              <button
                type="button"
                onClick={() => setShowSaveDropdown(prev => !prev)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "5px",
                  padding: "3px 8px",
                  borderRadius: "6px",
                  border: showSaveDropdown ? "1px solid var(--primary)" : "1px solid var(--border-color)",
                  background: showSaveDropdown ? "var(--bg-input, rgba(255, 255, 255, 0.08))" : "transparent",
                  color: showSaveDropdown ? "var(--primary)" : "var(--text-secondary)",
                  fontSize: "11px",
                  fontWeight: "600",
                  cursor: "pointer",
                  transition: "all 0.15s ease"
                }}
              >
                <Save size={12} />
                {showSaveDropdown ? "Close Save Menu" : "Save Script / Template"}
              </button>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
              {PRESET_TEMPLATES.map((tmpl) => (
                <button
                  key={tmpl.id}
                  type="button"
                  onClick={() => applyTemplate(tmpl)}
                  style={{
                    padding: "5px 10px",
                    borderRadius: "6px",
                    background: "rgba(255, 255, 255, 0.04)",
                    border: "1px solid var(--border-color)",
                    color: "var(--text-secondary)",
                    fontSize: "11.5px",
                    cursor: "pointer",
                    fontWeight: "500",
                    transition: "all 0.15s ease"
                  }}
                >
                  {tmpl.label}
                </button>
              ))}

              {/* Render custom saved templates */}
              {customTemplates && customTemplates.map((tmpl) => (
                <div
                  key={tmpl.id}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                    padding: "4px 8px",
                    borderRadius: "6px",
                    background: "var(--bg-input, rgba(255, 255, 255, 0.04))",
                    border: "1px solid var(--border-color)",
                    fontSize: "11.5px"
                  }}
                >
                  <button
                    type="button"
                    onClick={() => applyTemplate(tmpl)}
                    style={{
                      background: "none",
                      border: "none",
                      color: "var(--primary)",
                      fontWeight: "600",
                      cursor: "pointer",
                      padding: 0,
                      fontSize: "11.5px"
                    }}
                  >
                    ★ {tmpl.label}
                  </button>
                  <button
                    type="button"
                    title="Delete template"
                    onClick={(e) => handleDeleteCustomTemplate(tmpl.id, e)}
                    style={{
                      background: "none",
                      border: "none",
                      color: "var(--text-muted)",
                      cursor: "pointer",
                      padding: "0 2px",
                      display: "flex",
                      alignItems: "center"
                    }}
                  >
                    <X size={12} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* SAVE SCRIPT DROPDOWN / INLINE CARD */}
          {showSaveDropdown && (
            <div
              style={{
                padding: "14px 16px",
                borderRadius: "10px",
                background: "var(--bg-card)",
                border: "1.5px solid var(--border-color)",
                display: "flex",
                flexDirection: "column",
                gap: "12px"
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <Bookmark size={15} style={{ color: "var(--primary)" }} />
                  <span style={{ fontSize: "13px", fontWeight: "700", color: "var(--text-primary)" }}>
                    Save Current Voice Script
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSaveDropdown(false)}
                  style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer" }}
                >
                  <X size={14} />
                </button>
              </div>

              {/* Option A: Save as named Custom Template */}
              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <span style={{ fontSize: "11.5px", color: "var(--text-secondary)", fontWeight: "600" }}>
                  1. Save as Named Template (Appears in Quick Templates):
                </span>
                <div style={{ display: "flex", gap: "8px" }}>
                  <input
                    type="text"
                    placeholder="e.g. Hindi Exam Followup Script"
                    value={saveTemplateName}
                    onChange={(e) => setSaveTemplateName(e.target.value)}
                    style={{
                      flex: 1,
                      padding: "8px 10px",
                      background: "rgba(255, 255, 255, 0.05)",
                      border: "1px solid var(--border-color)",
                      borderRadius: "6px",
                      color: "var(--text-primary)",
                      fontSize: "12.5px"
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleSaveCustomTemplate}
                    disabled={savingTemplate || !reminderAudioText.trim()}
                    style={{
                      padding: "8px 14px",
                      borderRadius: "6px",
                      border: "none",
                      background: "var(--primary)",
                      color: "var(--primary-foreground, #ffffff)",
                      boxShadow: "0 2px 8px rgba(0, 0, 0, 0.15)",
                      fontWeight: "700",
                      fontSize: "12px",
                      cursor: savingTemplate || !reminderAudioText.trim() ? "not-allowed" : "pointer"
                    }}
                  >
                    {savingTemplate ? "Saving..." : "Save Template"}
                  </button>
                </div>
              </div>

              {/* Option B: Save as Default Hindi or English Script in Voice Settings */}
              <div style={{ display: "flex", flexDirection: "column", gap: "6px", paddingTop: "6px", borderTop: "1px solid rgba(255,255,255,0.06)" }}>
                <span style={{ fontSize: "11.5px", color: "var(--text-secondary)", fontWeight: "600" }}>
                  2. Save Directly to Voice Settings Defaults:
                </span>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                  <button
                    type="button"
                    onClick={() => handleSaveAsDefault("hi")}
                    disabled={savingTemplate || !reminderAudioText.trim()}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      padding: "6px 12px",
                      borderRadius: "6px",
                      border: "1px solid rgba(245, 158, 11, 0.3)",
                      background: "rgba(245, 158, 11, 0.12)",
                      color: "#f59e0b",
                      fontSize: "12px",
                      fontWeight: "600",
                      cursor: savingTemplate || !reminderAudioText.trim() ? "not-allowed" : "pointer"
                    }}
                  >
                    🇮🇳 Set as Default Hindi Script in Voice Settings
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveAsDefault("en")}
                    disabled={savingTemplate || !reminderAudioText.trim()}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      padding: "6px 12px",
                      borderRadius: "6px",
                      border: "1px solid rgba(59, 130, 246, 0.3)",
                      background: "rgba(59, 130, 246, 0.12)",
                      color: "#60a5fa",
                      fontSize: "12px",
                      fontWeight: "600",
                      cursor: savingTemplate || !reminderAudioText.trim() ? "not-allowed" : "pointer"
                    }}
                  >
                    🇬🇧 Set as Default English Script in Voice Settings
                  </button>
                </div>
              </div>

              {templateFeedback && (
                <div
                  style={{
                    padding: "6px 10px",
                    borderRadius: "6px",
                    background: templateFeedback.startsWith("Failed") ? "rgba(239, 68, 68, 0.15)" : "rgba(16, 185, 129, 0.15)",
                    color: templateFeedback.startsWith("Failed") ? "#ef4444" : "#10b981",
                    fontSize: "12px",
                    fontWeight: "600"
                  }}
                >
                  {templateFeedback}
                </div>
              )}
            </div>
          )}

          {/* Call Title */}
          <div>
            <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "var(--text-secondary)", marginBottom: "4px" }}>
              Call Title / Subject:
            </label>
            <input
              type="text"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="e.g. Mock Test Diagnostic & Mentorship Call"
              style={{
                width: "100%",
                padding: "10px 12px",
                background: "rgba(255, 255, 255, 0.04)",
                border: "1px solid var(--border-color)",
                borderRadius: "8px",
                color: "var(--text-primary)",
                fontSize: "13px"
              }}
            />
          </div>

          {/* Script Textarea */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <label style={{ fontSize: "12.5px", fontWeight: "600", color: "var(--text-secondary)" }}>
                  AI Voice Script (Spoken to student):
                </label>
                <button
                  type="button"
                  onClick={() => setShowSaveDropdown(prev => !prev)}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                    padding: "2px 7px",
                    borderRadius: "4px",
                    border: "1px solid var(--border-color)",
                    background: "rgba(255, 255, 255, 0.04)",
                    color: "var(--primary)",
                    fontSize: "11px",
                    fontWeight: "600",
                    cursor: "pointer"
                  }}
                >
                  <Save size={11} /> Save
                </button>
              </div>
              <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                {reminderAudioText.length} / 1000 chars
              </span>
            </div>
            <textarea
              rows={4}
              value={reminderAudioText}
              onChange={(e) => setReminderAudioText(e.target.value)}
              placeholder="Write what the AI voice will speak upon student answering (in Hindi, English, or mixed)..."
              style={{
                width: "100%",
                padding: "10px 12px",
                background: "rgba(255, 255, 255, 0.04)",
                border: "1px solid var(--border-color)",
                borderRadius: "8px",
                color: "var(--text-primary)",
                fontSize: "13px",
                lineHeight: "1.5",
                resize: "vertical"
              }}
            />
            <span style={{ fontSize: "11px", color: "var(--text-muted)", display: "block", marginTop: "3px" }}>
              Placeholders: <code style={{ color: "var(--primary)" }}>{"{studentName}"}</code>, <code style={{ color: "var(--primary)" }}>{"{taskTitle}"}</code>
            </span>
          </div>

          {/* Voice & Language Dropdowns */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            <div>
              <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "var(--text-secondary)", marginBottom: "4px" }}>
                AI Voice:
              </label>
              <select
                value={voice}
                onChange={(e) => setVoice(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 10px",
                  background: "var(--bg-card)",
                  border: "1px solid var(--border-color)",
                  borderRadius: "8px",
                  color: "var(--text-primary)",
                  fontSize: "12.5px"
                }}
              >
                <option value="Aoede">Aoede (Female - Broadcast Tone)</option>
                <option value="Charon">Charon (Male - Deep & Academic)</option>
                <option value="Fenrir">Fenrir (Male - Resonant & Bold)</option>
                <option value="Kore">Kore (Female - Warm Student Guide)</option>
                <option value="Puck">Puck (Male - Dynamic & Energetic)</option>
              </select>
            </div>

            <div>
              <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "var(--text-secondary)", marginBottom: "4px" }}>
                Language:
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 10px",
                  background: "var(--bg-card)",
                  border: "1px solid var(--border-color)",
                  borderRadius: "8px",
                  color: "var(--text-primary)",
                  fontSize: "12.5px"
                }}
              >
                <option value="auto">Auto-Detect</option>
                <option value="en">English</option>
                <option value="hi">Hindi (हिंदी)</option>
              </select>
            </div>
          </div>

          {/* Voice Preview & Saved Audio Controls */}
          <div>
            {(() => {
              const currentSampleText = reminderAudioText
                .replace(/{studentName}/g, selectedUser ? (selectedUser.fullName || selectedUser.name) : "Student")
                .replace(/{taskTitle}/g, taskTitle);
              const provider = voiceSettings?.ttsProvider || "gemini";
              const currentKey = `${provider}|${voice || "Aoede"}|${language}|${currentSampleText}`;
              const isAudioReady = Boolean(previewAudioUrl && cachedAudioKey === currentKey);

              return (
                <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                  <button
                    type="button"
                    onClick={() => handlePreviewAudio(false)}
                    disabled={previewingAudio}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      padding: "8px 14px",
                      borderRadius: "8px",
                      border: isPlayingPreview ? "1px solid var(--primary)" : "1px solid var(--border-color)",
                      background: isPlayingPreview ? "var(--bg-input, rgba(255, 255, 255, 0.08))" : "transparent",
                      color: isPlayingPreview ? "var(--primary)" : "var(--text-secondary)",
                      fontSize: "12.5px",
                      cursor: "pointer",
                      fontWeight: "600",
                      transition: "all 0.15s ease"
                    }}
                  >
                    {previewingAudio ? (
                      <RefreshCw size={14} className="animate-spin" />
                    ) : isPlayingPreview ? (
                      <Square size={14} />
                    ) : (
                      <Play size={14} />
                    )}
                    {isPlayingPreview ? "Stop Preview Audio" : isAudioReady ? "Play Saved Voice Sample" : "Listen Voice Sample"}
                  </button>

                  {/* Regenerate fresh audio from AI button */}
                  {isAudioReady && (
                    <button
                      type="button"
                      onClick={() => handlePreviewAudio(true)}
                      disabled={previewingAudio}
                      title="Regenerate fresh audio from AI provider"
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "5px",
                        padding: "8px 12px",
                        borderRadius: "8px",
                        border: "1px solid var(--border-color)",
                        background: "rgba(255, 255, 255, 0.04)",
                        color: "var(--text-secondary)",
                        fontSize: "12px",
                        cursor: "pointer",
                        fontWeight: "500"
                      }}
                    >
                      <RefreshCw size={12} className={previewingAudio ? "animate-spin" : ""} />
                      <span>Regenerate</span>
                    </button>
                  )}

                  {/* Cache & Cost Indicator Badge */}
                  {isAudioReady && (
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "4px",
                        fontSize: "11px",
                        padding: "3px 8px",
                        borderRadius: "6px",
                        background: isAudioCached ? "rgba(16, 185, 129, 0.12)" : "var(--bg-input, rgba(0, 0, 0, 0.05))",
                        color: isAudioCached ? "#10B981" : "var(--primary)",
                        border: `1px solid ${isAudioCached ? "rgba(16, 185, 129, 0.25)" : "var(--border-color)"}`,
                        fontWeight: 500
                      }}
                    >
                      {isAudioCached ? "✓ Saved Audio (0 API Cost)" : "⚡ Newly Synthesized"}
                    </span>
                  )}
                </div>
              );
            })()}
          </div>
        </div>
      </div>

      {/* DISPATCH CONTROLS & TIMING CARD */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "18px",
          padding: "20px 24px",
          background: "var(--bg-card)",
          borderRadius: "16px",
          border: "1px solid var(--border-color)"
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <Clock size={18} style={{ color: "var(--primary)" }} />
          <h3 style={{ margin: 0, fontSize: "15px", fontWeight: "700", color: "var(--text-primary)" }}>
            Step 3: Call Timing & Immediate Dispatch
          </h3>
        </div>

        {/* Timing Mode Radios */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: "16px" }}>
          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              padding: "10px 18px",
              borderRadius: "10px",
              background: timingMode === "NOW" ? "var(--bg-input, rgba(255, 255, 255, 0.06))" : "var(--bg-input, rgba(255, 255, 255, 0.03))",
              border: timingMode === "NOW" ? "1.5px solid var(--primary)" : "1px solid var(--border-color)",
              cursor: "pointer",
              fontSize: "13px",
              fontWeight: "600",
              color: timingMode === "NOW" ? "var(--text-primary)" : "var(--text-secondary)"
            }}
          >
            <input
              type="radio"
              name="timingMode"
              checked={timingMode === "NOW"}
              onChange={() => setTimingMode("NOW")}
              style={{ accentColor: "var(--primary)" }}
            />
            ⚡ Call Now (Real-Time Dispatch)
          </label>

          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              padding: "10px 18px",
              borderRadius: "10px",
              background: timingMode === "SCHEDULED" ? "var(--bg-input, rgba(255, 255, 255, 0.06))" : "var(--bg-input, rgba(255, 255, 255, 0.03))",
              border: timingMode === "SCHEDULED" ? "1.5px solid var(--primary)" : "1px solid var(--border-color)",
              cursor: "pointer",
              fontSize: "13px",
              fontWeight: "600",
              color: timingMode === "SCHEDULED" ? "var(--text-primary)" : "var(--text-secondary)"
            }}
          >
            <input
              type="radio"
              name="timingMode"
              checked={timingMode === "SCHEDULED"}
              onChange={() => setTimingMode("SCHEDULED")}
              style={{ accentColor: "var(--primary)" }}
            />
            📅 Schedule for Later
          </label>
        </div>

        {/* Date & Time Picker if Scheduled */}
        {timingMode === "SCHEDULED" && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: "16px", alignItems: "center" }}>
            <div>
              <label style={{ display: "block", fontSize: "12px", color: "var(--text-muted)", marginBottom: "4px" }}>
                Date:
              </label>
              <input
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                style={{
                  padding: "8px 12px",
                  borderRadius: "8px",
                  background: "rgba(255, 255, 255, 0.04)",
                  border: "1px solid var(--border-color)",
                  color: "var(--text-primary)",
                  fontSize: "13px"
                }}
              />
            </div>
            <div>
              <label style={{ display: "block", fontSize: "12px", color: "var(--text-muted)", marginBottom: "4px" }}>
                Time:
              </label>
              <input
                type="time"
                value={scheduledTime}
                onChange={(e) => setScheduledTime(e.target.value)}
                style={{
                  padding: "8px 12px",
                  borderRadius: "8px",
                  background: "rgba(255, 255, 255, 0.04)",
                  border: "1px solid var(--border-color)",
                  color: "var(--text-primary)",
                  fontSize: "13px"
                }}
              />
            </div>
          </div>
        )}

        {/* Main Dispatch Action Button */}
        <div style={{ display: "flex", alignItems: "center", gap: "14px", marginTop: "4px", flexWrap: "wrap" }}>
          {(() => {
            const isButtonDisabled =
              submitting ||
              (audienceMode === "single" && !selectedUser) ||
              (audienceMode === "selected" && selectedUserIds.length === 0);

            let buttonLabel = "Call Student Now (Instant Real-Time)";
            if (timingMode === "NOW") {
              if (audienceMode === "all") {
                buttonLabel = `Call All Enrolled Students Now (${totalEnrolledStudents || "All"})`;
              } else if (audienceMode === "selected") {
                buttonLabel = `Call ${selectedUserIds.length} Selected Students Now`;
              } else {
                buttonLabel = "Call Student Now (Instant Real-Time)";
              }
            } else {
              if (audienceMode === "all") {
                buttonLabel = `Schedule Call for All Enrolled Students (${totalEnrolledStudents || "All"})`;
              } else if (audienceMode === "selected") {
                buttonLabel = `Schedule Call for ${selectedUserIds.length} Students`;
              } else {
                buttonLabel = "Schedule AI Voice Call";
              }
            }

            return (
              <button
                type="button"
                onClick={handleDispatchCall}
                disabled={isButtonDisabled}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "10px",
                  padding: "12px 28px",
                  borderRadius: "10px",
                  border: "none",
                  background: isButtonDisabled
                    ? "var(--bg-input, rgba(255, 255, 255, 0.1))"
                    : "var(--primary)",
                  color: isButtonDisabled ? "var(--text-muted)" : "var(--primary-foreground, #ffffff)",
                  fontSize: "14px",
                  fontWeight: "700",
                  cursor: !isButtonDisabled ? "pointer" : "not-allowed",
                  boxShadow: !isButtonDisabled ? "0 4px 16px rgba(0, 0, 0, 0.15)" : "none",
                  transition: "all 0.15s ease"
                }}
              >
                {submitting ? (
                  <>
                    <RefreshCw size={16} className="animate-spin" />
                    Synthesizing Audio & Dispatching Call...
                  </>
                ) : timingMode === "NOW" ? (
                  <>
                    <PhoneCall size={18} />
                    {buttonLabel}
                  </>
                ) : (
                  <>
                    <Calendar size={18} />
                    {buttonLabel}
                  </>
                )}
              </button>
            );
          })()}

          {audienceMode === "single" && !selectedUser && (
            <span style={{ fontSize: "12.5px", color: "var(--text-muted)" }}>
              * Select a student in Step 1 to enable calling
            </span>
          )}
          {audienceMode === "selected" && selectedUserIds.length === 0 && (
            <span style={{ fontSize: "12.5px", color: "var(--text-muted)" }}>
              * Check at least one student in Step 1 to enable calling
            </span>
          )}
          {audienceMode === "all" && (
            <span style={{ fontSize: "12.5px", color: "var(--primary)", fontWeight: "600" }}>
              ⚡ Ready to dispatch call to all {totalEnrolledStudents || "enrolled"} students
            </span>
          )}
        </div>
      </div>

      {/* RECENT CALL SCHEDULES TABLE */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "16px",
          padding: "20px 24px",
          background: "var(--bg-card)",
          borderRadius: "16px",
          border: "1px solid var(--border-color)"
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <h3 style={{ margin: "0 0 2px 0", fontSize: "15px", fontWeight: "700", color: "var(--text-primary)" }}>
              Scheduled & Dispatched Calls Log
            </h3>
            <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
              Real-time monitoring of all automated and manual AI voice call dispatches
            </span>
          </div>

          <button
            type="button"
            onClick={fetchRecentCalls}
            disabled={loadingHistory}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "4px",
              padding: "6px 12px",
              borderRadius: "6px",
              background: "transparent",
              border: "1px solid var(--border-color)",
              color: "var(--text-secondary)",
              fontSize: "12px",
              cursor: "pointer"
            }}
          >
            <RefreshCw size={12} className={loadingHistory ? "animate-spin" : ""} /> Refresh
          </button>
        </div>

        {loadingHistory ? (
          <div style={{ padding: "30px", textAlign: "center", color: "var(--text-muted)", fontSize: "13px" }}>
            <RefreshCw size={16} className="animate-spin" style={{ display: "inline-block", marginRight: "8px" }} />
            Loading call logs...
          </div>
        ) : recentCalls.length === 0 ? (
          <div style={{ padding: "30px", textAlign: "center", color: "var(--text-muted)", fontSize: "13px" }}>
            No calls scheduled yet. Use the form above to dispatch your first AI voice call!
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12.5px", textAlign: "left" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid var(--border-color)", color: "var(--text-muted)" }}>
                  <th style={{ padding: "10px 12px" }}>Recipient</th>
                  <th style={{ padding: "10px 12px" }}>Call Title</th>
                  <th style={{ padding: "10px 12px" }}>Scheduled Time</th>
                  <th style={{ padding: "10px 12px" }}>Status</th>
                  <th style={{ padding: "10px 12px" }}>Voice Audio</th>
                  <th style={{ padding: "10px 12px", textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {recentCalls.slice(0, 25).map((item) => {
                  const isBatch = Boolean(item.isBroadcast && item.batchId);
                  const isExpanded = expandedBatchId === item.batchId;
                  const dateStr = item.scheduledTime ? new Date(item.scheduledTime).toLocaleString() : "Now";

                  let badgeColor = "#94a3b8";
                  let badgeBg = "rgba(148, 163, 184, 0.15)";
                  if (item.status === "DISPATCHED") {
                    badgeColor = "#10b981";
                    badgeBg = "rgba(16, 185, 129, 0.15)";
                  } else if (item.status === "COMPLETED") {
                    badgeColor = "#3b82f6";
                    badgeBg = "rgba(59, 130, 246, 0.15)";
                  } else if (item.status === "PENDING" || item.status === "PROCESSING") {
                    badgeColor = "#f59e0b";
                    badgeBg = "rgba(245, 158, 11, 0.15)";
                  } else if (item.status === "FAILED") {
                    badgeColor = "#ef4444";
                    badgeBg = "rgba(239, 68, 68, 0.15)";
                  }

                  // 1. BROADCAST BATCH SUMMARY ROW
                  if (isBatch) {
                    const totalStudents = item.broadcastTotal || item.stats?.total || 1;
                    const batchState = batchDetails[item.batchId];
                    const batchRecipients = batchState?.data?.recipients || [];

                    // Filter recipients by search and status filter inside expanded drawer
                    const filteredRecipients = batchRecipients.filter((rec) => {
                      const name = rec.user?.fullName || rec.user?.name || "Student";
                      const email = rec.user?.email || "";
                      const phone = rec.user?.phone || "";
                      const matchesSearch =
                        !batchSearch ||
                        name.toLowerCase().includes(batchSearch.toLowerCase()) ||
                        email.toLowerCase().includes(batchSearch.toLowerCase()) ||
                        phone.includes(batchSearch);
                      const matchesStatus =
                        batchStatusFilter === "ALL" ||
                        (rec.status || "").toUpperCase() === batchStatusFilter;
                      return matchesSearch && matchesStatus;
                    });

                    return (
                      <React.Fragment key={item.batchId}>
                        <tr
                          onClick={() => toggleExpandBatch(item.batchId)}
                          style={{
                            borderBottom: isExpanded ? "none" : "1px solid rgba(255, 255, 255, 0.05)",
                            background: isExpanded ? "rgba(99, 102, 241, 0.05)" : "transparent",
                            cursor: "pointer",
                            transition: "background 0.15s ease"
                          }}
                        >
                          <td style={{ padding: "14px 12px" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                              <div
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  width: "28px",
                                  height: "28px",
                                  borderRadius: "6px",
                                  background: "rgba(99, 102, 241, 0.15)",
                                  color: "var(--primary)"
                                }}
                              >
                                <Radio size={14} />
                              </div>
                              <div>
                                <div style={{ fontWeight: "700", color: "var(--text-primary)", display: "flex", alignItems: "center", gap: "6px" }}>
                                  {item.targetAudience === "all" ? "All Enrolled Students" : "Selected Students Batch"}
                                  <span
                                    style={{
                                      fontSize: "10.5px",
                                      padding: "1px 6px",
                                      borderRadius: "4px",
                                      background: "var(--primary)",
                                      color: "var(--primary-foreground)",
                                      fontWeight: "700"
                                    }}
                                  >
                                    Broadcast
                                  </span>
                                  {item.isDemoPreview && (
                                    <span
                                      style={{
                                        fontSize: "10px",
                                        padding: "1px 6px",
                                        borderRadius: "4px",
                                        background: "rgba(245, 158, 11, 0.18)",
                                        color: "#f59e0b",
                                        fontWeight: "700"
                                      }}
                                    >
                                      UI Demo
                                    </span>
                                  )}
                                </div>
                                <div style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "2px" }}>
                                  {item.sampleUsers && item.sampleUsers.length > 0
                                    ? `Recipients: ${item.sampleUsers.map(u => u.name).join(", ")}${totalStudents > item.sampleUsers.length ? " + others" : ""}`
                                    : "Consolidated campaign"}
                                </div>
                              </div>
                            </div>
                          </td>

                          <td style={{ padding: "14px 12px", maxWidth: "220px" }}>
                            <div style={{ fontWeight: "600", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                              {item.taskTitle}
                            </div>
                            <div style={{ fontSize: "11px", color: "var(--text-muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                              {item.reminderAudioText}
                            </div>
                          </td>

                          <td style={{ padding: "14px 12px", color: "var(--text-secondary)" }}>
                            {dateStr}
                          </td>

                          <td style={{ padding: "14px 12px" }}>
                            <div>
                              <span
                                style={{
                                  display: "inline-block",
                                  padding: "3px 8px",
                                  borderRadius: "5px",
                                  fontSize: "11px",
                                  fontWeight: "700",
                                  background: badgeBg,
                                  color: badgeColor
                                }}
                              >
                                {item.status}
                              </span>
                              {item.stats && (
                                <div style={{ display: "flex", gap: "6px", fontSize: "10px", marginTop: "4px", color: "var(--text-muted)" }}>
                                  {item.stats.completed > 0 && <span style={{ color: "#3b82f6" }}>✓ {item.stats.completed} Done</span>}
                                  {item.stats.dispatched > 0 && <span style={{ color: "#10b981" }}>⚡ {item.stats.dispatched} Dispatched</span>}
                                  {item.stats.failed > 0 && <span style={{ color: "#ef4444" }}>✕ {item.stats.failed} Failed</span>}
                                </div>
                              )}
                            </div>
                          </td>

                          <td style={{ padding: "14px 12px" }}>
                            <span style={{ fontSize: "11.5px", color: "var(--text-secondary)" }}>
                              {item.preGeneratedAudioStatus === "READY"
                                ? `Ready (${item.audioDurationSeconds || 0}s)`
                                : item.preGeneratedAudioStatus || "Ready"}
                            </span>
                          </td>

                          <td style={{ padding: "14px 12px", textAlign: "right", whiteSpace: "nowrap" }}>
                            <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: "6px" }}>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleExpandBatch(item.batchId);
                                }}
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "4px",
                                  padding: "5px 10px",
                                  borderRadius: "6px",
                                  border: "1px solid var(--border-color)",
                                  background: isExpanded ? "var(--primary)" : "rgba(255, 255, 255, 0.04)",
                                  color: isExpanded ? "var(--primary-foreground)" : "var(--text-primary)",
                                  fontSize: "11.5px",
                                  fontWeight: "600",
                                  cursor: "pointer",
                                  transition: "all 0.15s ease"
                                }}
                              >
                                {isExpanded ? (
                                  <>
                                    <ChevronUp size={13} />
                                    Hide Students
                                  </>
                                ) : (
                                  <>
                                    <ChevronDown size={13} />
                                    View Students
                                  </>
                                )}
                              </button>
                            </div>
                          </td>
                        </tr>

                        {/* 2. EXPANDABLE SUB-DRAWER: ALL STUDENT CALL LOGS */}
                        {isExpanded && (
                          <tr style={{ background: "rgba(99, 102, 241, 0.03)" }}>
                            <td colSpan={6} style={{ padding: "0 14px 20px 14px", borderBottom: "1px solid rgba(255, 255, 255, 0.08)" }}>
                              <div
                                style={{
                                  background: "var(--bg-body, rgba(0, 0, 0, 0.3))",
                                  border: "1px solid var(--border-color)",
                                  borderRadius: "12px",
                                  padding: "16px 20px"
                                }}
                              >
                                {/* Drawer Top Bar: Search & Status Filters */}
                                <div
                                  style={{
                                    display: "flex",
                                    justifyContent: "space-between",
                                    alignItems: "center",
                                    gap: "12px",
                                    flexWrap: "wrap",
                                    marginBottom: "14px"
                                  }}
                                >
                                  <div style={{ display: "flex", alignItems: "center", gap: "8px", flex: 1, minWidth: "220px" }}>
                                    <div
                                      style={{
                                        display: "flex",
                                        alignItems: "center",
                                        gap: "8px",
                                        width: "100%",
                                        maxWidth: "360px",
                                        padding: "6px 10px",
                                        borderRadius: "8px",
                                        background: "rgba(255, 255, 255, 0.04)",
                                        border: "1px solid var(--border-color)"
                                      }}
                                    >
                                      <Search size={13} style={{ color: "var(--text-muted)" }} />
                                      <input
                                        type="text"
                                        placeholder="Search student by name, email, or phone..."
                                        value={batchSearch}
                                        onChange={(e) => {
                                          setBatchSearch(e.target.value);
                                          setBatchPage(1);
                                        }}
                                        style={{
                                          background: "transparent",
                                          border: "none",
                                          color: "var(--text-primary)",
                                          fontSize: "12px",
                                          width: "100%",
                                          outline: "none"
                                        }}
                                      />
                                      {batchSearch && (
                                        <X
                                          size={13}
                                          style={{ cursor: "pointer", color: "var(--text-muted)" }}
                                          onClick={() => {
                                            setBatchSearch("");
                                            setBatchPage(1);
                                          }}
                                        />
                                      )}
                                    </div>
                                  </div>

                                  {/* Filter chips */}
                                  <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                                    <span style={{ fontSize: "11px", color: "var(--text-muted)", marginRight: "2px" }}>
                                      Filter:
                                    </span>
                                    {["ALL", "COMPLETED", "DISPATCHED", "PENDING", "FAILED"].map((st) => (
                                      <button
                                        key={st}
                                        type="button"
                                        onClick={() => {
                                          setBatchStatusFilter(st);
                                          setBatchPage(1);
                                        }}
                                        style={{
                                          padding: "3px 8px",
                                          borderRadius: "6px",
                                          border: batchStatusFilter === st ? "1px solid var(--primary)" : "1px solid var(--border-color)",
                                          background: batchStatusFilter === st ? "var(--primary)" : "transparent",
                                          color: batchStatusFilter === st ? "var(--primary-foreground)" : "var(--text-secondary)",
                                          fontSize: "11px",
                                          fontWeight: "600",
                                          cursor: "pointer"
                                        }}
                                      >
                                        {st}
                                      </button>
                                    ))}
                                  </div>
                                </div>

                                {/* Loading / Error / Table Content */}
                                {batchState?.loading ? (
                                  <div style={{ padding: "20px", textAlign: "center", color: "var(--text-muted)", fontSize: "12px" }}>
                                    <RefreshCw size={14} className="animate-spin" style={{ display: "inline-block", marginRight: "6px" }} />
                                    Loading student call logs...
                                  </div>
                                ) : batchState?.error ? (
                                  <div style={{ padding: "14px", color: "#ef4444", fontSize: "12px", textAlign: "center" }}>
                                    {batchState.error}
                                  </div>
                                ) : filteredRecipients.length === 0 ? (
                                  <div style={{ padding: "16px", color: "var(--text-muted)", fontSize: "12px", textAlign: "center" }}>
                                    No student calls found matching your filter criteria.
                                  </div>
                                ) : (() => {
                                  const pageSize = 20;
                                  const totalPages = Math.ceil(filteredRecipients.length / pageSize) || 1;
                                  const safePage = Math.min(Math.max(batchPage, 1), totalPages);
                                  const startIdx = (safePage - 1) * pageSize;
                                  const endIdx = Math.min(startIdx + pageSize, filteredRecipients.length);
                                  const displayedRecipients = filteredRecipients.slice(startIdx, endIdx);

                                  return (
                                    <>
                                      <div style={{ maxHeight: "320px", overflowY: "auto" }}>
                                        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                                          <thead>
                                            <tr style={{ borderBottom: "1px solid var(--border-color)", color: "var(--text-muted)" }}>
                                              <th style={{ padding: "6px 8px" }}>Student</th>
                                              <th style={{ padding: "6px 8px" }}>Phone Number</th>
                                              <th style={{ padding: "6px 8px" }}>Status</th>
                                              <th style={{ padding: "6px 8px" }}>Voice Audio</th>
                                              <th style={{ padding: "6px 8px", textAlign: "right" }}>Scheduled / Dispatched</th>
                                            </tr>
                                          </thead>
                                          <tbody>
                                            {displayedRecipients.map((rec) => {
                                              const rName = rec.user?.fullName || rec.user?.name || "Student";
                                              const rEmail = rec.user?.email || "";
                                              const rPhone = rec.user?.phone ? `+91 ${rec.user.phone}` : "No phone registered";

                                              let recBadgeColor = "#94a3b8";
                                              let recBadgeBg = "rgba(148, 163, 184, 0.15)";
                                              if (rec.status === "DISPATCHED") {
                                                recBadgeColor = "#10b981";
                                                recBadgeBg = "rgba(16, 185, 129, 0.15)";
                                              } else if (rec.status === "COMPLETED") {
                                                recBadgeColor = "#3b82f6";
                                                recBadgeBg = "rgba(59, 130, 246, 0.15)";
                                              } else if (rec.status === "PENDING" || rec.status === "PROCESSING") {
                                                recBadgeColor = "#f59e0b";
                                                recBadgeBg = "rgba(245, 158, 11, 0.15)";
                                              } else if (rec.status === "FAILED") {
                                                recBadgeColor = "#ef4444";
                                                recBadgeBg = "rgba(239, 68, 68, 0.15)";
                                              }

                                              return (
                                                <tr
                                                  key={rec._id}
                                                  style={{
                                                    borderBottom: "1px solid rgba(255, 255, 255, 0.03)"
                                                  }}
                                                >
                                                  <td style={{ padding: "8px" }}>
                                                    <div style={{ fontWeight: "600", color: "var(--text-primary)" }}>{rName}</div>
                                                    <div style={{ fontSize: "10.5px", color: "var(--text-muted)" }}>{rEmail}</div>
                                                  </td>
                                                  <td style={{ padding: "8px", color: "var(--text-secondary)" }}>
                                                    {rPhone}
                                                  </td>
                                                  <td style={{ padding: "8px" }}>
                                                    <span
                                                      style={{
                                                        display: "inline-block",
                                                        padding: "2px 6px",
                                                        borderRadius: "4px",
                                                        fontSize: "10.5px",
                                                        fontWeight: "700",
                                                        background: recBadgeBg,
                                                        color: recBadgeColor
                                                      }}
                                                    >
                                                      {rec.status}
                                                    </span>
                                                  </td>
                                                  <td style={{ padding: "8px", color: "var(--text-secondary)" }}>
                                                    {rec.preGeneratedAudioStatus === "READY"
                                                      ? `Ready (${rec.audioDurationSeconds || 0}s)`
                                                      : rec.preGeneratedAudioStatus || "Pending"}
                                                  </td>
                                                  <td style={{ padding: "8px", textAlign: "right", color: "var(--text-muted)", fontSize: "11px" }}>
                                                    {rec.scheduledTime ? new Date(rec.scheduledTime).toLocaleTimeString() : "Now"}
                                                  </td>
                                                </tr>
                                              );
                                            })}
                                          </tbody>
                                        </table>
                                      </div>

                                      {/* Drawer Pagination & Summary Footer */}
                                      <div
                                        style={{
                                          marginTop: "12px",
                                          paddingTop: "10px",
                                          borderTop: "1px solid var(--border-color)",
                                          fontSize: "12px",
                                          color: "var(--text-muted)",
                                          display: "flex",
                                          justifyContent: "space-between",
                                          alignItems: "center",
                                          flexWrap: "wrap",
                                          gap: "10px"
                                        }}
                                      >
                                        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                                          <span>
                                            Showing <strong style={{ color: "var(--text-primary)" }}>{filteredRecipients.length === 0 ? 0 : startIdx + 1}–{endIdx}</strong> of{" "}
                                            <strong style={{ color: "var(--text-primary)" }}>{filteredRecipients.length}</strong> students
                                          </span>
                                          {filteredRecipients.length !== totalStudents && (
                                            <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                                              ({totalStudents} total in campaign)
                                            </span>
                                          )}
                                        </div>

                                        {totalPages > 1 && (
                                          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                                            <button
                                              type="button"
                                              onClick={() => setBatchPage((p) => Math.max(p - 1, 1))}
                                              disabled={safePage <= 1}
                                              style={{
                                                display: "inline-flex",
                                                alignItems: "center",
                                                gap: "4px",
                                                padding: "4px 10px",
                                                borderRadius: "6px",
                                                border: "1px solid var(--border-color)",
                                                background: safePage <= 1 ? "transparent" : "rgba(255, 255, 255, 0.05)",
                                                color: safePage <= 1 ? "var(--text-muted)" : "var(--text-primary)",
                                                cursor: safePage <= 1 ? "not-allowed" : "pointer",
                                                opacity: safePage <= 1 ? 0.4 : 1,
                                                fontSize: "11.5px",
                                                fontWeight: "600",
                                                transition: "all 0.15s ease"
                                              }}
                                            >
                                              <ChevronLeft size={13} /> Prev 20
                                            </button>

                                            {/* Page indicator pills */}
                                            {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                                              <button
                                                key={pageNum}
                                                type="button"
                                                onClick={() => setBatchPage(pageNum)}
                                                style={{
                                                  minWidth: "26px",
                                                  height: "26px",
                                                  padding: "0 6px",
                                                  borderRadius: "6px",
                                                  border: safePage === pageNum ? "1px solid var(--primary)" : "1px solid var(--border-color)",
                                                  background: safePage === pageNum ? "var(--primary)" : "transparent",
                                                  color: safePage === pageNum ? "var(--primary-foreground)" : "var(--text-secondary)",
                                                  fontSize: "11px",
                                                  fontWeight: safePage === pageNum ? "700" : "500",
                                                  cursor: "pointer",
                                                  transition: "all 0.15s ease"
                                                }}
                                              >
                                                {pageNum}
                                              </button>
                                            ))}

                                            <button
                                              type="button"
                                              onClick={() => setBatchPage((p) => Math.min(p + 1, totalPages))}
                                              disabled={safePage >= totalPages}
                                              style={{
                                                display: "inline-flex",
                                                alignItems: "center",
                                                gap: "4px",
                                                padding: "4px 10px",
                                                borderRadius: "6px",
                                                border: "1px solid var(--border-color)",
                                                background: safePage >= totalPages ? "transparent" : "rgba(255, 255, 255, 0.05)",
                                                color: safePage >= totalPages ? "var(--text-muted)" : "var(--text-primary)",
                                                cursor: safePage >= totalPages ? "not-allowed" : "pointer",
                                                opacity: safePage >= totalPages ? 0.4 : 1,
                                                fontSize: "11.5px",
                                                fontWeight: "600",
                                                transition: "all 0.15s ease"
                                              }}
                                            >
                                              Next 20 <ChevronRight size={13} />
                                            </button>
                                          </div>
                                        )}

                                        <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                                          Batch ID: <code style={{ color: "var(--primary)" }}>{item.batchId}</code>
                                        </span>
                                      </div>
                                    </>
                                  );
                                })()}
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  }

                  // 3. SINGLE STUDENT CALL ROW (Legacy & Individual Calls)
                  const studentName = item.user?.fullName || item.user?.name || "Student";
                  const studentEmail = item.user?.email || "";

                  return (
                    <tr
                      key={item._id}
                      style={{
                        borderBottom: "1px solid rgba(255, 255, 255, 0.04)",
                        color: "var(--text-primary)"
                      }}
                    >
                      <td style={{ padding: "12px" }}>
                        <div style={{ fontWeight: "600" }}>{studentName}</div>
                        <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>{studentEmail}</div>
                      </td>
                      <td style={{ padding: "12px", maxWidth: "220px" }}>
                        <div style={{ fontWeight: "500", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {item.taskTitle}
                        </div>
                        <div style={{ fontSize: "11px", color: "var(--text-muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {item.reminderAudioText}
                        </div>
                      </td>
                      <td style={{ padding: "12px", color: "var(--text-secondary)" }}>
                        {dateStr}
                      </td>
                      <td style={{ padding: "12px" }}>
                        <span
                          style={{
                            display: "inline-block",
                            padding: "3px 8px",
                            borderRadius: "5px",
                            fontSize: "11px",
                            fontWeight: "700",
                            background: badgeBg,
                            color: badgeColor
                          }}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td style={{ padding: "12px" }}>
                        <span style={{ fontSize: "11.5px", color: "var(--text-secondary)" }}>
                          {item.preGeneratedAudioStatus === "READY"
                            ? `Ready (${item.audioDurationSeconds || 0}s)`
                            : item.preGeneratedAudioStatus || "Pending"}
                        </span>
                      </td>
                      <td style={{ padding: "12px", textAlign: "right", whiteSpace: "nowrap" }}>
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: "6px" }}>
                          {item.status === "PENDING" ? (
                            <button
                              type="button"
                              onClick={() => handleCancelSchedule(item._id)}
                              style={{
                                padding: "4px 8px",
                                borderRadius: "6px",
                                border: "1px solid rgba(239, 68, 68, 0.3)",
                                background: "rgba(239, 68, 68, 0.1)",
                                color: "#ef4444",
                                fontSize: "11px",
                                fontWeight: "600",
                                cursor: "pointer"
                              }}
                            >
                              Cancel
                            </button>
                          ) : (
                            <button
                              type="button"
                              title="Re-call student (populate into form)"
                              onClick={() => handleReCall(item)}
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "4px",
                                padding: "4px 8px",
                                borderRadius: "6px",
                                border: "1px solid var(--border-color)",
                                background: "rgba(255, 255, 255, 0.05)",
                                color: "var(--text-primary)",
                                fontSize: "11px",
                                fontWeight: "600",
                                cursor: "pointer",
                                transition: "all 0.15s ease"
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.borderColor = "var(--primary)";
                                e.currentTarget.style.color = "var(--primary)";
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.borderColor = "var(--border-color)";
                                e.currentTarget.style.color = "var(--text-primary)";
                              }}
                            >
                              <RefreshCw size={11} /> Re-call
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* CUSTOM RE-CALL POPUP MODAL CONTAINER */}
      {recallModalItem && (
        <div
          onClick={() => !recallingInProgress && setRecallModalItem(null)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0, 0, 0, 0.75)",
            backdropFilter: "blur(6px)",
            zIndex: 99999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px"
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "480px",
              background: "var(--bg-card, #13141f)",
              borderRadius: "16px",
              border: "1px solid var(--border-color, rgba(255, 255, 255, 0.12))",
              boxShadow: "0 24px 60px rgba(0, 0, 0, 0.6)",
              display: "flex",
              flexDirection: "column",
              gap: "18px",
              padding: "24px"
            }}
          >
            {/* Modal Header */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <div
                  style={{
                    width: "38px",
                    height: "38px",
                    borderRadius: "10px",
                    background: "rgba(99, 102, 241, 0.15)",
                    color: "var(--primary)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center"
                  }}
                >
                  <PhoneCall size={18} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "700", color: "var(--text-primary)" }}>
                    Re-call Student
                  </h3>
                  <p style={{ margin: "2px 0 0 0", fontSize: "12px", color: "var(--text-muted)" }}>
                    Dispatch real-time AI voice reminder call
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => !recallingInProgress && setRecallModalItem(null)}
                disabled={recallingInProgress}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "var(--text-muted)",
                  cursor: "pointer",
                  padding: "4px",
                  display: "flex",
                  alignItems: "center",
                  borderRadius: "6px"
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Recipient Student Card */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                padding: "12px 14px",
                borderRadius: "10px",
                background: "var(--bg-input, rgba(255, 255, 255, 0.04))",
                border: "1px solid var(--border-color)"
              }}
            >
              <div
                style={{
                  width: "38px",
                  height: "38px",
                  borderRadius: "50%",
                  background: "var(--primary)",
                  color: "var(--primary-foreground)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: "700",
                  fontSize: "14px"
                }}
              >
                {(recallModalItem.user?.fullName || recallModalItem.user?.name || "S").charAt(0).toUpperCase()}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: "700", fontSize: "14px", color: "var(--text-primary)" }}>
                  {recallModalItem.user?.fullName || recallModalItem.user?.name || "Student"}
                </div>
                <div style={{ fontSize: "11.5px", color: "var(--text-muted)" }}>
                  {recallModalItem.user?.email || "No email"}
                  {recallModalItem.user?.phone ? ` • +91 ${recallModalItem.user.phone}` : ""}
                </div>
              </div>
            </div>

            {/* Call Meta & Spoken Message */}
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "12px" }}>
                <span style={{ color: "var(--text-muted)" }}>Call Title:</span>
                <span style={{ fontWeight: "600", color: "var(--text-primary)" }}>
                  {recallModalItem.taskTitle || "AI Voice Call"}
                </span>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "12px" }}>
                <span style={{ color: "var(--text-muted)" }}>Voice & Language:</span>
                <span style={{ fontWeight: "600", color: "var(--text-primary)" }}>
                  {recallModalItem.voice || "Aoede"} ({recallModalItem.language === "hi" ? "Hindi" : recallModalItem.language === "en" ? "English" : "Auto"})
                </span>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "11.5px", color: "var(--text-muted)", marginBottom: "4px" }}>
                  Spoken Voice Message:
                </label>
                <div
                  style={{
                    padding: "10px 12px",
                    borderRadius: "8px",
                    background: "rgba(255, 255, 255, 0.03)",
                    border: "1px solid var(--border-color)",
                    color: "var(--text-secondary)",
                    fontSize: "12px",
                    lineHeight: "1.5",
                    maxHeight: "90px",
                    overflowY: "auto"
                  }}
                >
                  {recallModalItem.reminderAudioText || "Standard AI Voice study reminder message."}
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "flex-end",
                gap: "10px",
                marginTop: "6px",
                paddingTop: "14px",
                borderTop: "1px solid var(--border-color)"
              }}
            >
              <button
                type="button"
                onClick={() => !recallingInProgress && setRecallModalItem(null)}
                disabled={recallingInProgress}
                style={{
                  padding: "8px 14px",
                  borderRadius: "8px",
                  border: "1px solid var(--border-color)",
                  background: "transparent",
                  color: "var(--text-secondary)",
                  fontSize: "12.5px",
                  fontWeight: "600",
                  cursor: "pointer"
                }}
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleEditRecallInForm}
                disabled={recallingInProgress}
                style={{
                  padding: "8px 14px",
                  borderRadius: "8px",
                  border: "1px solid var(--border-color)",
                  background: "rgba(255, 255, 255, 0.05)",
                  color: "var(--text-primary)",
                  fontSize: "12.5px",
                  fontWeight: "600",
                  cursor: "pointer"
                }}
              >
                Edit in Form
              </button>

              <button
                type="button"
                onClick={handleConfirmRecallImmediate}
                disabled={recallingInProgress}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "8px 16px",
                  borderRadius: "8px",
                  border: "none",
                  background: "var(--primary)",
                  color: "var(--primary-foreground, #ffffff)",
                  fontSize: "12.5px",
                  fontWeight: "700",
                  cursor: recallingInProgress ? "wait" : "pointer",
                  boxShadow: "0 4px 14px rgba(0, 0, 0, 0.2)"
                }}
              >
                {recallingInProgress ? (
                  <>
                    <RefreshCw size={13} className="animate-spin" />
                    Calling...
                  </>
                ) : (
                  <>
                    <PhoneCall size={13} />
                    Call Now
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

