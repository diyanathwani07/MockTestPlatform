const express = require("express");
const router = express.Router();

const { protect, optionalProtect } = require("../middleware/authMiddleware");
const { adminOnly } = require("../middleware/adminMiddleware");

const {
  createQuiz,
  getQuizzes,
  getQuizById,
  getQuizShareLink,
  startQuizAttempt,
  updateQuiz,
  deleteQuiz,
  getDashboardStats,
  getQuizSuggestions,
  exportSectionAsQuiz,
  addSectionToQuiz,
  removeSectionFromQuiz,
  reorderSections,
  extractSectionHandler,
  duplicateQuizHandler,
  convertSingleToMulti,
  restoreQuiz,
  permanentlyDeleteQuiz,
  generateCustomQuiz,
  deleteCustomQuiz,
  submitQuiz,
  bulkImportQuizzes,
} = require("../controllers/quizController");

const {
  getFolderExplorer,
  getAllFolders,
  getFolderById,
  createFolder,
  updateFolder,
  deleteFolder,
  cloneFolder,
  reshuffleItems,
  moveItems,
  bulkUpdateStatus,
  bulkDeleteQuizzes,
  getRecycleBin,
  getFolderAnalytics,
  exportFolderPackage
} = require("../controllers/quizFolderController");

// AppX-Grade Infinite Folder Explorer & Reshuffle endpoints (Admin only)
router.get("/explorer", protect, adminOnly, getFolderExplorer);
router.get("/recycle-bin", protect, adminOnly, getRecycleBin);
router.get("/folders/all", protect, adminOnly, getAllFolders);
router.get("/folders/:id", protect, adminOnly, getFolderById);
router.get("/folders/:id/analytics", protect, adminOnly, getFolderAnalytics);
router.get("/folders/:id/export", protect, adminOnly, exportFolderPackage);
router.post("/folders", protect, adminOnly, createFolder);
router.post("/folders/:id/clone", protect, adminOnly, cloneFolder);
router.patch("/folders/:id", protect, adminOnly, updateFolder);
router.delete("/folders/:id", protect, adminOnly, deleteFolder);
router.patch("/reshuffle", protect, adminOnly, reshuffleItems);
router.patch("/move", protect, adminOnly, moveItems);
router.patch("/bulk-status", protect, adminOnly, bulkUpdateStatus);
router.post("/bulk-delete", protect, adminOnly, bulkDeleteQuizzes);

// Dashboard stats — admin only

router.get("/metadata/suggestions", protect, adminOnly, getQuizSuggestions);
router.get("/stats/dashboard", protect, adminOnly, getDashboardStats);

// Conversion utility — must be before /:id routes
router.post("/convert-single-to-multi", protect, adminOnly, convertSingleToMulti);

// Custom Quiz Generation & Deletion — user routes
router.post("/custom", protect, generateCustomQuiz);
router.delete("/custom/:id", protect, deleteCustomQuiz);

// Public/general quiz listing
router.get("/", optionalProtect, getQuizzes);
router.get("/:id/share-link", protect, adminOnly, getQuizShareLink);
router.get("/:id", protect, getQuizById);
router.post("/:id/start-attempt", protect, startQuizAttempt);
router.post("/:id/submit", protect, submitQuiz);
router.post("/attempts/:attemptId/submit", protect, submitQuiz);

// Admin-only write operations
router.post("/bulk-import", protect, adminOnly, bulkImportQuizzes);
router.post("/", protect, adminOnly, createQuiz);
router.post("/export-section", protect, adminOnly, exportSectionAsQuiz);
router.post("/:id/add-section", protect, adminOnly, addSectionToQuiz);
router.post("/:id/remove-section", protect, adminOnly, removeSectionFromQuiz);
router.post("/:id/reorder-sections", protect, adminOnly, reorderSections);
router.post("/:id/extract-section", protect, adminOnly, extractSectionHandler);
router.post("/:id/duplicate", protect, adminOnly, duplicateQuizHandler);
router.put("/:id", protect, adminOnly, updateQuiz);
router.delete("/:id", protect, adminOnly, deleteQuiz);
router.put("/:id/restore", protect, adminOnly, restoreQuiz);
router.delete("/:id/permanent", protect, adminOnly, permanentlyDeleteQuiz);

module.exports = router;
