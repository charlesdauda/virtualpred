import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { users } from "../db/schema.js";
import { ACCESS_COOKIE, verifyAccessToken } from "../lib/auth.js";

export async function authenticate(request, response, next) {
  const token = request.cookies?.[ACCESS_COOKIE];

  if (!token) {
    return response.status(401).json({
      error: "Please sign in.",
    });
  }

  try {
    const payload = verifyAccessToken(token);

    if (payload.type !== "access" || typeof payload.sub !== "string") {
      return response.status(401).json({
        error: "Invalid session.",
      });
    }

    const [user] = await db
      .select({
        id: users.id,
        fullName: users.fullName,
        email: users.email,
        phone: users.phone,
        creditBalance: users.creditBalance,
        unlimitedUntil: users.unlimitedUntil,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.id, payload.sub))
      .limit(1);

    if (!user) {
      return response.status(401).json({
        error: "Invalid session.",
      });
    }

    request.user = user;
    return next();
  } catch {
    return response.status(401).json({
      error: "Session expired. Please sign in again.",
    });
  }
}