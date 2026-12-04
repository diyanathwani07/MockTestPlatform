const PracticeQuiz = require("../models/PracticeQuiz");
const PracticeSession = require("../models/PracticeSession");
const { GoogleGenAI, Type } = require("@google/genai");
const logAction = require("../utils/logger");
const { notifyAllStudents, notifyContentTeamSlack } = require("../services/notificationService");
const applyExamFilters = require("../utils/applyExamFilters");

// @desc    Get all practice quizzes
// @route   GET /api/practice
// @access  Private
const getPracticeQuizzes = async (req, res) => {
  try {
    const filter = {};
    if (req.query.deleted === "true") {
      filter.isDeleted = true;
    } else {
      filter.isDeleted = { $ne: true };
    }

    applyExamFilters(filter, req.query);
    if (req.query.subject) {
      filter.subject = req.query.subject;
    }

    // Only show published practice tests to regular students
    if (!req.user || (req.user.role !== "admin" && req.user.role !== "superadmin")) {
      filter.status = "Published";
    }

    let quizzes = await PracticeQuiz.find(filter).populate("createdBy", "fullName email").sort({ createdAt: -1 });

    // Compute questionCount for each quiz (including modular sections)
    const Section = require("../models/Section");
    
    // Gather all section IDs from modular quizzes to batch fetch
    const sectionIds = [];
    for (const quiz of quizzes) {
      if (quiz.hasModularSections && quiz.hasModularSections()) {
        for (const ref of (quiz.sections || [])) {
          const secId = ref.sectionId || ref._id || ref;
          if (secId) sectionIds.push(secId);
        }
      }
    }
    
    // Batch fetch all sections in one query
    const sections = sectionIds.length > 0 
      ? await Section.find({ _id: { $in: sectionIds } }).select("questions") 
      : [];
    const sectionQuestionCountMap = new Map(
      sections.map(s => [s._id.toString(), (s.questions || []).length])
    );

    let results = [];
    for (const quiz of quizzes) {
      const qObj = quiz.toObject();
      let questionCount = (qObj.questions || []).length;
      // If modular, count questions from sections too
      if (quiz.hasModularSections && quiz.hasModularSections()) {
        questionCount = 0; // reset, sections hold the questions
        for (const ref of (qObj.sections || [])) {
          const secId = ref.sectionId || ref._id || ref;
          if (secId) {
            const count = sectionQuestionCountMap.get(secId.toString()) || 0;
            questionCount += count;
          }
        }
      }
      qObj.questionCount = questionCount;
      results.push(qObj);
    }

    if (req.user) {
      const User = require("../models/User");
      const user = await User.findById(req.user._id).select("purchasedPractice");
      const purchasedPracticeIds = (user?.purchasedPractice || []).map((id) => id.toString());
      results = results.map((qObj) => {
        qObj.isPurchased = purchasedPracticeIds.includes(qObj._id.toString());
        return qObj;
      });
    }

    res.json(results);
  } catch (error) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Get single practice quiz
// @route   GET /api/practice/:id
// @access  Private
const getPracticeQuizById = async (req, res) => {
  try {
    let quiz = await PracticeQuiz.findById(req.params.id);
    if (!quiz) {
      const Quiz = require("../models/Quiz");
      quiz = await Quiz.findById(req.params.id);
    }
    if (!quiz) return res.status(404).json({ message: "Practice Quiz not found" });

    let quizObj = quiz.toObject();

    // If modular, fetch sections
    if (quiz.hasModularSections && quiz.hasModularSections()) {
      const Section = require("../models/Section");
      const populatedSections = [];
      const sortedRefs = [...quiz.sections].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

      for (const ref of sortedRefs) {
        const section = await Section.findById(ref.sectionId)
          .populate("questions")
          .populate("subsections.easy")
          .populate("subsections.medium")
          .populate("subsections.hard");
        
        if (section) {
          const sec = section.toObject();
          populatedSections.push({
            _id: sec._id,
            title: sec.title,
            description: sec.description,
            type: sec.type,
            duration: sec.duration,
            marksPerQuestion: sec.marksPerQuestion,
            negativeMarking: sec.negativeMarking,
            questionLimit: sec.questionLimit,
            randomizeOptions: sec.randomizeOptions,
            questions: sec.questions || [],
            subsections: sec.subsections || { easy: [], medium: [], hard: [] },
            mode: ref.mode,
            order: ref.order,
          });
        }
      }
      quizObj.sections = populatedSections;
    }

    const formatQuestionForClient = (q, isStudentUser) => {
      if (isStudentUser) {
        const mappedQ = q.toObject ? q.toObject() : JSON.parse(JSON.stringify(q));
        delete mappedQ.correctAnswer;
        delete mappedQ.correctAnswerObfuscated;
        delete mappedQ.explanation;
        delete mappedQ.explanations;
        return mappedQ;
      }

      const incorrectRaw = q.explanations?.incorrect;
      let incorrectPlain = {};
      if (incorrectRaw instanceof Map) {
        incorrectPlain = Object.fromEntries(incorrectRaw);
      } else if (incorrectRaw && typeof incorrectRaw === "object") {
        incorrectPlain = Object.fromEntries(Object.entries(incorrectRaw));
      }
      const mappedQ = q.toObject ? q.toObject() : JSON.parse(JSON.stringify(q));
      mappedQ.explanations = {
        ...mappedQ.explanations,
        incorrect: incorrectPlain
      };
      return mappedQ;
    };

    const isStudent = req.user && req.user.role === "user";

    quizObj.questions = (quizObj.questions || []).map(q => formatQuestionForClient(q, isStudent));

    if (quizObj.sections && quizObj.sections.length > 0) {
      quizObj.sections = quizObj.sections.map(sec => {
        if (sec.questions && sec.questions.length > 0) {
          sec.questions = sec.questions.map(q => formatQuestionForClient(q, isStudent));
        }
        if (sec.subsections) {
          ["easy", "medium", "hard"].forEach(level => {
            if (sec.subsections[level] && sec.subsections[level].length > 0) {
              sec.subsections[level] = sec.subsections[level].map(q => formatQuestionForClient(q, isStudent));
            }
          });
        }
        return sec;
      });
    }

    res.json(quizObj);
  } catch (error) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Create a practice quiz
// @route   POST /api/practice
// @access  Private/Admin
const createPracticeQuiz = async (req, res) => {
  try {
    const { 
      examName,
      title, 
      subject, 
      description, 
      duration,
      marksPerQuestion,
      negativeMarking,
      questions, 
      shuffleQuestions, 
      shuffleOptions, 
      randomSelection, 
      questionsPerAttempt, 
      status,
      isPaid,
      price,
      detailedDescription,
      plans
    } = req.body;

    const quiz = new PracticeQuiz({
      examName: examName || "",
      examStructureId: req.body.examStructureId || null,
      examSeriesId: req.body.examSeriesId || null,
      linkedExamId: req.body.linkedExamId || null,
      title,
      subject,
      description,
      duration: duration || 0,
      marksPerQuestion: marksPerQuestion || 1,
      negativeMarking: negativeMarking || 0,
      questions: questions || [],
      isModular: req.body.isModular || false,
      sections: req.body.sections || [],
      shuffleQuestions: shuffleQuestions || false,
      shuffleOptions: shuffleOptions || false,
      randomSelection: randomSelection || false,
      questionsPerAttempt: questionsPerAttempt || 20,
      createdBy: req.user._id,
      status: status || "Draft",
      publishedAt: status === "Published" ? Date.now() : null,
      isPaid: isPaid || false,
      price: price || 0,
      detailedDescription: detailedDescription || "",
      plans: plans || [],
      showResultAfterSubmission: req.body.showResultAfterSubmission !== undefined ? req.body.showResultAfterSubmission : true,
      showCorrectAnswers: req.body.showCorrectAnswers !== undefined ? req.body.showCorrectAnswers : true,
      showExplanations: req.body.showExplanations !== undefined ? req.body.showExplanations : true,
      showAnswerReview: req.body.showAnswerReview !== undefined ? req.body.showAnswerReview : true,
      practiceResultReleaseMode: req.body.practiceResultReleaseMode || "immediate",
      practiceResultReleaseDate: req.body.practiceResultReleaseDate || null,
    });

    const createdQuiz = await quiz.save();
    if (createdQuiz.status === "Published") {
      notifyAllStudents({
        type: "NEW_PRACTICE_PUBLISHED",
        title: "New practice quiz available",
        message: `A new practice quiz "${createdQuiz.title}" (${createdQuiz.subject}) is now available to practice!`,
        link: `/dashboard/practice/test/${createdQuiz._id}`,
        relatedId: createdQuiz._id
      });
      notifyContentTeamSlack(`📝 New practice quiz published: "${createdQuiz.title}" (${createdQuiz.subject})`);
    }

    // Pre-generate AI explanations in the background when a practice quiz is created
    if (process.env.GEMINI_API_KEY && createdQuiz.questions && createdQuiz.questions.length > 0) {
      generateExplanationsForQuizById(createdQuiz._id).catch(err => {
        console.error("[createPracticeQuiz] Background AI explanation generation failed:", err.message);
      });
    }

    res.status(201).json(createdQuiz);
  } catch (error) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Update a practice quiz
// @route   PUT /api/practice/:id
// @access  Private/Admin
const updatePracticeQuiz = async (req, res) => {
  try {
    console.log("[updatePracticeQuiz] req.body result settings:", {
      showResultAfterSubmission: req.body.showResultAfterSubmission,
      showCorrectAnswers: req.body.showCorrectAnswers,
      showExplanations: req.body.showExplanations,
      showAnswerReview: req.body.showAnswerReview,
      practiceResultReleaseMode: req.body.practiceResultReleaseMode,
      practiceResultReleaseDate: req.body.practiceResultReleaseDate
    });
    const quiz = await PracticeQuiz.findById(req.params.id);
    if (!quiz) return res.status(404).json({ message: "Practice Quiz not found" });

    // Deep copy plans before modifying
    const originalPlans = quiz.plans ? JSON.parse(JSON.stringify(quiz.plans)) : [];

    if (req.body.examName !== undefined) quiz.examName = req.body.examName;
    if (req.body.examStructureId !== undefined) quiz.examStructureId = req.body.examStructureId || null;
    if (req.body.examSeriesId !== undefined) quiz.examSeriesId = req.body.examSeriesId || null;
    if (req.body.linkedExamId !== undefined) quiz.linkedExamId = req.body.linkedExamId || null;
    quiz.title = req.body.title || quiz.title;
    quiz.subject = req.body.subject || quiz.subject;
    quiz.description = req.body.description !== undefined ? req.body.description : quiz.description;
    if (req.body.duration !== undefined) quiz.duration = req.body.duration;
    if (req.body.marksPerQuestion !== undefined) quiz.marksPerQuestion = req.body.marksPerQuestion;
    if (req.body.negativeMarking !== undefined) quiz.negativeMarking = req.body.negativeMarking;
    quiz.shuffleQuestions = req.body.shuffleQuestions ?? quiz.shuffleQuestions;
    quiz.shuffleOptions = req.body.shuffleOptions ?? quiz.shuffleOptions;
    quiz.randomSelection = req.body.randomSelection ?? quiz.randomSelection;
    quiz.questionsPerAttempt = req.body.questionsPerAttempt ?? quiz.questionsPerAttempt;
    
    if (req.body.showResultAfterSubmission !== undefined) quiz.showResultAfterSubmission = req.body.showResultAfterSubmission;
    if (req.body.showCorrectAnswers !== undefined) quiz.showCorrectAnswers = req.body.showCorrectAnswers;
    if (req.body.showExplanations !== undefined) quiz.showExplanations = req.body.showExplanations;
    if (req.body.showAnswerReview !== undefined) quiz.showAnswerReview = req.body.showAnswerReview;
    if (req.body.practiceResultReleaseMode !== undefined) quiz.practiceResultReleaseMode = req.body.practiceResultReleaseMode;
    if (req.body.practiceResultReleaseDate !== undefined) quiz.practiceResultReleaseDate = req.body.practiceResultReleaseDate;

    if (req.body.isModular !== undefined) quiz.isModular = req.body.isModular;
    if (req.body.sections) quiz.sections = req.body.sections;

    if (req.body.questions) {
      quiz.questions = req.body.questions;
    }

    if (req.body.isPaid !== undefined) quiz.isPaid = req.body.isPaid;
    if (req.body.price !== undefined) quiz.price = req.body.price;
    if (req.body.detailedDescription !== undefined) quiz.detailedDescription = req.body.detailedDescription;
    if (req.body.plans !== undefined) quiz.plans = req.body.plans;

    if (req.body.status) {
      if (req.body.status === "Published" && quiz.status !== "Published") {
        quiz.publishedAt = Date.now();
        notifyAllStudents({
          type: "NEW_PRACTICE_PUBLISHED",
          title: "New practice quiz available",
          message: `A new practice quiz "${quiz.title}" (${quiz.subject}) is now available to practice!`,
          link: `/dashboard/practice/test/${quiz._id}`,
          relatedId: quiz._id
        });
        notifyContentTeamSlack(`📝 New practice quiz published: "${quiz.title}" (${quiz.subject})`);
      } else if (req.body.status === "Draft") {
        quiz.publishedAt = null;
      }
      quiz.status = req.body.status;
    }

    const updatedQuiz = await quiz.save();

    let hasPlanChanges = false;
    if (req.body.plans !== undefined) {
      const updatedPlans = updatedQuiz.plans || [];
      const maxLength = Math.max(originalPlans.length, updatedPlans.length);

      for (let i = 0; i < maxLength; i++) {
        if (i >= originalPlans.length) {
          const plan = updatedPlans[i];
          await logAction(
            "ADDED_PAID_PLAN",
            req.user?.fullName || "Admin",
            `${updatedQuiz.title} - Added plan: ${plan.planName || plan.durationMonths + " month(s)"} at ₹${plan.price}`,
            "PracticeQuiz",
            req.ip
          );
          hasPlanChanges = true;
        } else if (i >= updatedPlans.length) {
          const plan = originalPlans[i];
          await logAction(
            "REMOVED_PAID_PLAN",
            req.user?.fullName || "Admin",
            `${updatedQuiz.title} - Removed plan: ${plan.planName || plan.durationMonths + " month(s)"}`,
            "PracticeQuiz",
            req.ip
          );
          hasPlanChanges = true;
        } else {
          const p1 = originalPlans[i];
          const p2 = updatedPlans[i];
          if (
            p1.planName !== p2.planName ||
            p1.durationMonths !== p2.durationMonths ||
            p1.originalPrice !== p2.originalPrice ||
            p1.discountPercent !== p2.discountPercent ||
            p1.price !== p2.price ||
            p1.discountLabel !== p2.discountLabel ||
            p1.isActive !== p2.isActive
          ) {
            await logAction(
              "UPDATED_PAID_PLAN",
              req.user?.fullName || "Admin",
              `${updatedQuiz.title} - Updated plan: ${p2.planName || p2.durationMonths + " month(s)"}`,
              "PracticeQuiz",
              req.ip
            );
            hasPlanChanges = true;
          }
        }
      }
    }

    if (!hasPlanChanges) {
      await logAction(
        "UPDATE_PRACTICE_QUIZ",
        req.user?.fullName || "Admin",
        updatedQuiz.title,
        "PracticeQuiz",
        req.ip
      );
    }

    res.json(updatedQuiz);
  } catch (error) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Delete a practice quiz (soft delete)
// @route   DELETE /api/practice/:id
// @access  Private/Admin
const deletePracticeQuiz = async (req, res) => {
  try {
    const quiz = await PracticeQuiz.findByIdAndUpdate(
      req.params.id,
      { isDeleted: true, deletedAt: new Date() },
      { new: true }
    );
    if (!quiz) return res.status(404).json({ message: "Practice Quiz not found" });

    res.json({ message: "Practice Quiz moved to recycle bin" });
  } catch (error) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Restore a practice quiz
// @route   PUT /api/practice/:id/restore
// @access  Private/Admin
const restorePracticeQuiz = async (req, res) => {
  try {
    const quiz = await PracticeQuiz.findByIdAndUpdate(
      req.params.id,
      { isDeleted: false, deletedAt: null },
      { new: true }
    );
    if (!quiz) return res.status(404).json({ message: "Practice Quiz not found" });
    res.json({ message: "Practice Quiz restored successfully" });
  } catch (error) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Permanently delete a practice quiz
// @route   DELETE /api/practice/:id/permanent
// @access  Private/Admin
const permanentlyDeletePracticeQuiz = async (req, res) => {
  try {
    const quiz = await PracticeQuiz.findByIdAndDelete(req.params.id);
    if (!quiz) return res.status(404).json({ message: "Practice Quiz not found" });
    res.json({ message: "Practice Quiz permanently deleted" });
  } catch (error) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

const generateExplanationsForQuizById = async (quizId) => {
  const quiz = await PracticeQuiz.findById(quizId);
  if (!quiz) return { notFound: true, updatedCount: 0, quiz: null };

  const pendingQuestions = quiz.questions.filter(q => !q.aiGenerated);

  if (pendingQuestions.length === 0) {
    return { alreadyComplete: true, updatedCount: 0, quiz };
  }

  // Force Gemini AI Studio mode by temporarily clearing Google Cloud credentials env vars
  const tempCreds = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  const tempGha = process.env.GOOGLE_GHA_CREDS_PATH;
  const tempVertex = process.env.GOOGLE_GENAI_USE_VERTEXAI;
  delete process.env.GOOGLE_APPLICATION_CREDENTIALS;
  delete process.env.GOOGLE_GHA_CREDS_PATH;
  delete process.env.GOOGLE_GENAI_USE_VERTEXAI;

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

  // Restore them if needed
  if (tempCreds) process.env.GOOGLE_APPLICATION_CREDENTIALS = tempCreds;
  if (tempGha) process.env.GOOGLE_GHA_CREDS_PATH = tempGha;
  if (tempVertex) process.env.GOOGLE_GENAI_USE_VERTEXAI = tempVertex;

  let updatedCount = 0;
  const batchSize = 3;

  for (let i = 0; i < pendingQuestions.length; i += batchSize) {
    const batch = pendingQuestions.slice(i, i + batchSize);

    const promptText = `
You are an expert educator. I will provide a batch of multiple-choice practice questions.
For each question, I will provide the question text, options, and the correct answer.

For EACH question, I need:
1. "correct": A concise, single-sentence (one-line) explanation of why the correct answer is correct. Keep it extremely brief.
2. "incorrect": Concise, single-sentence (one-line) explanations for WHY each of the other options is incorrect. Keep each explanation extremely brief.
3. "conceptSummary": A brief 1-2 sentence summary of the core concept being tested.

Here are the questions:
${JSON.stringify(batch.map(q => ({
  id: q._id,
  questionEnglish: q.questionEnglish,
  options: q.options,
  correctAnswer: q.correctAnswer
})), null, 2)}
`;

    const schema = {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          correct: { type: Type.STRING, description: "Strictly a single-sentence/one-line explanation of the correct answer" },
          incorrect: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                option: { type: Type.STRING, description: "The text of the incorrect option (exactly matching one of the options)" },
                explanation: { type: Type.STRING, description: "Strictly a single-sentence/one-line explanation of why this option is incorrect" }
              },
              required: ["option", "explanation"]
            }
          },
          conceptSummary: { type: Type.STRING }
        },
        required: ["id", "correct", "incorrect", "conceptSummary"]
      }
    };

    try {
      const { generateContentWithFallback } = require("../utils/geminiHelper");
      const response = await generateContentWithFallback(ai, promptText, {
        responseMimeType: 'application/json',
        responseSchema: schema,
        temperature: 0.3,
      });

      const generatedData = JSON.parse(response.text);

      generatedData.forEach(genData => {
        const qIndex = quiz.questions.findIndex(q => q._id.toString() === genData.id);
        if (qIndex !== -1) {
          const incorrectMap = new Map();
          if (Array.isArray(genData.incorrect)) {
            genData.incorrect.forEach(item => {
              if (item.option && item.explanation) {
                incorrectMap.set(item.option, item.explanation);
              }
            });
          }

          const existingCorrect = (quiz.questions[qIndex].explanations?.correct || "").trim();
          quiz.questions[qIndex].explanations = {
            correct: existingCorrect || genData.correct || "",
            incorrect: incorrectMap,
            conceptSummary: genData.conceptSummary || ""
          };
          quiz.questions[qIndex].aiGenerated = true;
          updatedCount++;
        }
      });
    } catch (batchError) {
      console.error("Error generating batch:", batchError);
    }
  }

  await quiz.save();
  return { updatedCount, quiz };
};

// @desc    Generate AI Explanations for ungenerated questions in a quiz
// @route   POST /api/practice/:id/generate-ai
// @access  Private/Admin
const generateAIExplanations = async (req, res) => {
  try {
    const result = await generateExplanationsForQuizById(req.params.id);
    if (result.notFound) return res.status(404).json({ message: "Practice Quiz not found" });
    if (result.alreadyComplete) {
      return res.json({ message: "All questions already have AI explanations generated.", quiz: result.quiz });
    }
    res.json({ message: `Successfully generated AI explanations for ${result.updatedCount} questions.`, quiz: result.quiz });
  } catch (error) {
    console.error("AI Generation Error:", error);
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// ── SESSION HELPERS ──

function shuffle(array) {
  let currentIndex = array.length, randomIndex;
  while (currentIndex !== 0) {
    randomIndex = Math.floor(Math.random() * currentIndex);
    currentIndex--;
    [array[currentIndex], array[randomIndex]] = [array[randomIndex], array[currentIndex]];
  }
  return array;
}

// @desc    Get or create a practice session (handles shuffle/randomization)
// @route   GET /api/practice/:id/session
// @access  Private
const getOrCreatePracticeSession = async (req, res) => {
  try {
    const { id } = req.params;
    const { restart } = req.query;
    const userId = req.user._id;

    let quiz = await PracticeQuiz.findById(id);
    if (!quiz) {
      const Quiz = require("../models/Quiz");
      quiz = await Quiz.findById(id);
    }
    if (!quiz) return res.status(404).json({ message: "Practice Quiz not found" });

    let allQuestions = [];
    if (quiz.hasModularSections && quiz.hasModularSections()) {
      const Section = require("../models/Section");
      for (const ref of [...quiz.sections].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))) {
        const section = await Section.findById(ref.sectionId).populate("questions").populate("subsections.easy").populate("subsections.medium").populate("subsections.hard");
        if (section) {
          if (section.questions) allQuestions.push(...section.questions);
          if (section.subsections) {
            allQuestions.push(...(section.subsections.easy || []));
            allQuestions.push(...(section.subsections.medium || []));
            allQuestions.push(...(section.subsections.hard || []));
          }
        }
      }
    } else {
      allQuestions = quiz.questions || [];
    }

    let session = await PracticeSession.findOne({ userId, practiceQuizId: id });

    if (session && restart === "true") {
      await session.deleteOne();
      session = null;
    }

    if (!session) {
      let questionIndices = Array.from({ length: allQuestions.length }, (_, i) => i);

      if (quiz.randomSelection && !quiz.isModular) {
        questionIndices = shuffle(questionIndices);
        const limit = quiz.questionsPerAttempt || 20;
        questionIndices = questionIndices.slice(0, limit);
      } else if (quiz.shuffleQuestions && !quiz.isModular) {
        questionIndices = shuffle(questionIndices);
      }

      const optionsOrder = {};
      questionIndices.forEach((qIdx) => {
        const q = allQuestions[qIdx];
        if (q && q.options) {
          const originalOptionsLength = q.options.length;
          let optIndices = Array.from({ length: originalOptionsLength }, (_, i) => i);
          if (quiz.shuffleOptions) {
            optIndices = shuffle(optIndices);
          }
          optionsOrder[qIdx] = optIndices;
        }
      });

      session = new PracticeSession({
        userId,
        practiceQuizId: id,
        questionsOrder: questionIndices,
        optionsOrder
      });

      await session.save();
    }

    res.json(session);
  } catch (error) {
    console.error("Session Error:", error);
    res.status(500).json({ message: "Server Error" });
  }
};

// @desc    Convert a Practice Quiz into a real Exam (Quiz model)
// @route   POST /api/practice/:id/convert-to-exam
// @access  Private (Admin)
const convertToExam = async (req, res) => {
  try {
    const { id } = req.params;
    const practiceQuiz = await PracticeQuiz.findById(id);
    if (!practiceQuiz) {
      return res.status(404).json({ message: "Practice Quiz not found" });
    }

    const Quiz = require("../models/Quiz");
    
    // Map practice questions to legacy question schema format for the Exam
    const questions = practiceQuiz.questions.map(q => ({
      questionEnglish: q.questionEnglish,
      questionHindi: q.questionHindi,
      options: q.options,
      correctAnswer: q.correctAnswer,
      explanation: q.explanations?.correct || ""
    }));

    const newQuiz = new Quiz({
      title: `${practiceQuiz.title} (Exam)`,
      subject: practiceQuiz.subject,
      description: practiceQuiz.description,
      duration: 30, // Default duration, admin can edit later
      marksPerQuestion: 1,
      questions: questions,
      status: "Draft",
      published: false,
      quizType: "exam",
      createdBy: req.user._id
    });

    await newQuiz.save();
    res.status(201).json({ message: "Successfully converted to Real Quiz", quizId: newQuiz._id });
  } catch (error) {
    console.error("Convert to Exam Error:", error);
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Verify practice question correct answer and explanation
// @route   POST /api/practice/:id/questions/:questionId/verify
// @access  Private
const verifyPracticeQuestion = async (req, res) => {
  try {
    const { id, questionId } = req.params;
    let quiz = await PracticeQuiz.findById(id);
    if (!quiz) {
      const Quiz = require("../models/Quiz");
      quiz = await Quiz.findById(id);
    }
    if (!quiz) return res.status(404).json({ message: "Practice Quiz not found" });

    let question = null;

    // First search in quiz.questions
    if (quiz.questions && quiz.questions.length > 0) {
      question = quiz.questions.id(questionId);
    }

    // If not found and modular sections, search in sections
    if (!question && quiz.hasModularSections && quiz.hasModularSections()) {
      const Section = require("../models/Section");
      for (const ref of quiz.sections) {
        const section = await Section.findById(ref.sectionId)
          .populate("questions")
          .populate("subsections.easy")
          .populate("subsections.medium")
          .populate("subsections.hard");
        if (section) {
          let q = section.questions.find(item => item._id.toString() === questionId);
          if (q) {
            question = q;
            break;
          }
          if (section.type === 'coding' && section.subsections) {
            const allCoding = [
              ...(section.subsections.easy || []),
              ...(section.subsections.medium || []),
              ...(section.subsections.hard || [])
            ];
            q = allCoding.find(item => item._id.toString() === questionId);
            if (q) {
              question = q;
              break;
            }
          }
        }
      }
    }

    if (!question) {
      return res.status(404).json({ message: "Question not found" });
    }

    // Return the correct answer and explanations
    const qObj = question.toObject ? question.toObject() : JSON.parse(JSON.stringify(question));

    const incorrectRaw = qObj.explanations?.incorrect;
    let incorrectPlain = {};
    if (incorrectRaw instanceof Map) {
      incorrectPlain = Object.fromEntries(incorrectRaw);
    } else if (incorrectRaw && typeof incorrectRaw === "object") {
      incorrectPlain = Object.fromEntries(Object.entries(incorrectRaw));
    }

    let resultsReleased = true;
    if (quiz.practiceResultReleaseMode === "scheduled" && quiz.practiceResultReleaseDate) {
      resultsReleased = new Date() >= new Date(quiz.practiceResultReleaseDate);
    } else if (quiz.practiceResultReleaseMode === "manual") {
      resultsReleased = false;
    }

    const showCorrect = (quiz.practiceShowCorrectAnswers !== undefined ? quiz.practiceShowCorrectAnswers : quiz.showCorrectAnswers) !== false && resultsReleased;
    const showExps = (quiz.practiceShowExplanations !== undefined ? quiz.practiceShowExplanations : quiz.showExplanations) !== false && resultsReleased;

    res.json({
      success: true,
      correctAnswer: showCorrect ? qObj.correctAnswer : "",
      explanation: showExps ? (qObj.explanation || "") : "",
      explanations: showExps ? {
        ...qObj.explanations,
        incorrect: incorrectPlain
      } : { correct: "", incorrect: {}, conceptSummary: "", didYouKnow: "" }
    });
  } catch (error) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

module.exports = {
  getPracticeQuizzes,
  getPracticeQuizById,
  createPracticeQuiz,
  updatePracticeQuiz,
  deletePracticeQuiz,
  restorePracticeQuiz,
  permanentlyDeletePracticeQuiz,
  generateAIExplanations,
  getOrCreatePracticeSession,
  convertToExam,
  verifyPracticeQuestion
};