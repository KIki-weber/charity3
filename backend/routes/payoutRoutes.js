import express from "express";

import {
  checkPayoutStatus,
  createPayout,
  getPayoutMethods,
  listPayouts,
} from "../controllers/payoutController.js";
import { adminAuth } from "../middleware/adminAuth.js";

const router = express.Router();

router.use(adminAuth);
router.get("/methods", getPayoutMethods);
router.get("/", listPayouts);
router.post("/", createPayout);
router.post("/:id/check-status", checkPayoutStatus);

export default router;
