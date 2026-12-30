import { randomBytes } from "node:crypto";
import { Router } from "express";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db/index.js";
import { payments } from "../db/schema.js";
import { authenticate } from "../middleware/authenticate.js";
import { packages, publicPackage } from "../lib/packages.js";
import { sendPaymentSubmittedEmail } from "../lib/email.js";

const router = Router();

const createPaymentSchema = z.object({
  packageCode: z.enum(["regular", "premium", "executive", "unlimited"]),
});

const submitPaymentSchema = z.object({
  senderName: z.string().trim().min(2).max(100),
  senderPhone: z.string().trim().min(7).max(24),
  confirmationMessage: z
    .string()
    .trim()
    .min(10, "Paste the Telecel confirmation message.")
    .max(2000, "The confirmation message is too long."),
  proofDataUrl: z.string().max(7_000_000).optional().or(z.literal("")),
});

function publicPayment(payment) {
  const { proofBase64, ...safePayment } = payment;
  return safePayment;
}

function validateProofDataUrl(value) {
  if (!value) return null;

  const match =
    /^data:(image\/(?:png|jpeg|webp));base64,([a-z0-9+/]+={0,2})$/i.exec(value);

  if (!match) return false;

  const bytes = Buffer.from(match[2], "base64");

  if (bytes.length > 5 * 1024 * 1024) return false;

  const mimeType = match[1].toLowerCase();

  const isPng =
    mimeType === "image/png" &&
    bytes
      .subarray(0, 8)
      .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));

  const isJpeg =
    mimeType === "image/jpeg" &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff;

  const isWebp =
    mimeType === "image/webp" &&
    bytes.toString("ascii", 0, 4) === "RIFF" &&
    bytes.toString("ascii", 8, 12) === "WEBP";

  if (!isPng && !isJpeg && !isWebp) return false;

  return {
    mimeType,
    base64: match[2],
  };
}

// Package data comes from the backend, not the browser.
router.get("/packages", (_request, response) => {
  return response.json({
    packages: Object.values(packages).map(publicPackage),
  });
});

// Create a pending order using the backend's trusted package price.
router.post("/", authenticate, async (request, response, next) => {
  const parsed = createPaymentSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({ error: "Choose a valid package." });
  }

  try {
    const packageInfo = packages[parsed.data.packageCode];
    const paymentReference =
      `VP-${randomBytes(5).toString("hex").toUpperCase()}`;

    const [payment] = await db
      .insert(payments)
      .values({
        userId: request.user.id,
        packageCode: packageInfo.code,
        packageName: packageInfo.name,
        amountPesewas: packageInfo.amountPesewas,
        credits: packageInfo.credits,
        accessDays: packageInfo.accessDays,
        paymentReference,
      })
      .returning();

    return response.status(201).json({
      payment: publicPayment(payment),
    });
  } catch (error) {
    return next(error);
  }
});

// List the signed-in customer's orders.
router.get("/mine", authenticate, async (request, response, next) => {
  try {
    const rows = await db
      .select()
      .from(payments)
      .where(eq(payments.userId, request.user.id))
      .orderBy(desc(payments.createdAt))
      .limit(50);

    return response.json({
      payments: rows.map(publicPayment),
    });
  } catch (error) {
    return next(error);
  }
});

// Load one order belonging to the signed-in customer.
router.get("/:id", authenticate, async (request, response, next) => {
  try {
    const [payment] = await db
      .select()
      .from(payments)
      .where(
        and(
          eq(payments.id, request.params.id),
          eq(payments.userId, request.user.id),
        ),
      )
      .limit(1);

    if (!payment) {
      return response.status(404).json({ error: "Payment not found." });
    }

    return response.json({
      payment: publicPayment(payment),
    });
  } catch (error) {
    return next(error);
  }
});

// Submit Telecel transaction details and optional screenshot proof.
router.post("/:id/submit", authenticate, async (request, response, next) => {
  const parsed = submitPaymentSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({
      error: "Enter your sender details and Telecel confirmation message.",
    });
  }

  const proof = validateProofDataUrl(parsed.data.proofDataUrl);

  if (proof === false) {
    return response.status(400).json({
      error: "Use a valid PNG, JPG, or WebP screenshot under 5 MB.",
    });
  }

  try {
    const [payment] = await db
      .update(payments)
      .set({
        status: "pending_review",
        senderName: parsed.data.senderName,
        senderPhone: parsed.data.senderPhone,
        confirmationMessage: parsed.data.confirmationMessage,
        proofMimeType: proof?.mimeType ?? null,
        proofBase64: proof?.base64 ?? null,
        submittedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(payments.id, request.params.id),
          eq(payments.userId, request.user.id),
          eq(payments.status, "awaiting_payment"),
        ),
      )
      .returning();

    if (!payment) {
      return response.status(409).json({
        error: "This payment has already been submitted or reviewed.",
      });
    }

    try {
      await sendPaymentSubmittedEmail(request.user, payment);
    } catch (emailError) {
      console.error(
        "Could not send payment-submitted email:",
        emailError.message,
      );
    }

    return response.json({
      payment: publicPayment(payment),
    });
  } catch (error) {
    if (error?.code === "23505") {
      return response.status(409).json({
        error: "That Telecel transaction ID was already submitted.",
      });
    }

    return next(error);
  }
});

export default router;