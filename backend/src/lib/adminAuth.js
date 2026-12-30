import { createHash, randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export const ADMIN_ACCESS_COOKIE = "vp_admin_access";
export const ADMIN_REFRESH_COOKIE = "vp_admin_refresh";

export const ADMIN_ACCESS_SECONDS = 15 * 60;
export const ADMIN_REFRESH_SECONDS = 7 * 24 * 60 * 60;

export function hashAdminToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

export function createAdminAccessToken(adminId) {
  return jwt.sign(
    { type: "admin_access" },
    env.JWT_ACCESS_SECRET,
    {
      subject: adminId,
      expiresIn: ADMIN_ACCESS_SECONDS,
      issuer: "virtualpred-api",
      audience: "virtualpred-admin",
    },
  );
}

export function createAdminRefreshToken(adminId) {
  return jwt.sign(
    {
      type: "admin_refresh",
      jti: randomUUID(),
    },
    env.JWT_REFRESH_SECRET,
    {
      subject: adminId,
      expiresIn: ADMIN_REFRESH_SECONDS,
      issuer: "virtualpred-api",
      audience: "virtualpred-admin",
    },
  );
}

export function verifyAdminAccessToken(token) {
  return jwt.verify(token, env.JWT_ACCESS_SECRET, {
    issuer: "virtualpred-api",
    audience: "virtualpred-admin",
  });
}

export function verifyAdminRefreshToken(token) {
  return jwt.verify(token, env.JWT_REFRESH_SECRET, {
    issuer: "virtualpred-api",
    audience: "virtualpred-admin",
  });
}

function cookieOptions(path, seconds) {
  return {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: env.COOKIE_SAME_SITE,
    path,
    maxAge: seconds * 1000,
  };
}

export function setAdminCookies(response, accessToken, refreshToken) {
  response.cookie(
    ADMIN_ACCESS_COOKIE,
    accessToken,
    cookieOptions("/", ADMIN_ACCESS_SECONDS),
  );

  response.cookie(
    ADMIN_REFRESH_COOKIE,
    refreshToken,
    cookieOptions("/api/admin/auth", ADMIN_REFRESH_SECONDS),
  );
}

export function clearAdminCookies(response) {
  const commonOptions = {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: env.COOKIE_SAME_SITE,
  };

  response.clearCookie(ADMIN_ACCESS_COOKIE, {
    ...commonOptions,
    path: "/",
  });

  response.clearCookie(ADMIN_REFRESH_COOKIE, {
    ...commonOptions,
    path: "/api/admin/auth",
  });
}