import { randomBytes } from "node:crypto";
import { Router } from "express";
import { and, eq, gt, isNull } from "drizzle-orm";
import bcrypt from "bcrypt";
import { z } from "zod";
import { db } from "../db/index.js";
import { sessions, userPasswordResets, users } from "../db/schema.js";
import { authenticate } from "../middleware/authenticate.js";
import { sendUserPasswordResetEmail } from "../lib/email.js";
import {
  REFRESH_COOKIE,
  REFRESH_TOKEN_SECONDS,
  clearAuthCookies,
  createAccessToken,
  createRefreshToken,
  hashToken,
  setAuthCookies,
  verifyRefreshToken,
} from "../lib/auth.js";

const router = Router();

const signupSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().min(7).max(24),
  password: z.string().min(8).max(72),
});

const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(72),
});

const forgotPasswordSchema = z.object({
  email: z.string().trim().email().max(254),
});

const resetPasswordSchema = z.object({
  token: z.string().regex(/^[a-f0-9]{64}$/i),
  password: z.string().min(8).max(72),
});

function normalizeGhanaPhone(value) {
  let digits = value.replace(/\D/g, "");

  if (digits.startsWith("00")) {
    digits = digits.slice(2);
  }

  if (digits.startsWith("233")) {
    digits = digits.slice(3);
  } else if (digits.startsWith("0")) {
    digits = digits.slice(1);
  }

  return /^\d{9}$/.test(digits) ? `+233${digits}` : null;
}

function safeUser(user) {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    creditBalance: user.creditBalance ?? 0,
    unlimitedUntil: user.unlimitedUntil ?? null,
    createdAt: user.createdAt,
  };
}

async function createSession(userId, executor = db) {
  const refreshToken = createRefreshToken(userId);

  await executor.insert(sessions).values({
    userId,
    refreshTokenHash: hashToken(refreshToken),
    expiresAt: new Date(Date.now() + REFRESH_TOKEN_SECONDS * 1000),
  });

  return {
    accessToken: createAccessToken(userId),
    refreshToken,
  };
}

router.post("/signup", async (request, response, next) => {
  try {
    const result = signupSchema.safeParse(request.body);

    if (!result.success) {
      return response.status(400).json({
        error: "Check your details and try again.",
      });
    }

    if (Buffer.byteLength(result.data.password, "utf8") > 72) {
      return response.status(400).json({
        error: "Password must be 72 bytes or fewer.",
      });
    }

    const phone = normalizeGhanaPhone(result.data.phone);

    if (!phone) {
      return response.status(400).json({
        error: "Enter a valid Ghana phone number.",
      });
    }

    const passwordHash = await bcrypt.hash(result.data.password, 12);

    const { user, tokens } = await db.transaction(async (tx) => {
      const [user] = await tx
        .insert(users)
        .values({
          fullName: result.data.fullName,
          email: result.data.email.toLowerCase(),
          phone,
          passwordHash,
        })
        .returning();

      const tokens = await createSession(user.id, tx);
      return { user, tokens };
    });

    setAuthCookies(response, tokens.accessToken, tokens.refreshToken);
    return response.status(201).json({ user: safeUser(user) });
  } catch (error) {
    if (error?.code === "23505") {
      return response.status(409).json({
        error: "An account already exists with that email or phone number.",
      });
    }

    return next(error);
  }
});

router.post("/login", async (request, response, next) => {
  try {
    const result = loginSchema.safeParse(request.body);

    if (!result.success) {
      return response.status(400).json({
        error: "Enter a valid email and password.",
      });
    }

    const email = result.data.email.toLowerCase();
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    const passwordIsValid =
      user && (await bcrypt.compare(result.data.password, user.passwordHash));

    if (!passwordIsValid) {
      return response.status(401).json({
        error: "Email or password is incorrect.",
      });
    }

    const tokens = await createSession(user.id);
    setAuthCookies(response, tokens.accessToken, tokens.refreshToken);

    return response.json({ user: safeUser(user) });
  } catch (error) {
    return next(error);
  }
});

router.post("/forgot-password", async (request, response, next) => {
  try {
    const result = forgotPasswordSchema.safeParse(request.body);

    if (!result.success) {
      return response.status(400).json({
        error: "Enter a valid email address.",
      });
    }

    const email = result.data.email.toLowerCase();
    const [user] = await db
      .select({
        id: users.id,
        fullName: users.fullName,
        email: users.email,
      })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    // Keep the response the same whether the account exists or not.
    if (user) {
      const token = randomBytes(32).toString("hex");
      const tokenHash = hashToken(token);
      const now = new Date();

      await db.transaction(async (tx) => {
        await tx
          .update(userPasswordResets)
          .set({ usedAt: now })
          .where(
            and(
              eq(userPasswordResets.userId, user.id),
              isNull(userPasswordResets.usedAt),
            ),
          );

        await tx.insert(userPasswordResets).values({
          userId: user.id,
          tokenHash,
          expiresAt: new Date(now.getTime() + 30 * 60 * 1000),
        });
      });

      try {
        const emailSent = await sendUserPasswordResetEmail(user, token);

        // Don’t leave an unusable reset token around if Resend isn’t configured.
        if (!emailSent) {
          await db
            .update(userPasswordResets)
            .set({ usedAt: new Date() })
            .where(eq(userPasswordResets.tokenHash, tokenHash));
        }
      } catch (emailError) {
        await db
          .update(userPasswordResets)
          .set({ usedAt: new Date() })
          .where(eq(userPasswordResets.tokenHash, tokenHash));

        console.error("Could not send customer password reset email.", emailError);
      }
    }

    return response.json({
      message:
        "If an account exists with that email, a password reset link has been sent.",
    });
  } catch (error) {
    return next(error);
  }
});

