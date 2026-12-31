import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { logout } from "../lib/api";
import { adminLogout } from "../lib/adminApi";

const IDLE_LIMIT_MS = 10 * 60 * 1000;
const ACTIVITY_KEY = "virtualpred:last-activity";

export default function IdleSessionManager() {
  const location = useLocation();
  const navigate = useNavigate();

  const path = location.pathname.replace(/\/+$/, "") || "/";
  const isAdmin = path === "/admin";
  const isClient =
    path === "/dashboard" ||
    path === "/packages" ||
    path.startsWith("/games/") ||
    path.startsWith("/checkout/");

  const sessionType = isAdmin ? "admin" : isClient ? "client" : null;

  useEffect(() => {
    if (!sessionType) return;

    const storageKey = `${ACTIVITY_KEY}:${sessionType}`;
    let lastActivity = Date.now();
    let lastWrite = 0;
    let timeoutId: number;
    let loggingOut = false;

    localStorage.setItem(storageKey, String(lastActivity));

    function latestActivity() {
      const saved = Number(localStorage.getItem(storageKey));
      return Number.isFinite(saved)
        ? Math.max(lastActivity, saved)
        : lastActivity;
    }

    function scheduleLogout() {
      window.clearTimeout(timeoutId);

      const remaining = IDLE_LIMIT_MS - (Date.now() - latestActivity());

      timeoutId = window.setTimeout(() => {
        if (Date.now() - latestActivity() >= IDLE_LIMIT_MS) {
          void signOutForInactivity();
        } else {
          scheduleLogout();
        }
      }, Math.max(remaining, 0));
    }

    async function signOutForInactivity() {
      if (loggingOut) return;
      loggingOut = true;

      try {
        if (sessionType === "admin") {
          await adminLogout();
        } else {
          await logout();
        }
      } catch {
        // Still return to sign-in if the server cannot be reached.
      } finally {
        localStorage.removeItem(storageKey);
        navigate(
          sessionType === "admin" ? "/admin/login" : "/signin",
          { replace: true, state: { reason: "idle" } },
        );
      }
    }

    function recordActivity() {
      const now = Date.now();
      lastActivity = now;

      // Limit storage writes while the pointer is moving.
      if (now - lastWrite > 1000) {
        localStorage.setItem(storageKey, String(now));
        lastWrite = now;
      }

      scheduleLogout();
    }

    function handleStorage(event: StorageEvent) {
      if (event.key === storageKey && event.newValue) {
        lastActivity = Number(event.newValue) || Date.now();
        scheduleLogout();
      }
    }

    const activityEvents = [
      "pointerdown",
      "pointermove",
      "keydown",
      "touchstart",
      "scroll",
    ] as const;

    activityEvents.forEach((eventName) =>
      window.addEventListener(eventName, recordActivity, { passive: true }),
    );
    window.addEventListener("storage", handleStorage);

    scheduleLogout();

    return () => {
      window.clearTimeout(timeoutId);
      activityEvents.forEach((eventName) =>
        window.removeEventListener(eventName, recordActivity),
      );
      window.removeEventListener("storage", handleStorage);
    };
  }, [sessionType, navigate]);

  return null;
}