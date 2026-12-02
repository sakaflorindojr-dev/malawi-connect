const fs = require("node:fs");
const path = require("node:path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });
const mysql = require("mysql2/promise");

async function setupDatabase() {
  const database = process.env.MYSQL_DATABASE || "malawi_connect";
  if (!/^[A-Za-z0-9_]+$/.test(database)) {
    throw new Error("MYSQL_DATABASE may contain only letters, numbers, and underscores.");
  }

  const connectionOptions = {
    host: process.env.MYSQL_HOST || "127.0.0.1",
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER,
    password: process.env.MYSQL_PASSWORD || ""
  };
  if (!connectionOptions.user) {
    throw new Error("Set MYSQL_USER in .env before setting up the database.");
  }

  const serverConnection = await mysql.createConnection(connectionOptions);
  try {
    await serverConnection.query(
      `CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
  } finally {
    await serverConnection.end();
  }

  const connection = await mysql.createConnection({ ...connectionOptions, database });
  try {
    const schema = fs.readFileSync(path.join(__dirname, "..", "database", "schema.sql"), "utf8");
    for (const statement of schema.split(";").map(part => part.trim()).filter(Boolean)) {
      await connection.query(statement);
    }
  } finally {
    await connection.end();
  }

  console.log(`Database "${database}" is ready.`);
}

setupDatabase().catch(error => {
  console.error("Database setup failed:", error.message);
  process.exitCode = 1;
});
