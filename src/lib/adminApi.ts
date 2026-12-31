const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

export type AdminAccount = {
  id: string;
  email: string;
  fullName: string;
};

export type AdminPayment = {
  id: string;
  packageCode: string;
  packageName: string;
  amountPesewas: number;
  credits: number;
  accessDays: number;
  paymentReference: string;
  status: string;
  senderName: string | null;
  senderPhone: string | null;
  confirmationMessage: string | null;
  momoTransactionId: string | null;
  submittedAt: string | null;
  createdAt: string;
  userId: string;
  userName: string;
  userEmail: string;
  userPhone?: string;
  hasProof?: boolean;
  reviewNote?: string | null;
};

async function publicRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    credentials: "include",
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error ?? "Request failed.");
  }

  return data as T;
}

async function adminRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const requestOptions: RequestInit = {
    ...options,
    credentials: "include",
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  };

  let response = await fetch(`${API_URL}${path}`, requestOptions);

  if (
    response.status === 401 &&
    !path.endsWith("/login") &&
    !path.endsWith("/refresh")
  ) {
    const refreshResponse = await fetch(
      `${API_URL}/api/admin/auth/refresh`,
      {
        method: "POST",
        credentials: "include",
      },
    );

    if (refreshResponse.ok) {
      response = await fetch(`${API_URL}${path}`, requestOptions);
    }
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error ?? "Request failed.");
  }

  return data as T;
}

export function adminLogin(email: string, password: string) {
  return publicRequest<{ admin: AdminAccount }>("/api/admin/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function adminForgotPassword(email: string) {
  return publicRequest<{ message: string }>(
    "/api/admin/auth/forgot-password",
    {
      method: "POST",
      body: JSON.stringify({ email }),
    },
  );
}

export function adminResetPassword(token: string, password: string) {
  return publicRequest<{ message: string }>(
    "/api/admin/auth/reset-password",
    {
      method: "POST",
      body: JSON.stringify({ token, password }),
    },
  );
}

export function getAdmin() {
  return adminRequest<{ admin: AdminAccount }>("/api/admin/auth/me");
}

export function adminLogout() {
  return publicRequest<void>("/api/admin/auth/logout", {
    method: "POST",
  });
}

export function getAdminOverview() {
  return adminRequest<{
    metrics: {
      pendingReview: number;
      approvedPayments: number;
      rejectedPayments: number;
      awaitingPayment: number;
      revenueGhs: number;
      creditsIssued: number;
      customers: number;
    };
    recentPayments: AdminPayment[];
    dailyRevenue: Array<{
      day: string;
      revenuePesewas: number;
      paymentCount: number;
    }>;
  }>("/api/admin/overview");
}

export function getAdminPayments(status = "all") {
  return adminRequest<{ payments: AdminPayment[] }>(
    `/api/admin/payments?status=${encodeURIComponent(status)}`,
  );
}

export function getAdminPayment(paymentId: string) {
  return adminRequest<{ payment: AdminPayment }>(
    `/api/admin/payments/${paymentId}`,
  );
}

export function getAdminCustomers(search = "") {
  return adminRequest<{
    customers: Array<Record<string, unknown>>;
  }>(`/api/admin/customers?search=${encodeURIComponent(search)}`);
}

export function getAdminCredits() {
  return adminRequest<{
    transactions: Array<Record<string, unknown>>;
  }>("/api/admin/credits/recent");
}

export function reviewPayment(
  paymentId: string,
  decision: "approved" | "rejected",
  note = "",
) {
  return adminRequest(`/api/admin/payments/${paymentId}/review`, {
    method: "PATCH",
    body: JSON.stringify({ decision, note }),
  });
}

export async function getPaymentProof(paymentId: string) {
  const response = await fetch(
    `${API_URL}/api/admin/payments/${paymentId}/proof`,
    { credentials: "include" },
  );

  if (!response.ok) {
    throw new Error("Could not load the screenshot proof.");
  }

  return URL.createObjectURL(await response.blob());
}

export type AdminEfootballRequest = {
  id: string;
  status: "pending" | "fulfilled" | "rejected";
  creditsCharged: number;
  bookingCode: string | null;
  kickoffAt: string | null;
  adminNote: string | null;
  createdAt: string;
  userId: string;
  userName: string;
  userEmail: string;
  userPhone: string;
};

export type EfootballReviewBody =
  | {
      decision: "fulfilled";
      bookingCode: string;
      kickoffAt: string;
      note?: string;
    }
  | {
      decision: "rejected";
      note: string;
    };

export function getAdminEfootballRequests(status = "pending") {
  return adminRequest<{ requests: AdminEfootballRequest[] }>(
    `/api/admin/efootball/requests?status=${encodeURIComponent(status)}`,
  );
}

export function reviewAdminEfootballRequest(
  requestId: string,
  body: EfootballReviewBody,
) {
  return adminRequest(`/api/admin/efootball/requests/${requestId}/review`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}