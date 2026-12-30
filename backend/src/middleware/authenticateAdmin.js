import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { admins } from "../db/schema.js";
import {
  ADMIN_ACCESS_COOKIE,
  verifyAdminAccessToken,
} from "../lib/adminAuth.js";

export async function authenticateAdmin(request, response, next) {
  const token = request.cookies?.[ADMIN_ACCESS_COOKIE];

  if (!token) {
    return response.status(401).json({
      error: "Admin sign-in required.",
    });
  }

  try {
    const payload = verifyAdminAccessToken(token);

    if (
      payload.type !== "admin_access" ||
      typeof payload.sub !== "string"
    ) {
      return response.status(401).json({
        error: "Invalid admin session.",
      });
    }

    const [admin] = await db
      .select({
        id: admins.id,
        email: admins.email,
        fullName: admins.fullName,
      })
      .from(admins)
      .where(eq(admins.id, payload.sub))
      .limit(1);

    if (!admin) {
      return response.status(401).json({
        error: "Invalid admin session.",
      });
    }

    request.admin = admin;
    return next();
  } catch {
    return response.status(401).json({
      error: "Admin session expired. Sign in again.",
    });
  }
}