import { randomUUID } from "node:crypto";
import { Op } from "sequelize";

import { Donation, FundraisingChallenge } from "../models/index.js";
import { isValidEmail, isValidPhone, toMinorUnits } from "../utils/paymentUtils.js";

const toPublicChallenge = async (challenge) => ({
  id: challenge.id,
  slug: challenge.slug,
  title: challenge.title,
  beneficiaryName: challenge.beneficiaryName,
  story: challenge.story,
  goalAmount: challenge.goalAmount,
  raisedAmount: (await Donation.sum("amount", {
    where: { fundraiserId: challenge.id, status: "paid" },
  })) || "0.00",
  createdAt: challenge.createdAt,
});

export const getPublicChallenges = async (req, res) => {
  try {
    const challenges = await FundraisingChallenge.findAll({
      where: { status: "published" },
      order: [["createdAt", "DESC"]],
    });
    const publicChallenges = await Promise.all(challenges.map(toPublicChallenge));
    return res.status(200).json(publicChallenges);
  } catch (error) {
    console.error("Failed to load public fundraising challenges:", error);
    return res.status(500).json({ message: "Failed to load fundraising challenges" });
  }
};

export const submitChallenge = async (req, res) => {
  const { title, beneficiaryName, story, goalAmount, contactEmail, contactPhone } = req.body;
  const goalMinorUnits = toMinorUnits(goalAmount);

  if (
    typeof title !== "string" || title.trim().length < 4 || title.trim().length > 160 ||
    typeof beneficiaryName !== "string" || !beneficiaryName.trim() || beneficiaryName.trim().length > 120 ||
    typeof story !== "string" || story.trim().length < 20 || story.trim().length > 10000 ||
    goalMinorUnits === null ||
    !isValidEmail(contactEmail) ||
    (contactPhone && !isValidPhone(contactPhone))
  ) {
    return res.status(400).json({ message: "Provide a valid title, beneficiary, story, goal, email, and international phone number if supplied." });
  }

  try {
    const slugBase = title.trim().toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 90) || "fundraiser";
    const challenge = await FundraisingChallenge.create({
      slug: `${slugBase}-${randomUUID().slice(0, 8)}`,
      title: title.trim(),
      beneficiaryName: beneficiaryName.trim(),
      story: story.trim(),
      goalAmount: (goalMinorUnits / 100).toFixed(2),
      contactEmail: contactEmail.trim().toLowerCase(),
      contactPhone: contactPhone ? contactPhone.trim() : null,
      status: "pending_review",
    });

    return res.status(201).json({
      message: "Your fundraiser has been submitted for review.",
      id: challenge.id,
      status: challenge.status,
    });
  } catch (error) {
    console.error("Failed to submit fundraising challenge:", error);
    return res.status(500).json({ message: "Unable to submit the fundraiser right now" });
  }
};

export const getChallengesForReview = async (req, res) => {
  try {
    const status = req.query.status;
    const where = status && ["pending_review", "published", "rejected"].includes(status)
      ? { status }
      : { status: { [Op.in]: ["pending_review", "published", "rejected"] } };
    const challenges = await FundraisingChallenge.findAll({
      where,
      order: [["createdAt", "DESC"]],
    });
    return res.status(200).json(challenges);
  } catch (error) {
    console.error("Failed to load fundraising challenges for review:", error);
    return res.status(500).json({ message: "Failed to load fundraising challenges" });
  }
};

export const moderateChallenge = async (req, res) => {
  const { status, moderationNote } = req.body;
  if (!["published", "rejected"].includes(status)) {
    return res.status(400).json({ message: "Status must be published or rejected" });
  }

  try {
    const challenge = await FundraisingChallenge.findByPk(req.params.id);
    if (!challenge) return res.status(404).json({ message: "Fundraising challenge not found" });
    await challenge.update({
      status,
      moderationNote: typeof moderationNote === "string" ? moderationNote.trim().slice(0, 2000) : null,
    });
    return res.status(200).json(challenge);
  } catch (error) {
    console.error("Failed to update fundraising challenge status:", error);
    return res.status(500).json({ message: "Failed to update fundraising challenge" });
  }
};
