const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

type AuthResponse = {
  user: {
    id: string;
    fullName: string;
    email: string;
    phone: string;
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