import { DigitalMemberId, TeamMember } from "../models/index.js";

const getSinglePhoto = (value) => {
  if (Array.isArray(value)) {
    return getSinglePhoto(value[0]);
  }

  if (value && typeof value === "object") {
    return getSinglePhoto(value.url || value.path || value.src || value.filename);
  }

  if (typeof value !== "string") {
    return null;
  }

  const photo = value.trim();
  if (!photo) {
    return null;
  }

  try {
    const parsedPhoto = JSON.parse(photo);
    if (parsedPhoto !== photo) {
      return getSinglePhoto(parsedPhoto);
    }
  } catch {
    // A plain URL or path is a single photo.
  }

  return photo;
};

const buildAutoValues = (memberId, payload = {}) => {
  const generatedNumber = payload.digitalIdNumber || `DIG-${memberId}`;

  return {
    ...payload,
    digitalIdNumber: generatedNumber,
  };
};

const getMemberSnapshot = (member) => ({
  fullName: member.name,
  country: member.country,
  phone: member.phone,
  photo: getSinglePhoto(member.photo),
});

export const getAllDigitalMemberIds = async (req, res) => {
  try {
    const digitalIds = await DigitalMemberId.findAll({
      include: [{ model: TeamMember, as: "member" }],
      order: [["createdAt", "DESC"]],
    });

    return res.status(200).json(digitalIds);
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch digital member IDs", error: error.message });
  }
};

export const getDigitalMemberIdById = async (req, res) => {
  try {
    const digitalId = await DigitalMemberId.findByPk(req.params.id, {
      include: [{ model: TeamMember, as: "member" }],
    });

    if (!digitalId) {
      return res.status(404).json({ message: "Digital member ID not found" });
    }

    return res.status(200).json(digitalId);
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch digital member ID", error: error.message });
  }
};

export const lookupPublicDigitalMemberId = async (req, res) => {
  try {
    const digitalId = await DigitalMemberId.findOne({
      where: { digitalIdNumber: req.params.digitalIdNumber.trim() },
      include: [{
        model: TeamMember,
        as: "member",
        attributes: ["id", "name", "country", "city", "field", "years", "photo", "phone"],
      }],
    });

    if (!digitalId) {
      return res.status(404).json({ message: "No membership ID matches that number." });
    }

    const member = digitalId.member;
    const expired = Boolean(digitalId.expiryDate && digitalId.expiryDate < new Date().toISOString().slice(0, 10));
    const status = digitalId.status === "active" && !expired ? "active" : "inactive";

    return res.status(200).json({
      digitalIdNumber: digitalId.digitalIdNumber,
      fullName: member?.name || digitalId.fullName,
      photo: getSinglePhoto(member?.photo) || getSinglePhoto(digitalId.photo),
      country: member?.country || digitalId.country,
      city: member?.city || null,
      field: member?.field || null,
      years: member?.years ?? null,
      title: digitalId.title,
      department: digitalId.department,
      organizationName: digitalId.organizationName,
      membershipType: digitalId.membershipType,
      issueDate: digitalId.issueDate,
      expiryDate: digitalId.expiryDate,
      status,
      expired,
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to verify digital member ID", error: error.message });
  }
};

export const createDigitalMemberId = async (req, res) => {
  try {
    const { memberId } = req.body;

    if (!memberId) {
      return res.status(400).json({ message: "memberId is required" });
    }

    const member = await TeamMember.findByPk(memberId);
    if (!member) {
      return res.status(404).json({ message: "Member not found" });
    }

    const payload = buildAutoValues(memberId, {
      ...getMemberSnapshot(member),
      ...req.body,
      ...getMemberSnapshot(member),
      issueDate: req.body.issueDate || new Date().toISOString().slice(0, 10),
      expiryDate: req.body.expiryDate || null,
    });

    const existing = await DigitalMemberId.findOne({ where: { memberId } });
    if (existing) {
      return res.status(409).json({ message: "A digital member ID already exists for this member" });
    }

    const digitalId = await DigitalMemberId.create(payload);
    await digitalId.reload({ include: [{ model: TeamMember, as: "member" }] });
    return res.status(201).json(digitalId);
  } catch (error) {
    return res.status(400).json({ message: "Failed to create digital member ID", error: error.message });
  }
};

export const updateDigitalMemberId = async (req, res) => {
  try {
    const digitalId = await DigitalMemberId.findByPk(req.params.id, {
      include: [{ model: TeamMember, as: "member" }],
    });

    if (!digitalId) {
      return res.status(404).json({ message: "Digital member ID not found" });
    }

    const member = digitalId.member || await TeamMember.findByPk(digitalId.memberId);
    if (!member) {
      return res.status(404).json({ message: "Member not found" });
    }

    const payload = buildAutoValues(digitalId.memberId, {
      ...digitalId.toJSON(),
      ...req.body,
      ...getMemberSnapshot(member),
      memberId: digitalId.memberId,
      expiryDate: req.body.expiryDate || null,
    });

    await digitalId.update(payload);
    await digitalId.reload({ include: [{ model: TeamMember, as: "member" }] });
    return res.status(200).json(digitalId);
  } catch (error) {
    return res.status(400).json({ message: "Failed to update digital member ID", error: error.message });
  }
};

export const deleteDigitalMemberId = async (req, res) => {
  try {
    const digitalId = await DigitalMemberId.findByPk(req.params.id);

    if (!digitalId) {
      return res.status(404).json({ message: "Digital member ID not found" });
    }

    await digitalId.destroy();
    return res.status(200).json({ message: "Digital member ID deleted successfully" });
  } catch (error) {
    return res.status(500).json({ message: "Failed to delete digital member ID", error: error.message });
  }
};
