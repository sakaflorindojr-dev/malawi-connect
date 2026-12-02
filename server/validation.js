const categories = new Set(["Technology", "Creative", "Home", "Business"]);

function invalid(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function readText(value, label, maxLength) {
  if (typeof value !== "string") {
    throw invalid(`${label} is required.`);
  }

  const text = value.trim();
  if (!text || text.length > maxLength) {
    throw invalid(`${label} must be between 1 and ${maxLength} characters.`);
  }

  return text;
}

function validateRegistrationInput(input) {
  if (!isRecord(input)) {
    throw invalid("Invalid registration details.");
  }

  const name = readText(input.name, "Name", 100);
  const email = readText(input.email, "Email", 254).toLowerCase();
  const password = input.password;

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw invalid("Enter a valid email address.");
  }
  if (typeof password !== "string" || password.length < 12 || Buffer.byteLength(password, "utf8") > 72) {
    throw invalid("Password must be at least 12 characters and no more than 72 bytes.");
  }

  return { name, email, password };
}

function validateLoginInput(input) {
  if (!isRecord(input) || typeof input.email !== "string" || typeof input.password !== "string") {
    throw invalid("Email and password are required.");
  }

  const email = input.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || !input.password) {
    throw invalid("Enter a valid email and password.");
  }

  return { email, password: input.password };
}

function validateListingInput(input) {
  if (!isRecord(input)) {
    throw invalid("Invalid listing details.");
  }

  const name = readText(input.name, "Business name", 70);
  const category = readText(input.category, "Category", 30);
  const location = readText(input.location, "Location", 80);
  const description = readText(input.description, "Description", 180);
  const phone = readText(input.phone, "Phone number", 40);

  if (!categories.has(category)) {
    throw invalid("Choose a valid business category.");
  }
  if (!/^[0-9+(). -]+$/.test(phone) || (phone.match(/\d/g) || []).length < 7) {
    throw invalid("Enter a valid contact phone number.");
  }

  return { name, category, location, description, phone };
}

module.exports = {
  validateListingInput,
  validateLoginInput,
  validateRegistrationInput
};
