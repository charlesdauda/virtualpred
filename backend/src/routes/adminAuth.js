import { randomBytes } from "node:crypto";
import { Router } from "express";
import { and, eq, gt, isNull } from "drizzle-orm";
import bcrypt from "bcrypt";
import { z } from "zod";
import { db } from "../db/index.js";
import {
  adminPasswordResets,
  adminSessions,
  admins,
} from "../db/schema.js";
import { authenticateAdmin } from "../middleware/authenticateAdmin.js";
import {
  ADMIN_REFRESH_COOKIE,
  ADMIN_REFRESH_SECONDS,
  clearAdminCookies,
  createAdminAccessToken,
  createAdminRefreshToken,
  hashAdminToken,
  setAdminCookies,
  verifyAdminRefreshToken,
} from "../lib/adminAuth.js";
import { sendAdminPasswordResetEmail } from "../lib/email.js";

const router = Router();

const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(72),
});

const forgotPasswordSchema = z.object({
  email: z.string().trim().email().max(254),
});

const resetPasswordSchema = z.object({
  token: z.string().min(32).max(200),
  password: z.string().min(12).max(72),
});

function safeAdmin(admin) {
  return {
    id: admin.id,
    email: admin.email,
    fullName: admin.fullName,
  };
}

async function createAdminSession(adminId, executor = db) {
  const refreshToken = createAdminRefreshToken(adminId);

  await executor.insert(adminSessions).values({
    adminId,
    refreshTokenHash: hashAdminToken(refreshToken),
    expiresAt: new Date(Date.now() + ADMIN_REFRESH_SECONDS * 1000),
  });

  return {
    accessToken: createAdminAccessToken(adminId),
    refreshToken,
  };
}

router.post("/login", async (request, response, next) => {
  try {
    const parsed = loginSchema.safeParse(request.body);

    if (!parsed.success) {
      return response.status(400).json({
        error: "Enter a valid email and password.",
      });
    }

    if (Buffer.byteLength(parsed.data.password, "utf8") > 72) {
      return response.status(400).json({
        error: "Password must be 72 bytes or fewer.",
      });
    }

    const [admin] = await db
      .select()
      .from(admins)
      .where(eq(admins.email, parsed.data.email.toLowerCase()))
      .limit(1);

    if (!admin || !(await bcrypt.compare(parsed.data.password, admin.passwordHash))) {
      return response.status(401).json({
        error: "Email or password is incorrect.",
      });
    }

    const tokens = await createAdminSession(admin.id);
    setAdminCookies(response, tokens.accessToken, tokens.refreshToken);

    return response.json({
      admin: safeAdmin(admin),
    });
  } catch (error) {
    return next(error);
  }
});

router.post("/refresh", async (request, response, next) => {
  const token = request.cookies?.[ADMIN_REFRESH_COOKIE];

  if (!token) {
    return response.status(401).json({
      error: "Admin sign-in required.",
    });
  }

  let payload;

  try {
    payload = verifyAdminRefreshToken(token);
  } catch {
    clearAdminCookies(response);
    return response.status(401).json({
      error: "Admin sign-in required.",
    });
  }

  if (payload.type !== "admin_refresh" || typeof payload.sub !== "string") {
    clearAdminCookies(response);
    return response.status(401).json({
      error: "Invalid admin session.",
    });
  }

  try {
    const tokens = await db.transaction(async (tx) => {
      const [session] = await tx
        .select()
        .from(adminSessions)
        .where(
          and(
            eq(adminSessions.adminId, payload.sub),
            eq(adminSessions.refreshTokenHash, hashAdminToken(token)),
            isNull(adminSessions.revokedAt),
            gt(adminSessions.expiresAt, new Date()),
          ),
        )
        .limit(1);

      if (!session) return null;

      const [revoked] = await tx
        .update(adminSessions)
        .set({ revokedAt: new Date() })
        .where(
          and(
            eq(adminSessions.id, session.id),
            isNull(adminSessions.revokedAt),
          ),
        )
        .returning({ id: adminSessions.id });

      if (!revoked) return null;

      return createAdminSession(payload.sub, tx);
    });

    if (!tokens) {
      clearAdminCookies(response);
      return response.status(401).json({
        error: "Admin sign-in required.",
      });
    }

    setAdminCookies(response, tokens.accessToken, tokens.refreshToken);
    return response.json({ ok: true });
  } catch (error) {
    return next(error);
  }
});

