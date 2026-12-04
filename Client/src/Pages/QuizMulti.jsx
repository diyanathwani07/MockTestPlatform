import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation, useParams, useSearchParams } from "react-router-dom";
import axios from "axios";
import { useTheme } from "../context/ThemeContext";
import { usePreview } from "../context/PreviewContext";
import { Sun, Moon, Clock, Bookmark, ArrowLeft, ArrowRight, LayoutGrid, CheckCircle, Trash2, Info, X, FileText, Calendar } from "lucide-react";
import MathRenderer from "../components/MathRenderer";
import Logo from "../components/Logo";
import ThemeToggle from "../components/ThemeToggle";
import "../css/Quiz.css";

function QuizMulti({ initialQuizData = null, initialAttemptId = null, isPreviewProp = false }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { quizId: paramQuizId } = useParams();
  const [searchParams] = useSearchParams();

  const isPreview = isPreviewProp || (searchParams.get("preview") === "true" && localStorage.getItem("role") === "admin");
  const quizId = location.state?.quizId || paramQuizId || initialQuizData?._id;

  const [examName, setExamName] = useState(location.state?.examName || location.state?.subject || "Live Examination");
  const [quizTitle, setQuizTitle] = useState(location.state?.quizTitle || "Mock Test");
  const [examSubject, setExamSubject] = useState(location.state?.subject || localStorage.getItem("lastExamTaken") || "General Studies");
  const [globalDuration, setGlobalDuration] = useState(location.state?.duration || 30);

  const storedUser = JSON.parse(localStorage.getItem("user") || "{}");
  const candidateName = storedUser.fullName || "Registered Aspirant";

  const [pageLoading, setPageLoading] = useState(true);
  
  // Section states
  const [sections, setSections] = useState([]);
  const [currentSectionIndex, setCurrentSectionIndex] = useState(0);
  
  // Inside a section, we have an array of questions.
  const [currentQuestions, setCurrentQuestions] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);

  // userAnswers maps sectionId -> questionId -> answer
  const [userAnswers, setUserAnswers] = useState({});
  const [reviewQuestions, setReviewQuestions] = useState({});
  const [visitedQuestions, setVisitedQuestions] = useState({});

  // Timers
  const [globalTimeLeft, setGlobalTimeLeft] = useState(globalDuration * 60);
  const [sectionTimeLeft, setSectionTimeLeft] = useState(null); // null if global only
  const [sectionTimeSpent, setSectionTimeSpent] = useState({}); // sectionId -> seconds

  // --- Phase 2: Precision Timing Engine State & Refs ---
  const [questionTimeSpent, setQuestionTimeSpent] = useState({}); // questionId -> seconds
  const [questionVisitCount, setQuestionVisitCount] = useState({}); // questionId -> visit count

  // Synchronous refs to avoid stale closure / race condition bugs
  const questionTimeSpentRef = useRef({});
  const questionVisitCountRef = useRef({});
  const sectionTimeSpentRef = useRef({});
  const activeQuestionIdRef = useRef(null);
  const activeSectionIdRef = useRef(null);
  const activeDwellStartTimeRef = useRef(null);
  const examDeadlineRef = useRef(null);
  const sectionDeadlineRef = useRef(null);
  const storageKeyRef = useRef(null);
  const isBreakTimeRef = useRef(false);
  const isSubmittedRef = useRef(false);
  const isSubmittingRef = useRef(false);

  // Auto-redirect if quiz was already completed in this browser session (prevents re-entry on browser back)
  useEffect(() => {
    if (quizId && sessionStorage.getItem(`exam_completed_${quizId}`)) {
      navigate("/dashboard/exams", { replace: true });
    }
  }, [quizId, navigate]);

  // Anti-cheat
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showWarning, setShowWarning] = useState(false);
  const [warningMsg, setWarningMsg] = useState("");
  const [violations, setViolations] = useState(0);
  const MAX_VIOLATIONS = 3;
  const [showResultAfterSubmission, setShowResultAfterSubmission] = useState(true);
  const [isSubmittedSuccessfully, setIsSubmittedSuccessfully] = useState(false);
  const [finalTimeTaken, setFinalTimeTaken] = useState(0);
  
  const [showPaletteMobile, setShowPaletteMobile] = useState(false);
  // UI States imported from legacy Quiz.jsx
  const [showInstructionsModal, setShowInstructionsModal] = useState(false);
  const [palettePage, setPalettePage] = useState(0);
  const itemsPerPage = 25;
  const [lockPreviousQuestions, setLockPreviousQuestions] = useState(false);
  const [enablePerQuestionTimer, setEnablePerQuestionTimer] = useState(false);
  const [timePerQuestion, setTimePerQuestion] = useState(0);
  const [questionTimeLeft, setQuestionTimeLeft] = useState(0);
  const [breakBetweenSections, setBreakBetweenSections] = useState(0);
  const [isBreakTime, setIsBreakTime] = useState(false);
  const [breakTimeLeft, setBreakTimeLeft] = useState(0);
  const [showTimerTooltip, setShowTimerTooltip] = useState(false);
  const [attemptId, setAttemptId] = useState(initialAttemptId || null);

  // Helper for stable question ID (Constraint 1)
  const getStableQuestionId = (q, secId, qIdx) => {
    return q?._id?.toString() || q?.id?.toString() || `${secId}_${qIdx}`;
  };

  // Helper to persist timing progress into localStorage for refresh recovery
  const saveTimingsToStorage = () => {
    const key = storageKeyRef.current;
    if (!key) return;
    try {
      const payload = {
        questionTimeSpent: questionTimeSpentRef.current,
        questionVisitCount: questionVisitCountRef.current,
        sectionTimeSpent: sectionTimeSpentRef.current,
        userAnswers,
        lastSavedAt: Date.now()
      };
      localStorage.setItem(key, JSON.stringify(payload));
    } catch (e) {
      console.warn("Failed to persist exam timings to localStorage:", e);
    }
  };

  // Commit current dwell time up to this millisecond
  const commitCurrentDwellTime = () => {
    if (!activeDwellStartTimeRef.current || isBreakTimeRef.current || isSubmittedRef.current) return;
    const now = Date.now();
    const elapsedSec = Math.max(0, (now - activeDwellStartTimeRef.current) / 1000);
    const qId = activeQuestionIdRef.current;
    const secId = activeSectionIdRef.current;

    if (qId && elapsedSec > 0) {
      const prev = questionTimeSpentRef.current[qId] || 0;
      const updated = Number((prev + elapsedSec).toFixed(1));
      questionTimeSpentRef.current[qId] = updated;
      setQuestionTimeSpent({ ...questionTimeSpentRef.current });
    }

    if (secId && elapsedSec > 0) {
      const prevSec = sectionTimeSpentRef.current[secId] || 0;
      const updatedSec = Number((prevSec + elapsedSec).toFixed(1));
      sectionTimeSpentRef.current[secId] = updatedSec;
      setSectionTimeSpent({ ...sectionTimeSpentRef.current });
    }

    // Advance dwell start time to now if still active and not backgrounded
    if (!document.hidden && !isBreakTimeRef.current && !isSubmittedRef.current) {
      activeDwellStartTimeRef.current = now;
    } else {
      activeDwellStartTimeRef.current = null;
    }

    saveTimingsToStorage();
  };

  // Set active question and update visit count
  const activateQuestion = (secIdx, qIdx, sectionsList = sections) => {
    commitCurrentDwellTime();
    const sec = sectionsList[secIdx];
    if (!sec) return;
    const secId = sec._id?.toString();
    const q = sec.flatQuestions?.[qIdx];
    const qId = q ? getStableQuestionId(q, secId, qIdx) : null;

    if (qId && qId !== activeQuestionIdRef.current) {
      const visits = (questionVisitCountRef.current[qId] || 0) + 1;
      questionVisitCountRef.current[qId] = visits;
      setQuestionVisitCount({ ...questionVisitCountRef.current });
      activeQuestionIdRef.current = qId;
    }
    activeSectionIdRef.current = secId;

    if (!document.hidden && !isBreakTimeRef.current && !isSubmittedRef.current) {
      activeDwellStartTimeRef.current = Date.now();
    }
    saveTimingsToStorage();
  };

  useEffect(() => {
    if (location.state?.subject) {
      localStorage.setItem("lastExamTaken", location.state.subject);
    }
    if (initialQuizData) {
      initQuizData(initialQuizData, initialAttemptId);
    } else {
      fetchQuizData();
    }
  }, [quizId]);

  const initQuizData = (data, resolvedAttemptId) => {
    const finalAttemptId = resolvedAttemptId || data.attemptId || attemptId;
    if (finalAttemptId) {
      setAttemptId(finalAttemptId);
    }
    storageKeyRef.current = `prepmark_exam_timings_${finalAttemptId || quizId}`;

    setExamName(data.examName || data.subject);
    setQuizTitle(data.title);
    setExamSubject(data.subject);
    setLockPreviousQuestions(data.lockPreviousQuestions || false);
    setShowResultAfterSubmission(data.showResultAfterSubmission !== undefined ? data.showResultAfterSubmission : true);
    setEnablePerQuestionTimer(data.enablePerQuestionTimer || false);
    setTimePerQuestion(data.timePerQuestion || 0);
    setBreakBetweenSections(data.breakBetweenSections || 0);

    let loadedSections = data.sections || [];
    if (loadedSections.length === 0 && data.questions && data.questions.length > 0) {
      loadedSections = [{
        _id: "legacy",
        title: "General Section",
        type: "standard",
        duration: 0,
        marksPerQuestion: data.marksPerQuestion || 1,
        negativeMarking: data.negativeMarking || 0,
        questions: data.questions
      }];
    }

    let normalizedSections = loadedSections.map((sec, sIdx) => {
      let qs = sec.questions || [];
      if (sec.type === 'coding' && sec.subsections) {
        qs = [
          ...(sec.subsections.easy || []).map(q => ({ ...q, difficulty: 'easy' })),
          ...(sec.subsections.medium || []).map(q => ({ ...q, difficulty: 'medium' })),
          ...(sec.subsections.hard || []).map(q => ({ ...q, difficulty: 'hard' })),
        ];
      }

      const secId = sec._id?.toString() || sec.sectionId?.toString() || `sec_${sIdx}`;

      qs = qs.map((q, qIdx) => {
        let correctText = q.correctAnswer || "";
        if (q.correctAnswerObfuscated) {
          try {
            correctText = atob(q.correctAnswerObfuscated);
          } catch (e) {
            console.error("Failed to decode obfuscated correct answer:", e);
          }
        }
        if (["A", "B", "C", "D", "E", "F"].includes(correctText) && Array.isArray(q.options)) {
          const idxMap = { "A": 0, "B": 1, "C": 2, "D": 3, "E": 4, "F": 5 };
          correctText = q.options[idxMap[correctText]] || correctText;
        } else if (typeof correctText === "string" && correctText.startsWith("Option ") && Array.isArray(q.options)) {
          const optNum = parseInt(correctText.replace("Option ", ""), 10);
          if (!isNaN(optNum) && optNum >= 1 && optNum <= q.options.length) {
            correctText = q.options[optNum - 1] || correctText;
          }
        }

        let finalOptions = [...(q.options || [])];
        if (data.markingPattern === "bpsc") {
          if (finalOptions.length < 5) {
            while (finalOptions.length < 4) {
              finalOptions.push(`Option ${finalOptions.length + 1}`);
            }
            finalOptions.push("E — Not Attempted");
          }
        }

        const stableId = getStableQuestionId(q, secId, qIdx);
        return { ...q, _id: stableId, options: finalOptions, correctAnswer: correctText };
      });

      return { ...sec, _id: secId, flatQuestions: qs };
    });

    const isMulti = data.sections && data.sections.length > 0;
    const rawDur = Number(data.duration || 0);
    // If rawDur > 300, it is stored in seconds; otherwise it is in minutes
    const totalDurationSecs = rawDur > 300 ? rawDur : (rawDur * 60);
    const sectionCount = normalizedSections.length;

    if (sectionCount > 1 && totalDurationSecs > 0) {
      const perSectionSecs = Math.floor(totalDurationSecs / sectionCount);
      normalizedSections = normalizedSections.map(sec => ({
        ...sec,
        duration: sec.duration > 0 ? sec.duration : perSectionSecs
      }));
    }

    // Initialize state objects
    const initialAnswers = {};
    const initialReviews = {};
    const initialVisited = {};
    const initialSecTimes = {};
    const initialQTimes = {};
    const initialQVisits = {};

    normalizedSections.forEach(sec => {
      initialAnswers[sec._id] = {};
      initialReviews[sec._id] = [];
      initialVisited[sec._id] = [0];
      initialSecTimes[sec._id] = 0;
      sec.flatQuestions.forEach((q, qIdx) => {
        const qId = getStableQuestionId(q, sec._id, qIdx);
        initialQTimes[qId] = 0;
        initialQVisits[qId] = 0;
      });
    });

    // Hydrate from localStorage for refresh recovery
    try {
      const saved = localStorage.getItem(storageKeyRef.current);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.questionTimeSpent) Object.assign(initialQTimes, parsed.questionTimeSpent);
        if (parsed.questionVisitCount) Object.assign(initialQVisits, parsed.questionVisitCount);
        if (parsed.sectionTimeSpent) Object.assign(initialSecTimes, parsed.sectionTimeSpent);
        if (parsed.userAnswers) Object.assign(initialAnswers, parsed.userAnswers);
      }
    } catch (e) {
      console.warn("Could not parse saved exam timings:", e);
    }

    questionTimeSpentRef.current = initialQTimes;
    questionVisitCountRef.current = initialQVisits;
    sectionTimeSpentRef.current = initialSecTimes;

    setUserAnswers(initialAnswers);
    setReviewQuestions(initialReviews);
    setVisitedQuestions(initialVisited);
    setSectionTimeSpent(initialSecTimes);
    setQuestionTimeSpent(initialQTimes);
    setQuestionVisitCount(initialQVisits);
    setSections(normalizedSections);

    if (normalizedSections.length > 0) {
      setCurrentQuestions(normalizedSections[0].flatQuestions);
      const firstDuration = normalizedSections[0].duration;
      if (firstDuration > 0) {
        setSectionTimeLeft(firstDuration);
        sectionDeadlineRef.current = Date.now() + firstDuration * 1000;
      } else if (totalDurationSecs > 0) {
        setSectionTimeLeft(totalDurationSecs);
        sectionDeadlineRef.current = Date.now() + totalDurationSecs * 1000;
      } else {
        setSectionTimeLeft(null);
        sectionDeadlineRef.current = null;
      }
    }

    if (totalDurationSecs > 0) {
      setGlobalTimeLeft(totalDurationSecs);
      examDeadlineRef.current = Date.now() + totalDurationSecs * 1000;
    }

    // Activate the first question in the first section
    activateQuestion(0, 0, normalizedSections);
    setPageLoading(false);
  };

  const fetchQuizData = async () => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/api/quizzes/${quizId}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      
      let resolvedAttemptId = null;
      try {
        const attemptRes = await axios.post(`${import.meta.env.VITE_API_URL}/api/quizzes/${quizId}/start-attempt`, {}, {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
        });
        if (attemptRes.data?.attemptId) {
          resolvedAttemptId = attemptRes.data.attemptId;
        }
      } catch (attemptErr) {
        if (response.data.attemptId) {
          resolvedAttemptId = response.data.attemptId;
        }
      }

      initQuizData(response.data, resolvedAttemptId);
    } catch (error) {
      console.error("Error fetching quiz:", error);
      alert("Failed to load test paper. Returning to Dashboard.");
      navigate("/dashboard");
    }
  };

  // Anti-Cheat (same logic as before)
  useEffect(() => {
    if (isPreview || pageLoading) return;
    const el = document.documentElement;
    if (el.requestFullscreen) el.requestFullscreen().catch(()=>{});
    
    const handleFSChange = () => {
      const isFull = !!document.fullscreenElement;
      setIsFullscreen(isFull);
      if (!isFull && !isSubmittedRef.current && !isSubmittingRef.current) {
        setViolations((v) => {
          const newV = v + 1;
          if (newV >= MAX_VIOLATIONS) {
            setWarningMsg(`⚠️ Final Warning! Auto-submitting due to ${MAX_VIOLATIONS} violations.`);
            setShowWarning(true);
            setTimeout(() => submitQuiz(true), 3000);
          } else {
            setWarningMsg(`⚠️ You exited fullscreen! Violation ${newV}/${MAX_VIOLATIONS}. Return to fullscreen to continue.`);
            setShowWarning(true);
          }
          return newV;
        });
      }
    };
    
    const handleVisibility = () => {
      if (document.hidden && !isSubmittedRef.current && !isSubmittingRef.current) {
        // Phase 2 Background-Tab Policy: Tab hidden/switched
        // 1. Commit active dwell time up to this instant and pause dwell tracking
        commitCurrentDwellTime();
        activeDwellStartTimeRef.current = null;

        // 2. Anti-cheat integrity violation logging
        setViolations((v) => {
          const newV = v + 1;
          if (newV >= MAX_VIOLATIONS) {
            setWarningMsg(`⚠️ Final Warning! Auto-submitting due to ${MAX_VIOLATIONS} tab-switch violations.`);
            setShowWarning(true);
            setTimeout(() => submitQuiz(true), 3000);
          } else {
            setWarningMsg(`⚠️ Tab switching detected! Violation ${newV}/${MAX_VIOLATIONS}. Stay on this tab!`);
            setShowWarning(true);
          }
          return newV;
        });
      } else if (!document.hidden) {
        // Tab visible again: Resume dwell timing from now (exam clock continued against absolute deadline)
        if (!isBreakTimeRef.current && !isSubmittedRef.current && !isSubmittingRef.current && activeQuestionIdRef.current) {
          activeDwellStartTimeRef.current = Date.now();
        }
      }
    };

    const handleWindowBlur = () => {
      if (isSubmittedRef.current || isSubmittingRef.current) return;
      commitCurrentDwellTime();
      activeDwellStartTimeRef.current = null;
    };

    const handleWindowFocus = () => {
      if (!document.hidden && !isBreakTimeRef.current && !isSubmittedRef.current && activeQuestionIdRef.current) {
        activeDwellStartTimeRef.current = Date.now();
      }
    };

    const blockRight = (e) => e.preventDefault();
    const blockKeys = (e) => {
      if ((e.ctrlKey && (e.key === 'c' || e.key === 'v' || e.key === 'x' || e.key === 'p' || e.key === 's')) || e.key === 'F12') {
        e.preventDefault();
      }
    };

    document.addEventListener("fullscreenchange", handleFSChange);
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("blur", handleWindowBlur);
    window.addEventListener("focus", handleWindowFocus);
    document.addEventListener("contextmenu", blockRight);
    document.addEventListener("keydown", blockKeys);
    
    return () => {
      document.removeEventListener("fullscreenchange", handleFSChange);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("blur", handleWindowBlur);
      window.removeEventListener("focus", handleWindowFocus);
      document.removeEventListener("contextmenu", blockRight);
      document.removeEventListener("keydown", blockKeys);
      if (document.exitFullscreen && document.fullscreenElement) {
        document.exitFullscreen().catch(()=>{});
      }
    };
  }, [pageLoading]);

  const reEnterFullscreen = () => {
    const el = document.documentElement;
    if (el.requestFullscreen) el.requestFullscreen().catch(()=>{});
    else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen().catch(()=>{});
    setShowWarning(false);
  };

  // Timers: Authoritative absolute deadline & live active dwell accumulation
  useEffect(() => {
    if (pageLoading || isBreakTime || isSubmittedSuccessfully) return;
    const timer = setInterval(() => {
      // 1. Authoritative global exam countdown against absolute deadline
      if (examDeadlineRef.current) {
        const remaining = Math.max(0, Math.round((examDeadlineRef.current - Date.now()) / 1000));
        setGlobalTimeLeft(remaining);
        if (remaining <= 0) {
          clearInterval(timer);
          submitQuiz(true);
          return;
        }
      } else {
        setGlobalTimeLeft(prev => {
          if (prev <= 1) {
            clearInterval(timer);
            submitQuiz(true);
            return 0;
          }
          return prev - 1;
        });
      }
      
      // 2. Section timer countdown against absolute section deadline
      if (sectionTimeLeft !== null) {
        if (sectionDeadlineRef.current) {
          const remainingSec = Math.max(0, Math.round((sectionDeadlineRef.current - Date.now()) / 1000));
          setSectionTimeLeft(remainingSec);
          if (remainingSec <= 0) {
            handleNextSection();
          }
        } else {
          setSectionTimeLeft(prev => {
            if (prev <= 1) {
              handleNextSection();
              return 0;
            }
            return prev - 1;
          });
        }
      }

      // 3. Per Question Timer tick
      if (enablePerQuestionTimer) {
        setQuestionTimeLeft(prev => prev > 0 ? prev - 1 : 0);
      }

      // 4. Periodically commit active dwell time so live UI reflects progress
      if (!document.hidden && activeDwellStartTimeRef.current) {
        commitCurrentDwellTime();
      }

    }, 1000);
    return () => clearInterval(timer);
  }, [pageLoading, currentSectionIndex, sectionTimeLeft, sections, isBreakTime, enablePerQuestionTimer, isSubmittedSuccessfully]);

  // Break Timer
  useEffect(() => {
    if (!isBreakTime) return;
    isBreakTimeRef.current = true;
    activeDwellStartTimeRef.current = null;

    const timer = setInterval(() => {
      setBreakTimeLeft(prev => {
        if (prev <= 1) {
          endBreak();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isBreakTime]);

  // Reset Question Timer on Question Change
  useEffect(() => {
    if (enablePerQuestionTimer && timePerQuestion > 0) {
      setQuestionTimeLeft(timePerQuestion);
    }
  }, [currentQuestionIndex, enablePerQuestionTimer, timePerQuestion]);

  // Auto-advance / Auto-submit when Question Timer hits 0
  useEffect(() => {
    if (enablePerQuestionTimer && questionTimeLeft === 0 && !pageLoading && !isBreakTime) {
       if (currentQuestionIndex < currentQuestions.length - 1) {
          const nextIdx = currentQuestionIndex + 1;
          navigateToQuestion(nextIdx);
       } else {
          handleNextSection();
       }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questionTimeLeft, enablePerQuestionTimer, pageLoading, currentQuestions.length, isBreakTime]);

  const handleNextSection = () => {
     commitCurrentDwellTime();
     if (currentSectionIndex < sections.length - 1) {
        if (breakBetweenSections > 0) {
           isBreakTimeRef.current = true;
           activeDwellStartTimeRef.current = null;
           setIsBreakTime(true);
           setBreakTimeLeft(breakBetweenSections);
        } else {
           endBreak();
        }
     } else {
        submitQuiz();
     }
  };

  const endBreak = () => {
      commitCurrentDwellTime();
      isBreakTimeRef.current = false;
      setIsBreakTime(false);
      const nextIdx = currentSectionIndex + 1;
      if (nextIdx >= sections.length) {
        submitQuiz();
        return;
      }
      setCurrentSectionIndex(nextIdx);
      const nextSec = sections[nextIdx];
      setCurrentQuestions(nextSec.flatQuestions);
      setCurrentQuestionIndex(0);
      
      const nextSecId = nextSec._id;
      // Mark first question visited
      setVisitedQuestions(prev => ({
         ...prev,
         [nextSecId]: [0]
      }));
      
      // Reset local timer if next section has one
      if (nextSec.duration > 0) {
         setSectionTimeLeft(nextSec.duration);
         sectionDeadlineRef.current = Date.now() + nextSec.duration * 1000;
      } else {
         setSectionTimeLeft(null); // fallback to global
         sectionDeadlineRef.current = null;
      }

      activateQuestion(nextIdx, 0);
  };

  // Section switcher for untimed/free-navigation exams
  const switchSection = (targetIdx) => {
    if (targetIdx === currentSectionIndex || targetIdx < 0 || targetIdx >= sections.length) return;
    commitCurrentDwellTime();
    setCurrentSectionIndex(targetIdx);
    const targetSec = sections[targetIdx];
    setCurrentQuestions(targetSec.flatQuestions);
    setCurrentQuestionIndex(0);

    const targetSecId = targetSec._id;
    setVisitedQuestions(prev => ({
      ...prev,
      [targetSecId]: prev[targetSecId]?.length ? prev[targetSecId] : [0]
    }));

    if (targetSec.duration > 0) {
      setSectionTimeLeft(targetSec.duration);
      sectionDeadlineRef.current = Date.now() + targetSec.duration * 1000;
    } else {
      setSectionTimeLeft(null);
      sectionDeadlineRef.current = null;
    }

    activateQuestion(targetIdx, 0);
  };

  const handleOptionSelect = (option) => {
    const secId = sections[currentSectionIndex]._id;
    setUserAnswers(prev => {
      const updated = {
        ...prev,
        [secId]: {
           ...prev[secId],
           [currentQuestionIndex]: option
        }
      };
      // Auto-save userAnswers with timings
      const key = storageKeyRef.current;
      if (key) {
        try {
          const payload = {
            questionTimeSpent: questionTimeSpentRef.current,
            questionVisitCount: questionVisitCountRef.current,
            sectionTimeSpent: sectionTimeSpentRef.current,
            userAnswers: updated,
            lastSavedAt: Date.now()
          };
          localStorage.setItem(key, JSON.stringify(payload));
        } catch (e) {
          console.warn("Storage save failed:", e);
        }
      }
      return updated;
    });
  };

  const clearResponse = () => {
    const secId = sections[currentSectionIndex]._id;
    const currentSecAnswers = { ...userAnswers[secId] };
    delete currentSecAnswers[currentQuestionIndex];
    setUserAnswers(prev => ({
       ...prev,
       [secId]: currentSecAnswers
    }));
  };

  const toggleReview = () => {
    const secId = sections[currentSectionIndex]._id;
    setReviewQuestions(prev => {
       const rev = prev[secId] || [];
       if (rev.includes(currentQuestionIndex)) {
          return { ...prev, [secId]: rev.filter(idx => idx !== currentQuestionIndex) };
       }
       return { ...prev, [secId]: [...rev, currentQuestionIndex] };
    });
  };

  const navigateToQuestion = (idx) => {
    setCurrentQuestionIndex(idx);
    const secId = sections[currentSectionIndex]._id;
    if (!visitedQuestions[secId]?.includes(idx)) {
       setVisitedQuestions(prev => ({
          ...prev,
          [secId]: [...(prev[secId] || []), idx]
       }));
    }
    activateQuestion(currentSectionIndex, idx);
    if (window.innerWidth <= 900) {
      setShowPaletteMobile(false);
    }
  };

  const submitQuiz = async (force = false) => {
    if (isPreview) {
      alert("Preview complete. You can close this tab.");
      window.close();
      return;
    }

    isSubmittingRef.current = true;
    isSubmittedRef.current = true;
    setShowWarning(false);
    setWarningMsg("");

    if (quizId) {
      sessionStorage.setItem(`exam_completed_${quizId}`, Date.now().toString());
    }

    // Exit fullscreen cleanly before navigating
    if (document.exitFullscreen && document.fullscreenElement) {
      await document.exitFullscreen().catch(() => {});
    }

    try {
      // 1. Commit active dwell time immediately and stop dwell tracker
      commitCurrentDwellTime();
      activeDwellStartTimeRef.current = null;

      // 2. Compile sectionTimings and questionTimings using stable IDs (Constraint 1 & 2)
      const sectionTimings = {};
      const questionTimings = {};

      sections.forEach(sec => {
        const secId = sec._id?.toString() || sec.sectionId?.toString();
        sectionTimings[secId] = Math.round(sectionTimeSpentRef.current[secId] || 0);

        sec.flatQuestions.forEach((q, idx) => {
          const qId = getStableQuestionId(q, secId, idx);
          questionTimings[qId] = {
            timeSpent: Math.round(questionTimeSpentRef.current[qId] || 0),
            visitCount: questionVisitCountRef.current[qId] || 0,
            sectionId: secId
          };
        });
      });

      const totalActiveTimeSpent = Math.max(1, Math.round(
        Object.values(sectionTimings).reduce((sum, val) => sum + val, 0)
      ));

      // 3. Compile answers in section order
      const flatAnswers = sections.flatMap(sec =>
        sec.flatQuestions.map((q, i) => userAnswers[sec._id]?.[i] ?? null)
      );

      const submitUrl = attemptId 
        ? `${import.meta.env.VITE_API_URL}/api/quizzes/attempts/${attemptId}/submit`
        : `${import.meta.env.VITE_API_URL}/api/quizzes/${quizId}/submit`;

      const res = await axios.post(submitUrl, {
        userAnswers: flatAnswers,
        timeTaken: totalActiveTimeSpent,
        sectionTimings,
        questionTimings,
        attemptId
      }, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });

      // Clear session timings on successful submission
      if (storageKeyRef.current) {
        localStorage.removeItem(storageKeyRef.current);
      }

      if (showResultAfterSubmission) {
        const targetId = res.data.result?._id || res.data.result?.shareId || res.data._id;
        navigate(`/result/${targetId}`, { replace: true, state: res.data.result });
      } else {
        setFinalTimeTaken(totalActiveTimeSpent);
        setIsSubmittedSuccessfully(true);
      }
    } catch (error) {
      console.error("Submit Error:", error);
      alert("Failed to submit results. Please try again.");
    }
  };

  if (pageLoading) return <div className="quiz-loading-screen">Loading Assessment Engine...</div>;

  if (isSubmittedSuccessfully) {
    const formattedTime = (seconds) => {
      const m = Math.floor(seconds / 60);
      const s = seconds % 60;
      return `${m}m ${s}s`;
    };

    const options = { day: "2-digit", month: "short", year: "numeric" };
    const dateStr = new Date().toLocaleDateString("en-GB", options);
    const timeStr = new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
    const submittedOn = `${dateStr}, ${timeStr}`;

    return (
      <div style={{
        backgroundColor: "var(--bg-page)", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Inter', sans-serif", padding: "20px", boxSizing: "border-box"
      }}>
        <div style={{
          background: "var(--bg-card)", border: "1.5px solid var(--border-color)",
          borderRadius: "24px", padding: "40px",
          textAlign: "center", maxWidth: "640px", width: "100%",
          boxShadow: "0 10px 30px rgba(0,0,0,0.15)", boxSizing: "border-box"
        }}>
          
          {/* Circular green check icon with confetti style */}
          <div style={{ display: "flex", justifyContent: "center", marginBottom: "24px", position: "relative" }}>
            {/* Confetti pieces */}
            <div className="confetti-piece" style={{ position: "absolute", top: "10px", left: "calc(50% - 70px)", width: "8px", height: "8px", background: "#8b5cf6", borderRadius: "2px", transform: "rotate(45deg)", animationDelay: "0s" }} />
            <div className="confetti-piece" style={{ position: "absolute", top: "40px", left: "calc(50% - 85px)", width: "6px", height: "12px", background: "#10b981", borderRadius: "1px", transform: "rotate(-15deg)", animationDelay: "0.4s" }} />
            <div className="confetti-piece" style={{ position: "absolute", top: "70px", left: "calc(50% - 65px)", width: "8px", height: "8px", background: "#3b82f6", borderRadius: "50%", animationDelay: "0.8s" }} />
            
            <div className="confetti-piece" style={{ position: "absolute", top: "15px", right: "calc(50% - 70px)", width: "8px", height: "8px", background: "#3b82f6", borderRadius: "2px", transform: "rotate(15deg)", animationDelay: "0.2s" }} />
            <div className="confetti-piece" style={{ position: "absolute", top: "45px", right: "calc(50% - 85px)", width: "6px", height: "12px", background: "#8b5cf6", borderRadius: "1px", transform: "rotate(30deg)", animationDelay: "0.6s" }} />
            <div className="confetti-piece" style={{ position: "absolute", top: "68px", right: "calc(50% - 65px)", width: "8px", height: "8px", background: "#10b981", borderRadius: "50%", animationDelay: "1s" }} />

            <div style={{ position: "absolute", width: "160px", height: "160px", pointerEvents: "none", opacity: 0.8, background: "radial-gradient(circle, rgba(16, 185, 129, 0.15) 0%, transparent 70%)", top: "-30px" }} />
            <div style={{ width: "84px", height: "84px", borderRadius: "50%", background: "rgba(16, 185, 129, 0.1)", border: "2px solid rgba(16, 185, 129, 0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <div style={{ width: "60px", height: "60px", borderRadius: "50%", background: "#10B981", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 6px 20px rgba(16, 185, 129, 0.4)" }}>
                <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
              </div>
            </div>
          </div>

          <h2 style={{ color: "var(--text-primary)", margin: "0 0 12px", fontSize: "28px", fontWeight: "800", letterSpacing: "-0.5px" }}>
            Test Submitted <span style={{ color: "#10B981" }}>Successfully!</span>
          </h2>
          <p style={{ color: "var(--text-secondary)", fontSize: "16px", fontWeight: "500", margin: "0 0 28px" }}>
            Your responses have been recorded.
          </p>

          {/* Dotted border card for hidden result */}
          <div style={{
            background: "rgba(139, 92, 246, 0.03)",
            border: "1.5px dashed rgba(139, 92, 246, 0.3)",
            borderRadius: "16px",
            padding: "20px",
            display: "flex",
            alignItems: "center",
            gap: "16px",
            textAlign: "left",
            marginBottom: "32px"
          }}>
            <div style={{
              width: "48px",
              height: "48px",
              borderRadius: "50%",
              backgroundColor: "rgba(139, 92, 246, 0.1)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0
            }}>
              <Clock size={22} color="#8b5cf6" />
            </div>
            <div>
              <h4 style={{ margin: "0 0 4px", fontSize: "15px", fontWeight: "700", color: "var(--text-primary)" }}>Result will be available later</h4>
              <p style={{ margin: 0, fontSize: "13px", color: "var(--text-muted)", lineHeight: "1.4" }}>The result for this exam will be processed and updated shortly. Please check back later.</p>
            </div>
          </div>

          {/* Style block for responsive grid */}
          <style>{`
            .submitted-details-row {
              border-top: 1.5px solid var(--border-color);
              padding-top: 28px;
              margin-bottom: 32px;
              display: grid;
              grid-template-columns: 1.2fr 1.3fr 0.9fr;
              gap: 20px;
              text-align: left;
            }
            @media (max-width: 640px) {
              .submitted-details-row {
                grid-template-columns: 1fr;
                gap: 24px;
              }
            }
            @keyframes confetti-drift {
              0% { transform: translateY(0) rotate(0deg); }
              50% { transform: translateY(-8px) translateX(3px) rotate(180deg); }
              100% { transform: translateY(0) rotate(360deg); }
            }
            .confetti-piece {
              animation: confetti-drift 4s ease-in-out infinite;
            }
          `}</style>

          {/* Grid stats section */}
          <div className="submitted-details-row">
            <div style={{ display: "flex", gap: "12px", alignItems: "flex-start" }}>
              <div style={{ color: "#8b5cf6", marginTop: "2px" }}><FileText size={20} /></div>
              <div>
                <span style={{ fontSize: "11px", fontWeight: "700", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.5px" }}>Exam</span>
                <p style={{ margin: "2px 0 0", fontSize: "13px", fontWeight: "600", color: "var(--text-primary)", lineHeight: "1.4" }}>{quizTitle}</p>
              </div>
            </div>

            <div style={{ display: "flex", gap: "12px", alignItems: "flex-start" }}>
              <div style={{ color: "#8b5cf6", marginTop: "2px" }}><Calendar size={20} /></div>
              <div>
                <span style={{ fontSize: "11px", fontWeight: "700", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.5px" }}>Submitted On</span>
                <p style={{ margin: "2px 0 0", fontSize: "13px", fontWeight: "600", color: "var(--text-primary)" }}>{submittedOn}</p>
              </div>
            </div>

            <div style={{ display: "flex", gap: "12px", alignItems: "flex-start" }}>
              <div style={{ color: "#8b5cf6", marginTop: "2px" }}><Clock size={20} /></div>
              <div>
                <span style={{ fontSize: "11px", fontWeight: "700", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.5px" }}>Time Taken</span>
                <p style={{ margin: "2px 0 0", fontSize: "13px", fontWeight: "600", color: "var(--text-primary)" }}>{formattedTime(finalTimeTaken)}</p>
              </div>
            </div>
          </div>

          {/* Go to Dashboard button */}
          <button
            onClick={() => navigate("/dashboard", { replace: true })}
            style={{
              background: "var(--violet)",
              color: "var(--primary-foreground)",
              border: "none",
              borderRadius: "12px",
              padding: "14px 32px",
              fontSize: "15px",
              fontWeight: "700",
              cursor: "pointer",
              transition: "all 0.2s ease",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              margin: "0 auto",
              boxShadow: "0 4px 15px rgba(124, 58, 237, 0.3)"
            }}
          >
            Go to Dashboard
            <ArrowRight size={18} />
          </button>

        </div>
      </div>
    );
  }

  const currentSection = sections[currentSectionIndex];
  const activeQ = currentQuestions[currentQuestionIndex];
  
  // formatting
  const formatTime = (secs) => {
    if (secs === null) return "--:--";
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const getQuestionStatus = (idx) => {
    const secId = currentSection._id;
    const isAnswered = !!userAnswers[secId]?.[idx];
    const isMarked = reviewQuestions[secId]?.includes(idx);
    const isVisited = visitedQuestions[secId]?.includes(idx);

    if (isAnswered && isMarked) return "status-answered-marked";
    if (isAnswered) return "status-answered";
    if (isMarked) return "status-marked";
    if (isVisited) return "status-visited";
    return "status-unvisited";
  };



  
  const formatTimeBox = (secs) => {
    if (secs === null || isNaN(secs)) return null;
    const h = Math.floor(secs / 3600).toString().padStart(2, '0');
    const m = Math.floor((secs % 3600) / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return (
      <>
        <div style={{ backgroundColor: "var(--bg-page)", padding: "6px 10px", borderRadius: "8px", border: "1px solid var(--border-color)", color: "var(--text-primary)", fontWeight: "700" }}>{h}</div>
        <span style={{ fontWeight: "bold", color: "var(--text-muted)", alignSelf: "center" }}>:</span>
        <div style={{ backgroundColor: "var(--bg-page)", padding: "6px 10px", borderRadius: "8px", border: "1px solid var(--border-color)", color: "var(--text-primary)", fontWeight: "700" }}>{m}</div>
        <span style={{ fontWeight: "bold", color: "var(--text-muted)", alignSelf: "center" }}>:</span>
        <div style={{ backgroundColor: "var(--bg-page)", padding: "6px 10px", borderRadius: "8px", border: "1px solid var(--border-color)", color: "var(--text-primary)", fontWeight: "700" }}>{s}</div>
      </>
    );
  };
  
  const getPaletteStatus = (idx) => {
    const secId = currentSection?._id;
    if (!secId) return "unvisited";
    const isAnswered = !!userAnswers[secId]?.[idx];
    const isMarked = (reviewQuestions[secId] || []).includes(idx);
    const isVisited = (visitedQuestions[secId] || []).includes(idx);

    if (isAnswered && isMarked) return "review";
    if (isAnswered) return "answered";
    if (isMarked) return "review";
    if (isVisited) return "visited";
    return "unvisited";
  };
  
  // End UI states
  const current = currentQuestions[currentQuestionIndex];

  return (
    <div style={{ backgroundColor: "var(--bg-page)", minHeight: "100vh", paddingBottom: "60px", color: "var(--text-primary)", fontFamily: "'Inter', sans-serif", userSelect: "none" }}>

      {/* ════ ANTI-CHEAT WARNING OVERLAY ════ */}
      {showWarning && (
        <div style={{
          position: "fixed", inset: 0, zIndex: 99999,
          background: "rgba(10,9,20,0.92)",
          backdropFilter: "blur(12px)",
          display: "flex", alignItems: "center", justifyContent: "center"
        }}>
          <div style={{
            background: "#1c1b2e", border: "2px solid #DC2626",
            borderRadius: "24px", padding: "48px 52px",
            textAlign: "center", maxWidth: "460px", width: "90%",
            boxShadow: "0 0 60px rgba(220,38,38,0.25)"
          }}>
            <div style={{ fontSize: "52px", marginBottom: "16px" }}>🚨</div>
            <h2 style={{ color: "#F87171", margin: "0 0 12px", fontSize: "22px", fontWeight: "800" }}>
              Integrity Violation!
            </h2>
            <p style={{ color: "rgba(255,255,255,0.75)", fontSize: "15px", margin: "0 0 8px", lineHeight: 1.6 }}>
              {warningMsg}
            </p>
            <p style={{ color: "#F4C842", fontSize: "13px", fontWeight: "600", margin: "0 0 28px" }}>
              Violations: {violations} / {MAX_VIOLATIONS}
            </p>
            {violations < MAX_VIOLATIONS && (
              <button
                onClick={reEnterFullscreen}
                style={{
                  background: "linear-gradient(135deg,#3730A3,var(--primary))",
                  color: "var(--primary-foreground)", border: "none", borderRadius: "12px",
                  padding: "14px 36px", fontSize: "15px", fontWeight: "700",
                  cursor: "pointer", width: "auto"
                }}
              >
                🔒 Return to Fullscreen
              </button>
            )}
          </div>
        </div>
      )}

      {/* ════ BREAK TIME OVERLAY ════ */}
      {isBreakTime && (
        <div style={{
          position: "fixed", inset: 0, zIndex: 99990,
          background: "rgba(10,9,20,0.95)",
          backdropFilter: "blur(16px)",
          display: "flex", alignItems: "center", justifyContent: "center",
          flexDirection: "column", color: "#fff"
        }}>
          <h2 style={{ fontSize: "36px", marginBottom: "16px", fontWeight: "800", color: "#F4C842" }}>Section Completed!</h2>
          <p style={{ fontSize: "18px", color: "rgba(255,255,255,0.7)", marginBottom: "32px" }}>Next section starting in:</p>
          <div style={{ fontSize: "72px", fontWeight: "900", fontFamily: "'JetBrains Mono', monospace", color: "#10B981", marginBottom: "48px" }}>
            {breakTimeLeft}s
          </div>
          <button
            onClick={endBreak}
            style={{
              background: "linear-gradient(135deg,#3730A3,var(--primary))",
              color: "var(--primary-foreground)", border: "none", borderRadius: "12px",
              padding: "16px 48px", fontSize: "16px", fontWeight: "700",
              cursor: "pointer", transition: "transform 0.2s"
            }}
          >
            Skip Break & Start Now
          </button>
        </div>
      )}

      {/* ─── TOP HEADER ─── */}
      <header className="quiz-header-wrapper">
        <div className="quiz-header-inner">

          {/* LEFT: Brand only */}
          <div style={{ display: "flex", alignItems: "center", zIndex: 1 }}>
            <Logo />
          </div>

          {/* CENTER: Dynamic Exam Name */}
          <div className="quiz-header-exam-name" style={{ fontWeight: "700", fontSize: "15px", color: "#DC2626", letterSpacing: "0.5px", textTransform: "uppercase", display: "flex", alignItems: "center", gap: "8px" }}>
            <span style={{ width: "10px", height: "10px", borderRadius: "50%", backgroundColor: "#DC2626", display: "inline-block", animation: "pulse 1.5s infinite" }}></span>
            {examName}
          </div>

          {/* RIGHT: Theme toggle + Instructions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <ThemeToggle />
            <button 
              className="quiz-instructions-btn"
              onClick={() => setShowInstructionsModal(true)}
              style={{ background: "#4C1D95", color: "#FFF", border: "none", borderRadius: "50%", width: "40px", height: "40px", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
            >
              <Info size={20} />
            </button>
          </div>
        </div>
      </header>

      {/* Centering wrapper */}
      <div className="quiz-main-wrapper">

        {/* ─── 2. DYNAMIC EXAM TITLE PILL & TIMER BAR ─── */}
        <div className="quiz-top-bar" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", flexWrap: "wrap", gap: "10px" }}>
          
          <span className="quiz-subject-pill" style={{ backgroundColor: "#2E1065", color: "#FFF", fontWeight: "700", fontSize: "13px", padding: "10px 18px", borderRadius: "8px", display: "inline-flex", alignItems: "center", gap: "10px", textTransform: "uppercase" }}>
            <LayoutGrid size={16} /> {examSubject}
          </span>
          {/* Section Tabs in Timer Line */}
          {sections.length > 1 && (
             <div className="quiz-section-tabs" style={{ display: "flex", gap: "8px", overflowX: "auto", flex: 1, margin: "0 10px", alignItems: "center" }}>
               {sections.map((sec, idx) => {
                 const isActive = idx === currentSectionIndex;
                 return (
                  <div
                    key={idx}
                    className={`quiz-section-tab ${isActive ? "active" : ""}`}
                    style={{
                      padding: "8px 16px",
                      borderRadius: "8px",
                      background: isActive ? "var(--primary, var(--violet))" : "var(--bg-input)",
                      color: isActive ? "var(--primary-foreground, #fff)" : "var(--text-muted)",
                      border: isActive ? "1px solid var(--primary, var(--violet))" : "1px solid var(--border-color)",
                      fontSize: "13px",
                      fontWeight: "600",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "8px",
                      whiteSpace: "nowrap",
                      flexShrink: 0,
                      opacity: idx < currentSectionIndex ? 0.55 : 1
                    }}
                  >
                     <span className="section-tab-title">{sec.title}</span>
                  </div>
                 );
               })}
             </div>
          )}


          {/* Compact Horizontal Clock(s) - MOBILE ONLY */}
          <div className="quiz-timers-wrapper mobile-timer-only" style={{ display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap", width: "100%" }}>
            <div className="quiz-horizontal-timer" style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px", backgroundColor: "var(--bg-card)", border: "1.5px solid var(--border-color)", padding: "14px 24px", borderRadius: "12px", boxShadow: "var(--card-shadow)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <Clock size={18} color="var(--text-secondary)" />
                <span style={{ fontSize: "12px", fontWeight: "600", color: "var(--text-secondary)", textTransform: "uppercase", whiteSpace: "nowrap" }}>
                  Timer
                </span>
              </div>
              <div className="timer-render-container" style={{ display: "flex", gap: "8px" }}>
                {formatTimeBox(sectionTimeLeft !== null ? sectionTimeLeft : globalTimeLeft)}
              </div>
            </div>
          </div>
          
        </div>

        {/* ─── 3. VIEWPORT GRID ─── */}
        <div className="quiz-main-grid">
        
        {/* LEFT: QUESTION & OPTIONS */}
        <div className="quiz-question-card">
            
            <div>
            {/* Question Number Bar */}
            <div className="quiz-question-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "28px" }}>
              <span className="quiz-question-pill" style={{ backgroundColor: "var(--bg-page)", color: "var(--text-secondary)", border: "1px solid var(--border-color)", fontWeight: "700", fontSize: "13px", padding: "8px 16px", borderRadius: "20px" }}>
                Question {currentQuestionIndex + 1} of {currentQuestions.length}
              </span>
              {enablePerQuestionTimer ? (
                <div 
                  style={{ position: "relative", width: "40px", height: "40px", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
                  onClick={() => setShowTimerTooltip(!showTimerTooltip)}
                >
                  <svg width="40" height="40" viewBox="0 0 40 40" style={{ transform: "rotate(-90deg)" }}>
                    <circle cx="20" cy="20" r="16" fill="none" stroke="var(--border-color)" strokeWidth="4" />
                    <circle 
                      cx="20" cy="20" r="16" fill="none" stroke={questionTimeLeft <= 5 ? "#EF4444" : "#10B981"} 
                      strokeWidth="4" 
                      strokeDasharray="100.53" 
                      strokeDashoffset={100.53 - (questionTimeLeft / (timePerQuestion || 30)) * 100.53}
                      style={{ transition: "stroke-dashoffset 1s linear, stroke 0.3s ease" }}
                    />
                  </svg>
                  <span style={{ position: "absolute", fontSize: "13px", fontWeight: "700", color: questionTimeLeft <= 5 ? "#EF4444" : "var(--text-primary)", fontFamily: "'JetBrains Mono', monospace" }}>
                    {questionTimeLeft}
                  </span>
                  
                  {/* Tooltip Popup */}
                  {showTimerTooltip && (
                    <div style={{
                      position: "absolute", top: "50px", right: "0", width: "240px",
                      backgroundColor: "var(--bg-card)", border: "1.5px solid var(--border-color)",
                      padding: "14px", borderRadius: "10px", boxShadow: "0 10px 30px rgba(0,0,0,0.5)",
                      zIndex: 1000, textAlign: "left"
                    }}>
                      <div style={{ fontSize: "13px", color: "var(--text-primary)", lineHeight: "1.5", fontWeight: "500" }}>
                        You have <strong style={{ color: "#EF4444" }}>{timePerQuestion} seconds</strong> for this question. After the timer runs out, you cannot attempt it!
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  className="quiz-mobile-bookmark-btn" 
                  onClick={toggleReview}
                  title={(reviewQuestions[currentSection?._id] || []).includes(currentQuestionIndex) ? "Marked for Review" : "Mark for Review"}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    background: (reviewQuestions[currentSection?._id] || []).includes(currentQuestionIndex) ? "rgba(244, 200, 66, 0.15)" : "var(--bg-page)",
                    border: (reviewQuestions[currentSection?._id] || []).includes(currentQuestionIndex) ? "1.5px solid #F4C842" : "1px solid var(--border-color)",
                    borderRadius: "20px",
                    padding: "6px 12px",
                    color: (reviewQuestions[currentSection?._id] || []).includes(currentQuestionIndex) ? "#F4C842" : "var(--text-secondary)",
                    cursor: "pointer",
                    fontSize: "12px",
                    fontWeight: "600",
                    transition: "all 0.15s ease"
                  }}
                >
                  <Bookmark 
                    size={15} 
                    fill={(reviewQuestions[currentSection?._id] || []).includes(currentQuestionIndex) ? "#F4C842" : "none"} 
                    color={(reviewQuestions[currentSection?._id] || []).includes(currentQuestionIndex) ? "#F4C842" : "currentColor"} 
                  />
                  <span>{(reviewQuestions[currentSection?._id] || []).includes(currentQuestionIndex) ? "Marked for Review" : "Mark for Review"}</span>
                </button>
              )}
            </div>

            {/* English Question */}
            {(current?.english || current?.questionEnglish) && (
              <div style={{ marginBottom: current?.hindi ? "20px" : "30px", textAlign: "left" }}>
                <h2 style={{ fontSize: "18px", fontWeight: "700", lineHeight: "1.5", margin: 0, color: "var(--text-primary)", textAlign: "left" }}>
                  <MathRenderer text={current?.english || current?.questionEnglish} />
                </h2>
              </div>
            )}

            {/* Hindi Question */}
            {(current?.hindi || current?.questionHindi) && (
              <div style={{ marginBottom: "30px", textAlign: "left" }}>
                <h2 style={{ fontSize: "18px", fontWeight: "600", lineHeight: "1.5", color: "var(--text-secondary)", margin: 0, textAlign: "left" }}>
                  <MathRenderer text={current?.hindi || current?.questionHindi} />
                </h2>
              </div>
            )}

            {/* Options */}
            <div style={{ display: "flex", flexDirection: "column", gap: "14px", marginBottom: "40px" }}>
              {(current?.options || []).map((option) => {
                const isSelected = userAnswers[currentSection?._id]?.[currentQuestionIndex] === option;
                return (
                  <div 
                    key={option}
                    onClick={() => handleOptionSelect(option)}
                    className={`option-card ${isSelected ? "selected-opt-card" : ""}`}
                    style={{ 
                      border: isSelected ? "2.5px solid var(--violet)" : "1.5px solid var(--border-color)", 
                      backgroundColor: isSelected ? "var(--option-hover)" : "var(--bg-card)", 
                      borderRadius: "12px", padding: "16px 20px", display: "flex", alignItems: "center", gap: "16px", cursor: "pointer",
                      fontWeight: "600", fontSize: "15px", transition: "all 0.15s ease",
                      color: "var(--text-primary)"
                    }}
                  >
                    <div style={{ 
                      width: "20px", height: "20px", borderRadius: "50%", 
                      border: isSelected ? "6px solid var(--violet)" : "2.5px solid var(--text-muted)", backgroundColor: "var(--bg-card)" 
                    }} />
                    <span><MathRenderer text={option} /></span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bottom Action Controls */}
          <div className="quiz-action-bar">
            <div className="quiz-action-left">
              <button className="quiz-btn-review" onClick={toggleReview} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", background: (reviewQuestions[currentSection?._id] || []).includes(currentQuestionIndex) ? "#F4C842" : "transparent", color: (reviewQuestions[currentSection?._id] || []).includes(currentQuestionIndex) ? "#FFFFFF" : "#F4C842", border: "1.5px solid #F4C842", borderRadius: "10px", padding: "12px 24px", fontWeight: "700", fontSize: "13px", cursor: "pointer", transition: "all 0.15s ease" }}>
                <Bookmark size={18} fill={(reviewQuestions[currentSection?._id] || []).includes(currentQuestionIndex) ? "currentColor" : "none"} /> {(reviewQuestions[currentSection?._id] || []).includes(currentQuestionIndex) ? "Marked for Review" : "Mark for Review"}
              </button>
              <button className="quiz-btn-clear" onClick={clearResponse} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", background: "#C51414", color: "#FFFFFF", border: "none", borderRadius: "10px", padding: "12px 24px", fontWeight: "700", fontSize: "13px", cursor: "pointer", transition: "all 0.15s ease" }}>
                <Trash2 size={18} /> Clear Response
              </button>
            </div>

            <div className="quiz-action-right">
              <button 
                className="quiz-btn-previous"
                onClick={() => navigateToQuestion(Math.max(currentQuestionIndex - 1, 0))} 
                disabled={currentQuestionIndex === 0 || lockPreviousQuestions}
                style={{ 
                  display: "flex", alignItems: "center", justifyContent: "center", gap: "8px",
                  background: "#F1EFFA",
                  color: "#2D1B69", 
                  border: "1.5px solid #D8D3F0", 
                  borderRadius: "10px", 
                  padding: "12px 24px", 
                  fontWeight: "700", 
                  fontSize: "13px", 
                  cursor: (currentQuestionIndex === 0 || lockPreviousQuestions) ? "not-allowed" : "pointer",
                  opacity: (currentQuestionIndex === 0 || lockPreviousQuestions) ? 0.5 : 1,
                  transition: "all 0.15s ease"
                }}
              >
                <ArrowLeft size={18} /> Previous
              </button>
              {currentQuestionIndex < currentQuestions.length - 1 ? (
                <button 
                  className="quiz-btn-next"
                  onClick={() => navigateToQuestion(currentQuestionIndex + 1)} 
                  style={{ 
                    display: "flex", alignItems: "center", justifyContent: "center", gap: "8px",
                    background: "#3730A3",
                    color: "#FFFFFF", 
                    border: "none", 
                    borderRadius: "10px", 
                    padding: "12px 32px", 
                    fontWeight: "700", 
                    fontSize: "13px", 
                    cursor: "pointer",
                    transition: "all 0.15s ease"
                  }}
                >
                  Next <ArrowRight size={18} />
                </button>
              ) : (
                <button 
                  className="quiz-btn-submit"
                  onClick={() => {
                     if (currentSectionIndex < sections.length - 1) {
                        handleNextSection();
                     } else {
                        submitQuiz();
                     }
                  }} 
                  disabled={isPreview}
                  title={isPreview ? "Submitting disabled in Preview Mode" : ""}
                  style={{ display: "flex", alignItems: "center", justifyContent: "center", background: isPreview ? "#6b7280" : "#16A34A", color: "#FFFFFF", border: "none", borderRadius: "10px", padding: "12px 28px", fontWeight: "700", fontSize: "13px", cursor: isPreview ? "not-allowed" : "pointer", transition: "all 0.15s ease" }}
                >
                  {isPreview ? "Preview Mode" : (currentSectionIndex < sections.length - 1 ? "Submit Section & Proceed" : "Submit Test")}
                </button>
              )}
            </div>
          </div>

        </div>

        {/* RIGHT PANEL: LIVE TELEMETRY */}
        <div className="quiz-right-panel">
          
          {/* 1. Desktop Timer Block */}
          <div className="quiz-timers-wrapper desktop-timer-only" style={{ display: "flex", flexDirection: "column", gap: "12px", marginBottom: "16px", width: "100%" }}>
            <div className="quiz-horizontal-timer" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px", backgroundColor: "var(--bg-card)", border: "1.5px solid var(--border-color)", padding: "14px 24px", borderRadius: "12px", boxShadow: "var(--card-shadow)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <Clock size={18} color="var(--text-secondary)" />
                <span style={{ fontSize: "12px", fontWeight: "600", color: "var(--text-secondary)", textTransform: "uppercase", whiteSpace: "nowrap" }}>
                  Timer
                </span>
              </div>
              <div className="timer-render-container" style={{ display: "flex", gap: "8px" }}>
                {formatTimeBox(sectionTimeLeft !== null ? sectionTimeLeft : globalTimeLeft)}
              </div>
            </div>
          </div>

          {/* 2. Candidate Info */}
          <div style={{ backgroundColor: "var(--bg-card)", borderRadius: "16px", border: "1.5px solid var(--border-color)", padding: "20px", boxShadow: "var(--card-shadow)" }}>
            <span style={{ fontSize: "11px", fontWeight: "700", color: "var(--text-muted)", textTransform: "uppercase", marginBottom: "16px", display: "block" }}>
              👤 Aspirant Identity
            </span>
            <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
              <div style={{ width: "46px", height: "46px", borderRadius: "50%", backgroundColor: "rgba(110, 63, 243, 0.1)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "18px", fontWeight: "bold", color: "var(--violet)" }}>
                {candidateName.charAt(0)}
              </div>
              <div style={{ overflow: "hidden" }}>
                <h3 style={{ fontSize: "15px", fontWeight: "700", color: "var(--text-primary)", margin: "0 0 2px 0", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>{candidateName}</h3>
                <span style={{ fontSize: "12px", color: "var(--violet)", fontWeight: "600", display: "block", whiteSpace: "nowrap", textOverflow: "ellipsis", overflow: "hidden" }}>
                  {examSubject}
                </span>
              </div>
            </div>
          </div>

          {/* 3. Real-Time Palette Grid */}
          {showPaletteMobile && <div className="palette-overlay" onClick={() => setShowPaletteMobile(false)}></div>}
          <div className={`question-palette ${!showPaletteMobile ? "mobile-hidden" : ""}`} style={{ backgroundColor: "var(--bg-card)", borderRadius: "16px", border: "1.5px solid var(--border-color)", padding: "20px", boxShadow: "var(--card-shadow)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <span style={{ fontSize: "11px", fontWeight: "700", color: "var(--text-muted)", textTransform: "uppercase", display: "block" }}>
                🎨 Navigation Palette
              </span>
              <button 
                className="mobile-palette-close" 
                onClick={() => setShowPaletteMobile(false)}
                style={{ background: "none", border: "none", color: "var(--text-primary)", cursor: "pointer" }}
              >
                <X size={20} />
              </button>
            </div>
            
            {/* Legend inside Palette */}
            <div className="quiz-timer-legend" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", fontSize: "11px", fontWeight: "600", color: "var(--text-secondary)", marginBottom: "16px", paddingBottom: "16px", borderBottom: "1.5px solid var(--border-color)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}><span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: "#10B981" }} /> Answered</div>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}><span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: "#C51414" }} /> Not Answered</div>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}><span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: "var(--border-color)" }} /> Not Visited</div>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}><Bookmark size={13} fill="#F4C842" color="#F4C842" style={{ flexShrink: 0 }} /> Review</div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: "8px", paddingRight: "12px" }}>
              {currentQuestions.slice(palettePage * itemsPerPage, palettePage * itemsPerPage + itemsPerPage).map((_, i) => {
                const idx = palettePage * itemsPerPage + i;
                const status = getPaletteStatus(idx);
                const isCurrent = currentQuestionIndex === idx;

                let bg = "var(--bg-card)";
                let col = "var(--text-primary)";
                let bdr = "1.5px solid var(--border-color)";

                if (status === "answered") { bg = "#10B981"; col = "#FFF"; bdr = "none"; }
                else if (status === "review") { bg = "#F4C842"; col = "#FFF"; bdr = "none"; }
                else if (status === "visited") { bg = "#C51414"; col = "#FFF"; bdr = "none"; }

                const isLocked = lockPreviousQuestions && idx < currentQuestionIndex;

                return (
                  <button
                    key={idx}
                    onClick={() => {
                      if (!isLocked) navigateToQuestion(idx);
                    }}
                    disabled={isLocked}
                    style={{
                      height: "36px", borderRadius: "8px", backgroundColor: bg, color: col, 
                      border: isCurrent ? "2px solid var(--text-primary)" : bdr,
                      fontWeight: "700", fontSize: "13px", 
                      cursor: isLocked ? "not-allowed" : "pointer",
                      opacity: isLocked ? 0.5 : 1,
                      boxShadow: isCurrent ? "0 0 0 2px rgba(110, 63, 243, 0.2)" : "none"
                    }}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
            
            {(() => {
              const totalPages = Math.ceil(currentQuestions.length / itemsPerPage);
              if (totalPages <= 1) return null;

              let startPage = Math.max(0, palettePage - 2);
              let endPage = Math.min(totalPages - 1, startPage + 4);
              
              if (endPage - startPage < 4) {
                startPage = Math.max(0, endPage - 4);
              }

              const visiblePages = [];
              for (let i = startPage; i <= endPage; i++) {
                visiblePages.push(i);
              }

              return (
                <div style={{ display: "flex", justifyContent: "center", gap: "6px", alignItems: "center", marginTop: "16px", paddingTop: "12px", borderTop: "1.5px solid var(--border-color)", flexWrap: "wrap", paddingRight: "12px" }}>
                  {/* Prev Button */}
                  <button 
                    onClick={() => setPalettePage(Math.max(0, palettePage - 1))}
                    disabled={palettePage === 0}
                    style={{ width: "32px", height: "32px", display: "flex", alignItems: "center", justifyContent: "center", borderRadius: "8px", backgroundColor: "var(--bg-card)", border: "1.5px solid var(--border-color)", cursor: palettePage === 0 ? "not-allowed" : "pointer", opacity: palettePage === 0 ? 0.5 : 1, fontWeight: "bold", color: "var(--text-secondary)", transition: "all 0.2s" }}
                  >
                    {"<"}
                  </button>

                  {/* Page Numbers */}
                  {visiblePages.map((p) => (
                    <button
                      key={p}
                      onClick={() => setPalettePage(p)}
                      style={{
                        width: "32px", height: "32px", display: "flex", alignItems: "center", justifyContent: "center", borderRadius: "8px", cursor: "pointer", transition: "all 0.2s",
                        backgroundColor: palettePage === p ? "#3B82F6" : "var(--bg-card)",
                        border: palettePage === p ? "none" : "1.5px solid var(--border-color)",
                        color: palettePage === p  ? "var(--primary-foreground, #ffffff)" : "var(--text-primary)",
                        fontWeight: "700",
                        fontSize: "13px",
                        boxShadow: palettePage === p ? "0 4px 10px rgba(59, 130, 246, 0.3)" : "none"
                      }}
                    >
                      {p + 1}
                    </button>
                  ))}

                  {/* Next Button */}
                  <button 
                    onClick={() => setPalettePage(Math.min(totalPages - 1, palettePage + 1))}
                    disabled={palettePage === totalPages - 1}
                    style={{ width: "32px", height: "32px", display: "flex", alignItems: "center", justifyContent: "center", borderRadius: "8px", backgroundColor: "var(--bg-card)", border: "1.5px solid var(--border-color)", cursor: palettePage === totalPages - 1 ? "not-allowed" : "pointer", opacity: palettePage === totalPages - 1 ? 0.5 : 1, fontWeight: "bold", color: "var(--text-secondary)", transition: "all 0.2s" }}
                  >
                    {">"}
                  </button>
                </div>
              );
            })()}
          </div>

        </div>

      </div>

      {/* ─── MOBILE STICKY FOOTER ─── */}
      <div className="mobile-quiz-footer">
        <div className="mobile-progress-bar-container">
          <div 
            className="mobile-progress-fill" 
            style={{ width: `${currentQuestions.length > 0 ? ((currentQuestionIndex) / currentQuestions.length) * 100 : 0}%` }}
          ></div>
        </div>

        <div className="mobile-footer-nav">
          <button
            className="quiz-btn-previous"
            onClick={() => navigateToQuestion(Math.max(currentQuestionIndex - 1, 0))}
            disabled={currentQuestionIndex === 0 || lockPreviousQuestions}
            style={{
              display: "flex", alignItems: "center", justifyContent: "center", gap: "6px",
              background: "#F1EFFA", color: "#2D1B69", border: "1.5px solid #D8D3F0",
              borderRadius: "10px", fontWeight: "700",
              cursor: (currentQuestionIndex === 0 || lockPreviousQuestions) ? "not-allowed" : "pointer",
              opacity: (currentQuestionIndex === 0 || lockPreviousQuestions) ? 0.5 : 1,
              transition: "all 0.15s ease"
            }}
          >
            <ArrowLeft size={16} /> Prev
          </button>

          {currentQuestionIndex < currentQuestions.length - 1 ? (
            <button
              className="quiz-btn-next"
              onClick={() => navigateToQuestion(currentQuestionIndex + 1)}
              style={{
                display: "flex", alignItems: "center", justifyContent: "center", gap: "6px",
                background: "#3730A3", color: "#FFFFFF", border: "none",
                borderRadius: "10px", fontWeight: "700", cursor: "pointer",
                transition: "all 0.15s ease"
              }}
            >
              Next <ArrowRight size={16} />
            </button>
          ) : (
            <button
              className="quiz-btn-submit"
              onClick={() => {
                if (currentSectionIndex < sections.length - 1) {
                  handleNextSection();
                } else {
                  submitQuiz();
                }
              }}
              disabled={isPreview}
              title={isPreview ? "Submitting disabled in Preview Mode" : ""}
              style={{
                display: "flex", alignItems: "center", justifyContent: "center", gap: "6px",
                background: isPreview ? "#6b7280" : "#16A34A", color: "#FFFFFF", border: "none",
                borderRadius: "10px", fontWeight: "700",
                cursor: isPreview ? "not-allowed" : "pointer",
                transition: "all 0.15s ease"
              }}
            >
              {isPreview ? "Preview" : (currentSectionIndex < sections.length - 1 ? "Next Section" : "Submit Test")}
            </button>
          )}
        </div>
        
        <button 
          className="mobile-fab-palette"
          onClick={() => setShowPaletteMobile(!showPaletteMobile)}
          title="Question Palette"
          aria-label="Toggle Question Palette"
        >
          <div className="fab-icon-container">
            <LayoutGrid size={24} />
          </div>
        </button>
      </div>

    </div>
    
    {/* ── INSTRUCTIONS MODAL ── */}
    {showInstructionsModal && (
      <div style={{ position: "fixed", top: 0, left: 0, width: "100%", height: "100%", backgroundColor: "rgba(0,0,0,0.7)", zIndex: 9999, display: "flex", justifyContent: "center", alignItems: "center" }}>
        <div style={{ backgroundColor: "var(--bg-card)", color: "var(--text-primary)", width: "600px", maxWidth: "90%", borderRadius: "16px", padding: "32px", position: "relative", boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.5)", border: "1.5px solid var(--border-color)" }}>
          <button 
            onClick={() => setShowInstructionsModal(false)}
            style={{ position: "absolute", top: "20px", right: "20px", background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer" }}
          >
            <X size={24} />
          </button>
          <h2 style={{ margin: "0 0 24px 0", fontSize: "22px", borderBottom: "1px solid var(--border-color)", paddingBottom: "16px" }}>Test Instructions</h2>
          
          <div style={{ maxHeight: "60vh", overflowY: "auto", fontSize: "14px", lineHeight: "1.6" }}>
            <p><strong>1. General Guidelines:</strong></p>
            <ul style={{ paddingLeft: "20px", marginBottom: "16px" }}>
              <li>Ensure you have a stable internet connection.</li>
              <li>Do not refresh the page or press the back button during the test.</li>
              <li>The test will automatically submit when the timer runs out.</li>
            </ul>
            
            <p><strong>2. Navigation:</strong></p>
            <ul style={{ paddingLeft: "20px", marginBottom: "16px" }}>
              <li>Use the <strong>Next</strong> and <strong>Previous</strong> buttons to move between questions.</li>
              <li>Use the <strong>Question Palette</strong> on the right to jump to specific questions.</li>
            </ul>
            
            <p><strong>3. Marking System:</strong></p>
            <ul style={{ paddingLeft: "20px", marginBottom: "16px" }}>
              <li><span style={{ color: "#16A34A", fontWeight: "bold" }}>Answered:</span> Questions you have saved an answer for.</li>
              <li><span style={{ color: "#DC2626", fontWeight: "bold" }}>Not Answered:</span> Questions you visited but didn't answer.</li>
              <li><span style={{ color: "#F59E0B", fontWeight: "bold" }}>Review:</span> Questions you marked to look at again later.</li>
              <li><span style={{ color: "var(--text-muted)", fontWeight: "bold" }}>Not Visited:</span> Questions you haven't seen yet.</li>
            </ul>
            
            <p><strong>4. Anti-Cheat:</strong></p>
            <ul style={{ paddingLeft: "20px", marginBottom: "0" }}>
              <li>Exiting full-screen mode will trigger a warning.</li>
              <li>Multiple violations may lead to automatic submission of your test.</li>
            </ul>
          </div>
          
          <div style={{ marginTop: "24px", textAlign: "right" }}>
            <button 
              onClick={() => setShowInstructionsModal(false)}
              style={{ background: "var(--primary)", color: "var(--primary-foreground)", padding: "10px 24px", borderRadius: "8px", fontWeight: "600", border: "none", cursor: "pointer" }}
            >
              Understood, Resume Test
            </button>
          </div>
        </div>
      </div>
    )}

  </div>
)
}
export default QuizMulti;
