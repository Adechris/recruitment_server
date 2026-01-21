import { Router } from "express";
import { uploadDocument } from "../config/multer.js";
import { submitApplication } from "../controllers/submissionController.js";

const router = Router();

// POST /api/submissions
router.post("/", uploadDocument.single("document"), submitApplication);

export default router;
