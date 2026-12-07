import test from "node:test";
import assert from "node:assert/strict";

import { DigitalMemberId, TeamMember } from "../models/index.js";
import {
  createDigitalMemberId,
  lookupPublicDigitalMemberId,
} from "../controllers/digitalMemberIdController.js";

const createResponse = () => ({
  statusCode: 200,
  body: null,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

test("DigitalMemberId stores one member photo and restricts status to active or inactive", () => {
  assert.ok(DigitalMemberId.rawAttributes.photo);
  assert.equal(DigitalMemberId.rawAttributes.photos, undefined);
  assert.equal(DigitalMemberId.rawAttributes.video, undefined);
  assert.equal(DigitalMemberId.rawAttributes.file, undefined);
  assert.deepEqual(DigitalMemberId.rawAttributes.status.validate.isIn, [["active", "inactive"]]);
});

test("digital ID creation copies identity fields from the selected team member", async () => {
  const originalFindByPk = TeamMember.findByPk;
  const originalFindOne = DigitalMemberId.findOne;
  const originalCreate = DigitalMemberId.create;
  let createdPayload;
  const member = {
    name: "Amina Yusuf",
    country: "Ethiopia",
    phone: "+251912345678",
    photo: "/uploads/team-members/amina.jpg",
  };
  TeamMember.findByPk = async () => member;
  DigitalMemberId.findOne = async () => null;
  DigitalMemberId.create = async (payload) => {
    createdPayload = payload;
    return {
      async reload() {},
    };
  };

  try {
    const response = createResponse();
    await createDigitalMemberId({
      body: {
        memberId: "42",
        fullName: "Manually entered name",
        country: "Manually entered country",
        photo: "/uploads/other/photo.jpg",
        status: "inactive",
        expiryDate: "",
      },
    }, response);

    assert.equal(response.statusCode, 201);
    assert.equal(createdPayload.fullName, "Amina Yusuf");
    assert.equal(createdPayload.country, "Ethiopia");
    assert.equal(createdPayload.phone, "+251912345678");
    assert.equal(createdPayload.photo, "/uploads/team-members/amina.jpg");
    assert.equal(createdPayload.digitalIdNumber, "DIG-42");
    assert.equal(createdPayload.status, "inactive");
    assert.equal(createdPayload.expiryDate, null);
  } finally {
    TeamMember.findByPk = originalFindByPk;
    DigitalMemberId.findOne = originalFindOne;
    DigitalMemberId.create = originalCreate;
  }
});

test("digital ID creation keeps only one photo when the team member has multiple legacy photos", async () => {
  const originalFindByPk = TeamMember.findByPk;
  const originalFindOne = DigitalMemberId.findOne;
  const originalCreate = DigitalMemberId.create;
  let createdPayload;
  TeamMember.findByPk = async () => ({
    name: "Amina Yusuf",
    country: "Ethiopia",
    phone: "+251912345678",
    photo: JSON.stringify([
      "/uploads/team-members/amina.jpg",
      "/uploads/team-members/second.jpg",
      "/uploads/team-members/third.jpg",
    ]),
  });
  DigitalMemberId.findOne = async () => null;
  DigitalMemberId.create = async (payload) => {
    createdPayload = payload;
    return { async reload() {} };
  };

  try {
    const response = createResponse();
    await createDigitalMemberId({ body: { memberId: "43" } }, response);

    assert.equal(response.statusCode, 201);
    assert.equal(createdPayload.photo, "/uploads/team-members/amina.jpg");
  } finally {
    TeamMember.findByPk = originalFindByPk;
    DigitalMemberId.findOne = originalFindOne;
    DigitalMemberId.create = originalCreate;
  }
});

test("public digital ID lookup returns member details and an active status", async () => {
  const originalFindOne = DigitalMemberId.findOne;
  let query;
  DigitalMemberId.findOne = async (value) => {
    query = value;
    return {
      digitalIdNumber: "DIG-42",
      fullName: "Saved Name",
      country: "Saved Country",
      photo: "/uploads/digital-member-ids/old.png",
      title: "Coordinator",
      department: "Community",
      organizationName: "Peace & Love",
      membershipType: "Staff",
      issueDate: "2026-01-01",
      expiryDate: null,
      status: "active",
      member: {
        name: "Amina Yusuf",
        country: "Ethiopia",
        city: "Addis Ababa",
        field: "Outreach",
        years: 4,
        photo: "/uploads/team-members/amina.jpg",
      },
    };
  };

  try {
    const response = createResponse();
    await lookupPublicDigitalMemberId({ params: { digitalIdNumber: "DIG-42" } }, response);

    assert.equal(query.where.digitalIdNumber, "DIG-42");
    assert.equal(query.include[0].as, "member");
    assert.equal(response.statusCode, 200);
    assert.equal(response.body.fullName, "Amina Yusuf");
    assert.equal(response.body.photo, "/uploads/team-members/amina.jpg");
    assert.equal(response.body.city, "Addis Ababa");
    assert.equal(response.body.status, "active");
    assert.equal(response.body.email, undefined);
  } finally {
    DigitalMemberId.findOne = originalFindOne;
  }
});

test("public digital ID lookup reports expired active cards as inactive", async () => {
  const originalFindOne = DigitalMemberId.findOne;
  DigitalMemberId.findOne = async () => ({
    digitalIdNumber: "DIG-43",
    fullName: "Member",
    country: "Ethiopia",
    photo: null,
    title: null,
    department: null,
    organizationName: null,
    membershipType: null,
    issueDate: "2024-01-01",
    expiryDate: "2024-12-31",
    status: "active",
    member: null,
  });

  try {
    const response = createResponse();
    await lookupPublicDigitalMemberId({ params: { digitalIdNumber: "DIG-43" } }, response);

    assert.equal(response.statusCode, 200);
    assert.equal(response.body.status, "inactive");
    assert.equal(response.body.expired, true);
  } finally {
    DigitalMemberId.findOne = originalFindOne;
  }
});

test("public digital ID lookup reports unknown IDs without exposing member records", async () => {
  const originalFindOne = DigitalMemberId.findOne;
  DigitalMemberId.findOne = async () => null;

  try {
    const response = createResponse();
    await lookupPublicDigitalMemberId({ params: { digitalIdNumber: "MISSING" } }, response);

    assert.equal(response.statusCode, 404);
    assert.match(response.body.message, /No membership ID/);
  } finally {
    DigitalMemberId.findOne = originalFindOne;
  }
});
