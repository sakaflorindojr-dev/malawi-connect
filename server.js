require("dotenv").config();

const path = require("node:path");
const express = require("express");
const session = require("express-session");
const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit").rateLimit;
const MySQLSessionStore = require("./server/mysql-session-store");
const {
  validateListingInput,
  validateLoginInput,
  validateRegistrationInput
} = require("./server/validation");

const requiredEnvironment = ["MYSQL_USER", "MYSQL_DATABASE", "SESSION_SECRET"];
for (const name of requiredEnvironment) {
  if (!process.env[name]) {
    throw new Error(`Missing ${name}. Copy .env.example to .env and configure it before starting the server.`);
  }
}
if (process.env.SESSION_SECRET.length < 32) {
  throw new Error("SESSION_SECRET must contain at least 32 characters.");
}
if (!/^[A-Za-z0-9_]+$/.test(process.env.MYSQL_DATABASE)) {
  throw new Error("MYSQL_DATABASE may contain only letters, numbers, and underscores.");
}
const trustProxyHops = Number(process.env.TRUST_PROXY || 0);
if (!Number.isInteger(trustProxyHops) || trustProxyHops < 0) {
  throw new Error("TRUST_PROXY must be a non-negative integer.");
}

const databaseOptions = {
  host: process.env.MYSQL_HOST || "127.0.0.1",
  port: Number(process.env.MYSQL_PORT || 3306),
  user: process.env.MYSQL_USER,
  password: process.env.MYSQL_PASSWORD || "",
  database: process.env.MYSQL_DATABASE,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};
const pool = mysql.createPool(databaseOptions);
const sessionStore = new MySQLSessionStore(pool);

const app = express();
const asyncRoute = handler => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
const publicUser = user => ({
  id: user.id,
  name: user.full_name,
  email: user.email,
  role: user.role
});
const listingFields = `
  id, name, category, location, description, price, rating, reviews,
  image, person, avatar, verified, phone, status, submitted_at
`;

app.disable("x-powered-by");
if (trustProxyHops > 0) app.set("trust proxy", trustProxyHops);
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://cdnjs.cloudflare.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com", "https://cdnjs.cloudflare.com", "data:"],
      imgSrc: ["'self'", "data:", "https://images.unsplash.com"],
      connectSrc: ["'self'"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      frameAncestors: ["'none'"],
      formAction: ["'self'"]
    }
  }
}));
app.use(express.json({ limit: "20kb" }));
app.use("/api", rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false
}));
app.use(session({
  name: "malawi-connect.sid",
  secret: process.env.SESSION_SECRET,
  store: sessionStore,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 24 * 60 * 60 * 1000
  }
}));
app.use("/api", (req, res, next) => {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  const origin = req.get("origin");
  if (origin) {
    try {
      if (new URL(origin).host !== req.get("host")) {
        return res.status(403).json({ error: "Cross-origin requests are not allowed." });
      }
    } catch (error) {
      return res.status(403).json({ error: "Invalid request origin." });
    }
  } else if (req.get("sec-fetch-site") === "cross-site") {
    return res.status(403).json({ error: "Cross-origin requests are not allowed." });
  }
  next();
});

const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many registration attempts. Try again later." }
});
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many sign-in attempts. Try again later." }
});
const listingSubmissionLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many listing submissions. Try again later." }
});

function requireUser(req, res, next) {
  if (!req.session.user) {
    return res.status(401).json({ error: "Sign in to continue." });
  }
  next();
}

function requireAdmin(req, res, next) {
  if (!req.session.user) {
    return res.status(401).json({ error: "Sign in as an admin to continue." });
  }
  if (req.session.user.role !== "admin") {
    return res.status(403).json({ error: "Admin access is required." });
  }
  next();
}

function regenerateSession(req) {
  return new Promise((resolve, reject) => {
    req.session.regenerate(error => error ? reject(error) : resolve());
  });
}

function saveSession(req) {
  return new Promise((resolve, reject) => {
    req.session.save(error => error ? reject(error) : resolve());
  });
}

app.get("/api/health", asyncRoute(async (req, res) => {
  await pool.query("SELECT 1");
  res.json({ status: "ok" });
}));

app.post("/api/auth/register", registerLimiter, asyncRoute(async (req, res) => {
  const details = validateRegistrationInput(req.body);
  const passwordHash = await bcrypt.hash(details.password, 12);
  let result;
  try {
    [result] = await pool.execute(
      "INSERT INTO users (full_name, email, password_hash) VALUES (?, ?, ?)",
      [details.name, details.email, passwordHash]
    );
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ error: "An account with that email already exists." });
    }
    throw error;
  }

  const user = { id: result.insertId, full_name: details.name, email: details.email, role: "member" };
  await regenerateSession(req);
  req.session.user = publicUser(user);
  await saveSession(req);
  res.status(201).json({ user: req.session.user });
}));

app.post("/api/auth/login", loginLimiter, asyncRoute(async (req, res) => {
  const details = validateLoginInput(req.body);
  const [rows] = await pool.execute(
    "SELECT id, full_name, email, password_hash, role FROM users WHERE email = ? LIMIT 1",
    [details.email]
  );
  const user = rows[0];
  if (!user || !(await bcrypt.compare(details.password, user.password_hash))) {
    return res.status(401).json({ error: "Email or password is incorrect." });
  }

  await regenerateSession(req);
  req.session.user = publicUser(user);
  await saveSession(req);
  res.json({ user: req.session.user });
}));

app.get("/api/auth/me", (req, res) => {
  res.json({ user: req.session.user || null });
});

app.post("/api/auth/logout", (req, res, next) => {
  if (!req.session) {
    res.clearCookie("malawi-connect.sid");
    return res.json({ success: true });
  }
  req.session.destroy(error => {
    if (error) return next(error);
    res.clearCookie("malawi-connect.sid", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax"
    });
    res.json({ success: true });
  });
});

