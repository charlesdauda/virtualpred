import { Router } from "express";
import { and, desc, eq, gte, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db/index.js";
import {
  creditTransactions,
  predictions,
  users,
} from "../db/schema.js";
import { authenticate } from "../middleware/authenticate.js";
import { readScreenshotText } from "../lib/screenshotOcr.js";
import { parseInstantVirtualFixtures } from "../lib/instantVirtualParser.js";
import { predictInstantVirtualMatches } from "../lib/instantVirtualPredictor.js";
import { packages } from "../lib/packages.js";

const router = Router();

// Regular currently gives 50 credits for one screenshot prediction.
const CREDITS_PER_SCREENSHOT = packages.regular.credits;
const MAX_SCREENSHOT_BYTES = 5 * 1024 * 1024;

const predictionRequestSchema = z.object({
  screenshotDataUrl: z.string().min(1).max(7_000_000),
});

function decodeScreenshot(dataUrl) {
  const match =
    /^data:(image\/(?:png|jpeg|webp));base64,([a-z0-9+/]+={0,2})$/i.exec(
      dataUrl,
    );

  if (!match) return null;

  const mimeType = match[1].toLowerCase();
  const imageBuffer = Buffer.from(match[2], "base64");

  if (!imageBuffer.length || imageBuffer.length > MAX_SCREENSHOT_BYTES) {
    return null;
  }

  const isPng =
    mimeType === "image/png" &&
    imageBuffer
      .subarray(0, 8)
      .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));

  const isJpeg =
    mimeType === "image/jpeg" &&
    imageBuffer[0] === 0xff &&
    imageBuffer[1] === 0xd8 &&
    imageBuffer[2] === 0xff;

  const isWebp =
    mimeType === "image/webp" &&
    imageBuffer.toString("ascii", 0, 4) === "RIFF" &&
    imageBuffer.toString("ascii", 8, 12) === "WEBP";

  if (!isPng && !isJpeg && !isWebp) return null;

  return imageBuffer;
}

function hasActiveUnlimited(unlimitedUntil, now) {
  return Boolean(unlimitedUntil && new Date(unlimitedUntil).getTime() > now);
}

router.get("/mine", authenticate, async (request, response, next) => {
  try {
    const rows = await db
      .select({
        id: predictions.id,
        matches: predictions.matches,
        creditsCharged: predictions.creditsCharged,
        method: predictions.method,
        createdAt: predictions.createdAt,
      })
      .from(predictions)
      .where(eq(predictions.userId, request.user.id))
      .orderBy(desc(predictions.createdAt))
      .limit(25);

    return response.json({ predictions: rows });
  } catch (error) {
    return next(error);
  }
});

router.post("/instant-virtual", authenticate, async (request, response, next) => {
  const parsedBody = predictionRequestSchema.safeParse(request.body);

  if (!parsedBody.success) {
    return response.status(400).json({
      error: "Upload a PNG, JPG, or WebP screenshot under 5 MB.",
    });
  }

  const imageBuffer = decodeScreenshot(parsedBody.data.screenshotDataUrl);

  if (!imageBuffer) {
    return response.status(400).json({
      error: "That screenshot is not a valid supported image.",
    });
  }

  try {
    const [account] = await db
      .select({
        creditBalance: users.creditBalance,
        unlimitedUntil: users.unlimitedUntil,
      })
      .from(users)
      .where(eq(users.id, request.user.id))
      .limit(1);

    if (!account) {
      return response.status(401).json({ error: "Please sign in again." });
    }

    const now = Date.now();
    const hasUnlimited = hasActiveUnlimited(account.unlimitedUntil, now);

    if (!hasUnlimited && account.creditBalance < CREDITS_PER_SCREENSHOT) {
      return response.status(402).json({
        error: `You need ${CREDITS_PER_SCREENSHOT} credits for one screenshot prediction.`,
      });
    }

    let picks;

    try {
      const ocrResult = await readScreenshotText(imageBuffer);
      console.log(
        "[instant-virtual] row OCR:",
        ocrResult.rowReads?.map((row) => row.text),
      );
      console.log("[instant-virtual] OCR word count:", ocrResult.words?.length ?? "missing");
      console.log("[instant-virtual] OCR text:\n", ocrResult.text);

      const fixtures = parseInstantVirtualFixtures(ocrResult);
      console.log("[instant-virtual] parsed fixtures:", JSON.stringify(fixtures, null, 2));
      picks = predictInstantVirtualMatches(fixtures);
    } catch {
      return response.status(422).json({
        error:
          "We couldn't read four complete fixtures and their 1X2 odds. Try a clearer screenshot.",
      });
    }

    const saved = await db.transaction(async (tx) => {
      const [currentAccount] = await tx
        .select({
          creditBalance: users.creditBalance,
          unlimitedUntil: users.unlimitedUntil,
        })
        .from(users)
        .where(eq(users.id, request.user.id))
        .limit(1);

      if (!currentAccount) {
        return { error: "account_missing" };
      }

      const transactionTime = new Date();
      const unlimitedNow = hasActiveUnlimited(
        currentAccount.unlimitedUntil,
        transactionTime.getTime(),
      );

      let balanceAfter = currentAccount.creditBalance;
      let creditsCharged = 0;

      if (!unlimitedNow) {
        const [debitedAccount] = await tx
          .update(users)
          .set({
            creditBalance: sql`${users.creditBalance} - ${CREDITS_PER_SCREENSHOT}`,
            updatedAt: transactionTime,
          })
          .where(
            and(
              eq(users.id, request.user.id),
              gte(users.creditBalance, CREDITS_PER_SCREENSHOT),
            ),
          )
          .returning({ creditBalance: users.creditBalance });

        if (!debitedAccount) {
          return { error: "insufficient_credits" };
        }

        balanceAfter = debitedAccount.creditBalance;
        creditsCharged = CREDITS_PER_SCREENSHOT;

        await tx.insert(creditTransactions).values({
          userId: request.user.id,
          kind: "prediction",
          amount: -CREDITS_PER_SCREENSHOT,
          balanceAfter,
          unlimitedUntil: currentAccount.unlimitedUntil,
          note: "Instant Virtual screenshot prediction",
        });
      }

      const [prediction] = await tx
        .insert(predictions)
        .values({
          userId: request.user.id,
          matches: picks,
          creditsCharged,
          method: "odds_baseline_v1",
        })
        .returning();

      return {
        prediction,
        creditBalance: balanceAfter,
        unlimitedUntil: currentAccount.unlimitedUntil,
      };
    });

    if (saved.error === "account_missing") {
      return response.status(401).json({ error: "Please sign in again." });
    }

    if (saved.error === "insufficient_credits") {
      return response.status(402).json({
        error: `You need ${CREDITS_PER_SCREENSHOT} credits for one screenshot prediction.`,
      });
    }

    return response.status(201).json(saved);
  } catch (error) {
    return next(error);
  }
});

export default router;