// npm run setup
// 1. adds APP_SECRET to .env when it is missing
// 2. creates the database and tables
// 3. adds the starting roles
// 4. creates the superadmin login
// Safe to run again: existing data is not changed.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const config = require("../lib/config");
const mysql = require("mysql2/promise");
const { hashPassword } = require("../lib/security");
const { DEFAULT_ROLES } = require("../lib/roles");
const { now } = require("../lib/utils");

async function main() {
  if (!process.env.APP_SECRET) {
    const secret = crypto.randomBytes(32).toString("hex");
    fs.appendFileSync(
      path.join(__dirname, "..", ".env"),
      `\n# Encrypts saved integration keys. Do not change or lose this value.\nAPP_SECRET=${secret}\n`
    );
    console.log("APP_SECRET added to .env");
  }

  const { database, ...login } = config.db;
  if (!/^[A-Za-z0-9_]+$/.test(database)) throw new Error("DB_NAME can use only letters, numbers and _");

  const connection = await mysql.createConnection(login);
  try {
    // On shared hosting the database is created from the hosting panel, so this step may be refused.
    await connection
      .query(`CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`)
      .catch((error) => console.log("Database not created here:", error.message));
    await connection.query(`USE \`${database}\``);

    const schema = fs.readFileSync(path.join(__dirname, "..", "sql", "schema.sql"), "utf8");
    const statements = schema
      .replace(/^--.*$/gm, "")
      .split(";")
      .map((item) => item.trim())
      .filter(Boolean);
    for (const statement of statements) await connection.query(statement);
    console.log(`${statements.length} tables are ready in ${database}`);

    const [roles] = await connection.query("SELECT id FROM roles LIMIT 1");
    if (!roles.length) {
      for (const [name, code, description, category, isProtected, permissions] of DEFAULT_ROLES) {
        await connection.query(
          `INSERT INTO roles (name, code, description, category, status, is_protected, permissions, created_at)
           VALUES (?, ?, ?, ?, 'Active', ?, ?, ?)`,
          [name, code, description, category, isProtected, JSON.stringify(permissions), now()]
        );
      }
      console.log("Starting roles added");
    }

    const [users] = await connection.query("SELECT id FROM users LIMIT 1");
    if (users.length) {
      console.log("Superadmin login already exists. To change it: npm run reset-password");
    } else {
      const password = crypto.randomBytes(9).toString("base64url");
      await connection.query(
        "INSERT INTO users (username, name, role, password_hash, created_at) VALUES ('superadmin', 'Super Admin', 'Super Admin', ?, ?)",
        [await hashPassword(password), now()]
      );
      console.log("\nSuperadmin login created");
      console.log("  Username: superadmin");
      console.log(`  Password: ${password}`);
      console.log("Save this password now. It is not shown again.\n");
    }
  } finally {
    await connection.end();
  }
}

main().catch((error) => {
  console.error("Setup failed:", error.message || error.code);
  process.exit(1);
});
