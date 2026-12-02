const path = require("node:path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });
const bcrypt = require("bcryptjs");
const mysql = require("mysql2/promise");

async function createAdmin() {
  const name = (process.env.BOOTSTRAP_ADMIN_NAME || "Malawi Connect Admin").trim();
  const email = (process.env.BOOTSTRAP_ADMIN_EMAIL || "").trim().toLowerCase();
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD || "";

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Set a valid BOOTSTRAP_ADMIN_EMAIL in .env.");
  }
  if (password.length < 12 || Buffer.byteLength(password, "utf8") > 72) {
    throw new Error("Set BOOTSTRAP_ADMIN_PASSWORD to 12-72 bytes in .env.");
  }

  const connection = await mysql.createConnection({
    host: process.env.MYSQL_HOST || "127.0.0.1",
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER,
    password: process.env.MYSQL_PASSWORD || "",
    database: process.env.MYSQL_DATABASE || "malawi_connect"
  });

  try {
    const hash = await bcrypt.hash(password, 12);
    await connection.execute(
      "INSERT INTO users (full_name, email, password_hash, role) VALUES (?, ?, ?, 'admin')",
      [name, email, hash]
    );
  } finally {
    await connection.end();
  }

  console.log(`Admin account created for ${email}. Remove the BOOTSTRAP_ADMIN_* values from .env.`);
}

createAdmin().catch(error => {
  if (error.code === "ER_DUP_ENTRY") {
    console.error("An account already uses that email. Choose a new admin email.");
  } else {
    console.error("Admin account creation failed:", error.message);
  }
  process.exitCode = 1;
});
