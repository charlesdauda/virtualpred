import readline from "node:readline/promises";
import { stdin, stdout } from "node:process";
import bcrypt from "bcrypt";
import { eq } from "drizzle-orm";
import { db, pool } from "./db/index.js";
import { admins } from "./db/schema.js";

function askHidden(prompt) {
  if (!stdin.isTTY || typeof stdin.setRawMode !== "function") {
    return Promise.reject(
      new Error("Run this command in an interactive terminal."),
    );
  }

  stdout.write(prompt);
  stdin.setRawMode(true);
  stdin.resume();

  return new Promise((resolve, reject) => {
    let value = "";

    function finish(error) {
      stdin.off("data", onData);
      stdin.setRawMode(false);
      stdout.write("\n");

      if (error) reject(error);
      else resolve(value);
    }

    function onData(buffer) {
      for (const character of buffer.toString("utf8")) {
        if (character === "\u0003") {
          finish(new Error("Admin setup cancelled."));
          return;
        }

        if (character === "\r" || character === "\n") {
          finish();
          return;
        }

        if (character === "\u007f" || character === "\b") {
          value = value.slice(0, -1);
          continue;
        }

        if (character >= " ") {
          value += character;
        }
      }
    }

    stdin.on("data", onData);
  });
}

const terminal = readline.createInterface({ input: stdin, output: stdout });

try {
  const email = (await terminal.question("Admin email: "))
    .trim()
    .toLowerCase();

  const fullName = (await terminal.question("Admin name: ")).trim();

  terminal.close();

  const password = await askHidden("Admin password (12+ characters): ");
  const confirmation = await askHidden("Confirm password: ");

  if (!/^\S+@\S+\.\S+$/.test(email) || fullName.length < 2) {
    throw new Error("Enter a valid email and admin name.");
  }

  if (password.length < 12 || Buffer.byteLength(password, "utf8") > 72) {
    throw new Error("Password must be 12 to 72 bytes.");
  }

  if (password !== confirmation) {
    throw new Error("The passwords do not match.");
  }

  const [existingAdmin] = await db
    .select({ id: admins.id })
    .from(admins)
    .where(eq(admins.email, email))
    .limit(1);

  if (existingAdmin) {
    throw new Error("An admin account already uses that email.");
  }

  await db.insert(admins).values({
    email,
    fullName,
    passwordHash: await bcrypt.hash(password, 12),
  });

  console.log("Admin account created.");
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  if (!terminal.closed) terminal.close();
  await pool.end();
}