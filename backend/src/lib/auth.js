import { createHash, randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export const ACCESS_COOKIE = "vp_access";
export const REFRESH_COOKIE = "vp_refresh";

export const ACCESS_TOKEN_SECONDS = 15 * 60;
export const REFRESH_TOKEN_SECONDS = 7 * 24 * 60 * 60;

export function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

export function createAccessToken(userId) {
  return jwt.sign(
    { type: "access" },
    env.JWT_ACCESS_SECRET,
    {
      subject: userId,
      expiresIn: ACCESS_TOKEN_SECONDS,
      issuer: "virtualpred-api",
      audience: "virtualpred-web",
    },
  );
}

export function createRefreshToken(userId) {
  return jwt.sign(
    { type: "refresh", jti: randomUUID() },
    env.JWT_REFRESH_SECRET,
    {
      subject: userId,
      expiresIn: REFRESH_TOKEN_SECONDS,
      issuer: "virtualpred-api",
      audience: "virtualpred-web",
    },
  );
}

export function verifyAccessToken(token) {
  return jwt.verify(token, env.JWT_ACCESS_SECRET, {
    issuer: "virtualpred-api",
    audience: "virtualpred-web",
  });
}

export function verifyRefreshToken(token) {
  return jwt.verify(token, env.JWT_REFRESH_SECRET, {
    issuer: "virtualpred-api",
    audience: "virtualpred-web",
  });
}

function baseCookieOptions(path, maxAge) {
  return {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: env.COOKIE_SAME_SITE,
    path,
    maxAge: maxAge * 1000,
  };
}

export function setAuthCookies(response, accessToken, refreshToken) {
  response.cookie(
    ACCESS_COOKIE,
    accessToken,
    baseCookieOptions("/", ACCESS_TOKEN_SECONDS),
  );

  response.cookie(
    REFRESH_COOKIE,
    refreshToken,
    baseCookieOptions("/api/auth", REFRESH_TOKEN_SECONDS),
  );
}

export function clearAuthCookies(response) {
  const options = {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: env.COOKIE_SAME_SITE,
  };

  response.clearCookie(ACCESS_COOKIE, { ...options, path: "/" });
  response.clearCookie(REFRESH_COOKIE, { ...options, path: "/api/auth" });
}