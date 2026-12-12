import express from "express";

import {
  getChallengesForReview,
  getPublicChallenges,
  moderateChallenge,
  submitChallenge,
} from "../controllers/fundraisingController.js";
import { adminAuth } from "../middleware/adminAuth.js";

const router = express.Router();

router.get("/", getPublicChallenges);
router.post("/", submitChallenge);
router.get("/admin", adminAuth, getChallengesForReview);
router.patch("/:id/status", adminAuth, moderateChallenge);

export default router;
