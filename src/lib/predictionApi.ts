const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

export type InstantVirtualPick = {
  homeTeam: string;
  awayTeam: string;
  odds: {
    home: number;
    draw: number;
    away: number;
  };
  probabilities: {
    home: number;
    draw: number;
    away: number;
  };
  outcome: "home" | "draw" | "away";
  predictedTeam: string | null;
  pickLabel: string;
  estimatedProbabilityPercent: number;
};

export type SavedInstantVirtualPrediction = {
  id: string;
  matches: InstantVirtualPick[];
  creditsCharged: number;
  method: string;
  createdAt: string;
};

export type InstantVirtualResponse = {
  prediction: SavedInstantVirtualPrediction;
  creditBalance: number;
  unlimitedUntil: string | null;
};

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onerror = () => reject(new Error("Could not read that screenshot."));

    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Could not read that screenshot."));
      }
    };

    reader.readAsDataURL(file);
  });
}

export async function requestInstantVirtualPrediction(
  file: File,
): Promise<InstantVirtualResponse> {
  const screenshotDataUrl = await fileToDataUrl(file);

  const response = await fetch(`${API_URL}/api/predictions/instant-virtual`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ screenshotDataUrl }),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.error ?? "Could not create a prediction. Please try again.",
    );
  }

  return data as InstantVirtualResponse;
}

export async function getMyInstantVirtualPredictions(): Promise<
  SavedInstantVirtualPrediction[]
> {
  const response = await fetch(`${API_URL}/api/predictions/mine`, {
    credentials: "include",
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error ?? "Could not load your predictions.");
  }

  return data.predictions as SavedInstantVirtualPrediction[];
}