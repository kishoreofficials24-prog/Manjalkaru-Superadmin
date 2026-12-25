// npm run reset-password
// Asks for a new superadmin password, checks it with Security Settings and signs out all sessions.
const readline = require("readline/promises");
const db = require("../lib/db");
const { hashPassword } = require("../lib/security");
const { getSettings } = require("../lib/settings");

function passwordProblem(password, rules) {
  if (password.length < Number(rules.minPasswordLength)) return `Use at least ${rules.minPasswordLength} characters.`;
  if (rules.requireUppercase && !/[A-Z]/.test(password)) return "Add one capital letter.";
  if (rules.requireLowercase && !/[a-z]/.test(password)) return "Add one small letter.";
  if (rules.requireNumbers && !/[0-9]/.test(password)) return "Add one number.";
  if (rules.requireSpecial && !/[^A-Za-z0-9]/.test(password)) return "Add one special character.";
  return "";
}

async function main() {
  const input = readline.createInterface({ input: process.stdin, output: process.stdout });
  const password = await input.question("New password for superadmin: ");
  input.close();

  const problem = passwordProblem(password, await getSettings("security"));
  if (problem) throw new Error(problem);

  const result = await db.query(
    "UPDATE users SET password_hash = ?, failed_attempts = 0, locked_until = 0 WHERE username = 'superadmin'",
    [await hashPassword(password)]
  );
  if (!result.affectedRows) throw new Error("Superadmin login not found. Run: npm run setup");
  await db.query("DELETE FROM sessions");
  console.log("Password changed. Please sign in again.");
}

main()
  .catch((error) => {
    console.error("Failed:", error.message || error.code);
    process.exitCode = 1;
  })
  .finally(() => db.close());