router.post("/reset-password", async (request, response, next) => {
  try {
    const result = resetPasswordSchema.safeParse(request.body);

    if (!result.success) {
      return response.status(400).json({
        error: "Enter a valid reset link and password.",
      });
    }

    if (Buffer.byteLength(result.data.password, "utf8") > 72) {
      return response.status(400).json({
        error: "Password must be 72 bytes or fewer.",
      });
    }

    const now = new Date();
    const tokenHash = hashToken(result.data.token);
    const passwordHash = await bcrypt.hash(result.data.password, 12);

    const wasReset = await db.transaction(async (tx) => {
      const [reset] = await tx
        .select()
        .from(userPasswordResets)
        .where(
          and(
            eq(userPasswordResets.tokenHash, tokenHash),
            isNull(userPasswordResets.usedAt),
            gt(userPasswordResets.expiresAt, now),
          ),
        )
        .limit(1);

      if (!reset) return false;

      const [updatedUser] = await tx
        .update(users)
        .set({
          passwordHash,
          updatedAt: now,
        })
        .where(eq(users.id, reset.userId))
        .returning({ id: users.id });

      if (!updatedUser) return false;

      await tx
        .update(userPasswordResets)
        .set({ usedAt: now })
        .where(eq(userPasswordResets.id, reset.id));

      // Revoke refresh sessions so the user must sign in with the new password.
      await tx
        .update(sessions)
        .set({ revokedAt: now })
        .where(
          and(
            eq(sessions.userId, reset.userId),
            isNull(sessions.revokedAt),
          ),
        );

      return true;
    });

    if (!wasReset) {
      return response.status(400).json({
        error: "This reset link is invalid or expired. Request a new one.",
      });
    }

    clearAuthCookies(response);

    return response.json({
      message: "Your password has been reset. You can now sign in.",
    });
  } catch (error) {
    return next(error);
  }
});

router.post("/refresh", async (request, response, next) => {
  const oldToken = request.cookies?.[REFRESH_COOKIE];

  if (!oldToken) {
    return response.status(401).json({ error: "Please sign in again." });
  }

  let payload;

  try {
    payload = verifyRefreshToken(oldToken);
  } catch {
    clearAuthCookies(response);
    return response.status(401).json({ error: "Please sign in again." });
  }

  if (payload.type !== "refresh" || typeof payload.sub !== "string") {
    clearAuthCookies(response);
    return response.status(401).json({ error: "Invalid session." });
  }

  try {
    const newTokens = await db.transaction(async (tx) => {
      const [session] = await tx
        .select()
        .from(sessions)
        .where(
          and(
            eq(sessions.refreshTokenHash, hashToken(oldToken)),
            eq(sessions.userId, payload.sub),
            isNull(sessions.revokedAt),
            gt(sessions.expiresAt, new Date()),
          ),
        )
        .limit(1);

      if (!session) return null;

      const [revoked] = await tx
        .update(sessions)
        .set({ revokedAt: new Date() })
        .where(and(eq(sessions.id, session.id), isNull(sessions.revokedAt)))
        .returning({ id: sessions.id });

      if (!revoked) return null;

      return createSession(payload.sub, tx);
    });

    if (!newTokens) {
      clearAuthCookies(response);
      return response.status(401).json({ error: "Please sign in again." });
    }

    setAuthCookies(response, newTokens.accessToken, newTokens.refreshToken);
    return response.json({ ok: true });
  } catch (error) {
    return next(error);
  }
});

router.post("/logout", async (request, response, next) => {
  try {
    const token = request.cookies?.[REFRESH_COOKIE];

    if (token) {
      await db
        .update(sessions)
        .set({ revokedAt: new Date() })
        .where(
          and(
            eq(sessions.refreshTokenHash, hashToken(token)),
            isNull(sessions.revokedAt),
          ),
        );
    }

    clearAuthCookies(response);
    return response.status(204).end();
  } catch (error) {
    return next(error);
  }
});

router.get("/me", authenticate, (request, response) => {
  return response.json({ user: request.user });
});

export default router;