app.get("/api/listings", asyncRoute(async (req, res) => {
  const conditions = ["status = 'approved'"];
  const parameters = [];
  const query = typeof req.query.q === "string" ? req.query.q.trim().slice(0, 100) : "";
  const category = typeof req.query.category === "string" ? req.query.category.trim() : "";
  const location = typeof req.query.location === "string" ? req.query.location.trim().slice(0, 80) : "";

  if (query) {
    conditions.push("(name LIKE ? OR category LIKE ? OR location LIKE ? OR description LIKE ? OR person LIKE ?)");
    const term = `%${query}%`;
    parameters.push(term, term, term, term, term);
  }
  if (category && ["Technology", "Creative", "Home", "Business"].includes(category)) {
    conditions.push("category = ?");
    parameters.push(category);
  }
  if (location && location !== "All Malawi") {
    conditions.push("location = ?");
    parameters.push(location);
  }

  const [listings] = await pool.execute(
    `SELECT ${listingFields} FROM listings WHERE ${conditions.join(" AND ")} ORDER BY submitted_at DESC LIMIT 300`,
    parameters
  );
  res.json({ listings });
}));

app.get("/api/listings/:id", asyncRoute(async (req, res) => {
  if (!/^[1-9]\d*$/.test(req.params.id)) {
    return res.status(404).json({ error: "Listing not found." });
  }
  const [rows] = await pool.execute(
    `SELECT ${listingFields} FROM listings WHERE id = ? AND status = 'approved' LIMIT 1`,
    [req.params.id]
  );
  if (!rows[0]) return res.status(404).json({ error: "Listing not found." });
  res.json({ listing: rows[0] });
}));

app.post("/api/listings", listingSubmissionLimiter, asyncRoute(async (req, res) => {
  const details = validateListingInput(req.body);
  const ownerId = req.session.user ? req.session.user.id : null;
  const [result] = await pool.execute(
    `INSERT INTO listings
      (owner_id, name, category, location, description, price, person, image, avatar, phone, status)
     VALUES (?, ?, ?, ?, ?, 'Contact for pricing', ?, ?, ?, ?, 'pending')`,
    [
      ownerId,
      details.name,
      details.category,
      details.location,
      details.description,
      req.session.user ? req.session.user.name : details.name,
      "https://images.unsplash.com/photo-1521737711867-e3b97375f902?w=900&auto=format&fit=crop&q=85",
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&h=100&fit=crop&crop=faces",
      details.phone
    ]
  );
  res.status(201).json({ id: result.insertId, status: "pending" });
}));

app.get("/api/admin/listings", requireAdmin, asyncRoute(async (req, res) => {
  const status = typeof req.query.status === "string" ? req.query.status : "all";
  if (!["all", "pending", "approved", "rejected"].includes(status)) {
    return res.status(400).json({ error: "Choose a valid listing status." });
  }
  const where = status === "all" ? "" : "WHERE status = ?";
  const parameters = status === "all" ? [] : [status];
  const [listings] = await pool.execute(
    `SELECT ${listingFields} FROM listings ${where} ORDER BY submitted_at DESC LIMIT 1000`,
    parameters
  );
  res.json({ listings });
}));

app.patch("/api/admin/listings/:id/status", requireAdmin, asyncRoute(async (req, res) => {
  if (!/^[1-9]\d*$/.test(req.params.id)) {
    return res.status(404).json({ error: "Listing not found." });
  }
  const status = req.body && req.body.status;
  if (!["pending", "approved", "rejected"].includes(status)) {
    return res.status(400).json({ error: "Choose pending, approved, or rejected." });
  }
  const [result] = await pool.execute(
    `UPDATE listings
     SET status = ?, reviewed_by = ?, reviewed_at = IF(? = 'pending', NULL, CURRENT_TIMESTAMP)
     WHERE id = ?`,
    [status, req.session.user.id, status, req.params.id]
  );
  if (!result.affectedRows) return res.status(404).json({ error: "Listing not found." });
  res.json({ success: true });
}));

app.get(["/", "/index.html"], (req, res) => res.sendFile(path.join(__dirname, "index.html")));
app.get(["/admin", "/admin.html"], (req, res) => {
  if (!req.session.user) return res.redirect("/?signin=1");
  if (req.session.user.role !== "admin") {
    return res.status(403).send("Admin access is required. Sign in with an admin account.");
  }
  res.sendFile(path.join(__dirname, "admin.html"));
});
for (const directory of ["css", "js", "images"]) {
  app.use(`/${directory}`, express.static(path.join(__dirname, directory), {
    dotfiles: "deny",
    index: false
  }));
}

app.use("/api", (req, res) => res.status(404).json({ error: "API route not found." }));
app.use((req, res) => res.status(404).send("Not found."));
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Request body must be valid JSON." });
  }
  const status = Number.isInteger(error.status) && error.status >= 400 && error.status < 500 ? error.status : 500;
  if (status === 500) console.error("Request failed:", error.message);
  res.status(status).json({ error: status === 500 ? "The request could not be completed." : error.message });
});

async function start() {
  await pool.query("SELECT 1");
  const port = Number(process.env.PORT || 3000);
  const server = app.listen(port, () => console.log(`Malawi Connect is running at http://localhost:${port}`));

  const shutdown = () => {
    server.close(async () => {
      sessionStore.close();
      await pool.end();
      process.exit(0);
    });
  };
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
}

if (require.main === module) {
  start().catch(error => {
    console.error("Unable to start Malawi Connect:", error.message);
    process.exitCode = 1;
  });
}

module.exports = { app, pool };
