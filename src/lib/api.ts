const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

export async function authenticatedFetch(
  path: string,
  options: RequestInit = {},
) {
  const sendRequest = () =>
    fetch(`${API_URL}${path}`, {
      ...options,
      credentials: "include",
    });

  const response = await sendRequest();

  if (response.status !== 401) return response;

  const refreshResponse = await fetch(`${API_URL}/api/auth/refresh`, {
    method: "POST",
    credentials: "include",
  });

  if (!refreshResponse.ok) return response;

  return sendRequest();
}

type AuthResponse = {
  user: {
    id: string;
    fullName: string;
    email: string;
    phone: string;
    creditBalance: number;
    unlimitedUntil: string | null;
  };
};

export type CurrentUser = AuthResponse["user"];

const CURRENT_USER_CACHE_KEY = "vp_current_user";

function cacheCurrentUser(user: CurrentUser) {
  try {
    sessionStorage.setItem(CURRENT_USER_CACHE_KEY, JSON.stringify(user));
  } catch {
    // The dashboard can still load the account from the API.
  }
}

export function getCachedCurrentUser(): CurrentUser | null {
  try {
    const cached = sessionStorage.getItem(CURRENT_USER_CACHE_KEY);
    return cached ? (JSON.parse(cached) as CurrentUser) : null;
  } catch {
    return null;
  }
}

function clearCachedCurrentUser() {
  try {
    sessionStorage.removeItem(CURRENT_USER_CACHE_KEY);
  } catch {
    // Ignore unavailable browser storage.
  }
}

async function postAuth(
  route: string,
  body: Record<string, string>,
): Promise<AuthResponse> {
  const response = await fetch(`${API_URL}/api/auth/${route}`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error ?? "Something went wrong. Please try again.");
  }

  const result = data as AuthResponse;
  cacheCurrentUser(result.user);
  return result;
}

type MessageResponse = {
  message: string;
};

async function postAuthMessage(
  route: string,
  body: Record<string, string>,
): Promise<MessageResponse> {
  const response = await fetch(`${API_URL}/api/auth/${route}`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error ?? "Something went wrong. Please try again.");
  }

  return data as MessageResponse;
}

export function createAccount(data: {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}) {
  return postAuth("signup", data);
}

export function signIn(data: { email: string; password: string }) {
  return postAuth("login", data);
}

export function requestPasswordReset(email: string) {
  return postAuthMessage("forgot-password", { email });
}

export function resetPassword(token: string, password: string) {
  return postAuthMessage("reset-password", { token, password });
}

export async function getCurrentUser() {
  let response = await fetch(`${API_URL}/api/auth/me`, {
    credentials: "include",
  });

  if (response.status === 401) {
    const refreshResponse = await fetch(`${API_URL}/api/auth/refresh`, {
      method: "POST",
      credentials: "include",
    });

    if (!refreshResponse.ok) {
      clearCachedCurrentUser();
      throw new Error("Please sign in again.");
    }

    response = await fetch(`${API_URL}/api/auth/me`, {
      credentials: "include",
    });
  }

  if (!response.ok) {
    clearCachedCurrentUser();
    throw new Error("Could not load your account.");
  }

  const result = await response.json();
  const user = result.user as CurrentUser;
  cacheCurrentUser(user);
  return user;
}

export async function logout() {
  try {
    await fetch(`${API_URL}/api/auth/logout`, {
      method: "POST",
      credentials: "include",
    });
  } finally {
    clearCachedCurrentUser();
  }
}