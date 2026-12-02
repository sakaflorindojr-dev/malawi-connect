const assert = require("node:assert/strict");
const test = require("node:test");
const {
  validateListingInput,
  validateLoginInput,
  validateRegistrationInput
} = require("../server/validation");

test("registration trims names and normalizes email addresses", () => {
  assert.deepEqual(
    validateRegistrationInput({ name: "  Demo User  ", email: " DEMO@EXAMPLE.COM ", password: "a-long-password" }),
    { name: "Demo User", email: "demo@example.com", password: "a-long-password" }
  );
});

test("registration rejects passwords outside bcrypt's supported range", () => {
  assert.throws(
    () => validateRegistrationInput({ name: "Demo User", email: "demo@example.com", password: "short" }),
    /at least 12 characters/
  );
  assert.throws(
    () => validateRegistrationInput({ name: "Demo User", email: "demo@example.com", password: "a".repeat(73) }),
    /no more than 72 bytes/
  );
});

test("login normalizes email and requires a password", () => {
  assert.deepEqual(
    validateLoginInput({ email: " DEMO@EXAMPLE.COM ", password: "password" }),
    { email: "demo@example.com", password: "password" }
  );
  assert.throws(() => validateLoginInput({ email: "demo@example.com", password: "" }), /valid email and password/);
});

test("listing submission trims fields and rejects invalid category or phone", () => {
  assert.deepEqual(
    validateListingInput({
      name: " BrightTech ",
      category: "Technology",
      location: "Lilongwe",
      description: "Repairs and technical support",
      phone: "+265 991 234 567"
    }),
    {
      name: "BrightTech",
      category: "Technology",
      location: "Lilongwe",
      description: "Repairs and technical support",
      phone: "+265 991 234 567"
    }
  );
  assert.throws(
    () => validateListingInput({
      name: "BrightTech",
      category: "Unknown",
      location: "Lilongwe",
      description: "Repairs and technical support",
      phone: "+265 991 234 567"
    }),
    /valid business category/
  );
  assert.throws(
    () => validateListingInput({
      name: "BrightTech",
      category: "Technology",
      location: "Lilongwe",
      description: "Repairs and technical support",
      phone: "abc"
    }),
    /valid contact phone number/
  );
});
