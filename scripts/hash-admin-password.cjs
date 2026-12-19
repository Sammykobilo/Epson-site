/* eslint-disable @typescript-eslint/no-require-imports */
const bcrypt = require("bcryptjs");
const { createInterface } = require("node:readline/promises");
const { stdin, stdout } = require("node:process");

async function main() {
  const terminal = createInterface({ input: stdin, output: stdout });
  const password = await terminal.question("Admin password (input will be visible): ");
  terminal.close();
  if (password.length < 12) throw new Error("Use an admin password with at least 12 characters.");
  console.log(await bcrypt.hash(password, 12));
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
