import { authenticatedFetch } from "./api";

export type EfootballRequest = {
  id: string;
  status: "pending" | "fulfilled" | "rejected";
  creditsCharged: number;
  bookingCode: string | null;
  kickoffAt: string | null;
  adminNote: string | null;
  fulfilledAt: string | null;
  createdAt: string;
};

export async function getMyEfootballRequests(): Promise<EfootballRequest[]> {
  const response = await authenticatedFetch("/api/efootball/mine");
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error ?? "Could not load your requests.");
  }

  return data.requests as EfootballRequest[];
}

export async function requestEfootballBookingCode(): Promise<{
  request: EfootballRequest;
  creditBalance: number;
}> {
  const response = await authenticatedFetch("/api/efootball/requests", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({}),
  });
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error ?? "Could not submit your request.");
  }

  return data;
}