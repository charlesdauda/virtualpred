const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

export type PackageOption = {
  code: string;
  name: string;
  credits: number;
  amountPesewas: number;
  amountGhs: number;
  usage: string;
  accessDays: number;
  badge: string;
};

export type PaymentRecord = {
  id: string;
  packageCode: string;
  packageName: string;
  amountPesewas: number;
  credits: number;
  accessDays: number;
  provider: string;
  paymentReference: string;
  status: "awaiting_payment" | "pending_review" | "approved" | "rejected";
  senderName: string | null;
  senderPhone: string | null;
  confirmationMessage: string | null;
  momoTransactionId: string | null;
  submittedAt: string | null;
  reviewedAt: string | null;
  reviewNote: string | null;
  createdAt: string;
};

async function request<T>(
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
    throw new Error(data.error ?? "Request failed. Please try again.");
  }

  return data as T;
}

export async function getPackages() {
  const result = await request<{ packages: PackageOption[] }>(
    "/api/payments/packages",
  );

  return result.packages;
}

export async function createPaymentOrder(packageCode: string) {
  const result = await request<{ payment: PaymentRecord }>("/api/payments", {
    method: "POST",
    body: JSON.stringify({ packageCode }),
  });

  return result.payment;
}

export async function getPayment(paymentId: string) {
  const result = await request<{ payment: PaymentRecord }>(
    `/api/payments/${paymentId}`,
  );

  return result.payment;
}

export async function submitPayment(
  paymentId: string,
  details: {
    senderName: string;
    senderPhone: string;
    confirmationMessage: string;
    proofDataUrl?: string;
  },
) {
  const result = await request<{ payment: PaymentRecord }>(
    `/api/payments/${paymentId}/submit`,
    {
      method: "POST",
      body: JSON.stringify(details),
    },
  );

  return result.payment;
}

export function fileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read the screenshot."));

    reader.readAsDataURL(file);
  });
}