import readline from "node:readline/promises";
import { stdin, stdout } from "node:process";
import bcrypt from "bcrypt";
import { and, eq, isNull } from "drizzle-orm";
import { db, pool } from "./db/index.js";
import { adminSessions, admins } from "./db/schema.js";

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
          finish(new Error("Admin update cancelled."));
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

        if (character >= " ") value += character;
      }
    }

    stdin.on("data", onData);
  });
}

const terminal = readline.createInterface({ input: stdin, output: stdout });

try {
  const currentEmail = (await terminal.question("Current admin email: "))
    .trim()
    .toLowerCase();

  const newEmail = (await terminal.question("New admin email: "))
    .trim()
    .toLowerCase();

  const fullName = (await terminal.question("New admin name: ")).trim();

  terminal.close();

  const password = await askHidden("New password (12+ characters): ");
  const confirmation = await askHidden("Confirm new password: ");

  if (
    !/^\S+@\S+\.\S+$/.test(currentEmail) ||
    !/^\S+@\S+\.\S+$/.test(newEmail) ||
    fullName.length < 2
  ) {
    throw new Error("Enter valid email addresses and an admin name.");
  }

  if (password.length < 12 || Buffer.byteLength(password, "utf8") > 72) {
    throw new Error("Password must be 12 to 72 bytes.");
  }

  if (password !== confirmation) {
    throw new Error("The passwords do not match.");
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const updated = await db.transaction(async (tx) => {
    const [currentAdmin] = await tx
      .select({ id: admins.id })
      .from(admins)
      .where(eq(admins.email, currentEmail))
      .limit(1);

    if (!currentAdmin) {
      throw new Error("No admin account was found with the current email.");
    }

    const [emailOwner] = await tx
      .select({ id: admins.id })
      .from(admins)
      .where(eq(admins.email, newEmail))
      .limit(1);

    if (emailOwner && emailOwner.id !== currentAdmin.id) {
      throw new Error("Another admin account already uses the new email.");
    }

    const now = new Date();

    await tx
      .update(admins)
      .set({ email: newEmail, fullName, passwordHash, updatedAt: now })
      .where(eq(admins.id, currentAdmin.id));

    await tx
      .update(adminSessions)
      .set({ revokedAt: now })
      .where(
        and(
          eq(adminSessions.adminId, currentAdmin.id),
          isNull(adminSessions.revokedAt),
        ),
      );

    return true;
  });

  if (updated) {
    console.log("Admin details updated. Sign in again with the new details.");
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  if (!terminal.closed) terminal.close();
  await pool.end();
}