router.post("/logout", async (request, response, next) => {
  try {
    const token = request.cookies?.[ADMIN_REFRESH_COOKIE];

    if (token) {
      await db
        .update(adminSessions)
        .set({ revokedAt: new Date() })
        .where(
          and(
            eq(adminSessions.refreshTokenHash, hashAdminToken(token)),
            isNull(adminSessions.revokedAt),
          ),
        );
    }

    clearAdminCookies(response);
    return response.status(204).end();
  } catch (error) {
    return next(error);
  }
});

router.get("/me", authenticateAdmin, (request, response) => {
  return response.json({
    admin: request.admin,
  });
});

router.post("/forgot-password", async (request, response, next) => {
  const genericResponse = {
    message: "If that admin account exists, a reset link will be sent.",
  };

  const parsed = forgotPasswordSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.json(genericResponse);
  }

  try {
    const [admin] = await db
      .select({
        id: admins.id,
        email: admins.email,
      })
      .from(admins)
      .where(eq(admins.email, parsed.data.email.toLowerCase()))
      .limit(1);

    if (!admin) {
      return response.json(genericResponse);
    }

    const token = randomBytes(32).toString("hex");

    await db
      .update(adminPasswordResets)
      .set({ usedAt: new Date() })
      .where(
        and(
          eq(adminPasswordResets.adminId, admin.id),
          isNull(adminPasswordResets.usedAt),
        ),
      );

    await db.insert(adminPasswordResets).values({
      adminId: admin.id,
      tokenHash: hashAdminToken(token),
      expiresAt: new Date(Date.now() + 30 * 60 * 1000),
    });

    try {
      await sendAdminPasswordResetEmail(admin, token);
    } catch (emailError) {
      console.error("Could not send admin reset email:", emailError.message);
    }

    return response.json(genericResponse);
  } catch (error) {
    return next(error);
  }
});

router.post("/reset-password", async (request, response, next) => {
  const parsed = resetPasswordSchema.safeParse(request.body);

  if (
    !parsed.success ||
    Buffer.byteLength(parsed.data?.password ?? "", "utf8") > 72
  ) {
    return response.status(400).json({
      error: "Enter a valid reset token and a password of 12 to 72 bytes.",
    });
  }

  try {
    const passwordHash = await bcrypt.hash(parsed.data.password, 12);

    const resetCompleted = await db.transaction(async (tx) => {
      const [reset] = await tx
        .select()
        .from(adminPasswordResets)
        .where(
          and(
            eq(
              adminPasswordResets.tokenHash,
              hashAdminToken(parsed.data.token),
            ),
            isNull(adminPasswordResets.usedAt),
            gt(adminPasswordResets.expiresAt, new Date()),
          ),
        )
        .limit(1);

      if (!reset) return false;

      const [usedToken] = await tx
        .update(adminPasswordResets)
        .set({ usedAt: new Date() })
        .where(
          and(
            eq(adminPasswordResets.id, reset.id),
            isNull(adminPasswordResets.usedAt),
            gt(adminPasswordResets.expiresAt, new Date()),
          ),
        )
        .returning({ id: adminPasswordResets.id });

      if (!usedToken) return false;

      await tx
        .update(admins)
        .set({
          passwordHash,
          updatedAt: new Date(),
        })
        .where(eq(admins.id, reset.adminId));

      await tx
        .update(adminSessions)
        .set({ revokedAt: new Date() })
        .where(
          and(
            eq(adminSessions.adminId, reset.adminId),
            isNull(adminSessions.revokedAt),
          ),
        );

      return true;
    });

    if (!resetCompleted) {
      return response.status(400).json({
        error: "This reset link is invalid or expired.",
      });
    }

    clearAdminCookies(response);

    return response.json({
      message: "Password updated. Sign in with your new password.",
    });
  } catch (error) {
    return next(error);
  }
});

export default router;