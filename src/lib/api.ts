const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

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

  return data as AuthResponse;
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
      throw new Error("Please sign in again.");
    }

    response = await fetch(`${API_URL}/api/auth/me`, {
      credentials: "include",
    });
  }

  if (!response.ok) {
    throw new Error("Could not load your account.");
  }

  const result = await response.json();
  return result.user as AuthResponse["user"];
}

export async function logout() {
  await fetch(`${API_URL}/api/auth/logout`, {
    method: "POST",
    credentials: "include",
  });
}