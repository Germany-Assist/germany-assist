import { describe, it, after } from "node:test";
import assert from "node:assert/strict";

import User from "../../src/database/models/user.js";
import ServiceProvider from "../../src/database/models/service_provider.js";
import { sequelize } from "../../src/configs/database.js";

const baseUser = {
  firstName: "Amina",
  lastName: "Client",
  email: "model-parity@signup.test",
  password: "Strong@2026",
};

describe("signup model validation parity", () => {
  after(async () => {
    await sequelize.close();
  });

  it("accepts Unicode names, one-character names and short provider names", async () => {
    const unicode = User.build({
      ...baseUser,
      firstName: "أمينة",
      lastName: "Łukasz",
    });
    await unicode.validate();

    const singleCharacter = User.build({
      ...baseUser,
      email: "single-character@signup.test",
      firstName: "A",
      lastName: "B",
    });
    await singleCharacter.validate();

    const shortFreelancer = ServiceProvider.build({
      name: "A",
      email: "short-provider@signup.test",
      phoneNumber: "+4915112345678",
      type: "freelancer",
    });
    await shortFreelancer.validate();

    const shortCompany = ServiceProvider.build({
      name: "AB",
      email: "short-company@signup.test",
      phoneNumber: "+4915112345678",
      type: "company",
    });
    await shortCompany.validate();
  });

  it("rejects invalid name characters and overlong names in the models", async () => {
    const invalid = User.build({
      ...baseUser,
      firstName: "A1",
    });
    await assert.rejects(
      () => invalid.validate(),
      /First name can only contain letters, spaces, hyphens, apostrophes and periods/,
    );

    const tooLong = User.build({
      ...baseUser,
      lastName: "a".repeat(51),
    });
    await assert.rejects(
      () => tooLong.validate(),
      /Last name must be 50 characters or fewer/,
    );
  });
});
