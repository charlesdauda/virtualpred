import { Router } from "express";
import { and, desc, eq, gte, ilike, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db/index.js";
import {
  admins,
  creditTransactions,
  efootballRequests,
  payments,
  users,
} from "../db/schema.js";
import { authenticateAdmin } from "../middleware/authenticateAdmin.js";
import { sendPaymentDecisionEmail } from "../lib/email.js";

const router = Router();

const reviewSchema = z.object({
  decision: z.enum(["approved", "rejected"]),
  note: z.string().trim().max(500).optional().default(""),
});

const efootballReviewSchema = z.object({
  decision: z.enum(["fulfilled", "rejected"]),
  bookingCode: z.string().trim().max(200).optional().default(""),
  kickoffAt: z.string().trim().optional().default(""),
  note: z.string().trim().max(500).optional().default(""),
});

router.use(authenticateAdmin);

router.get("/overview", async (_request, response, next) => {
  try {
    const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const [
      statusRows,
      revenueRows,
      creditRows,
      customerRows,
      recentPayments,
      dailyRevenue,
    ] = await Promise.all([
      db
        .select({
          status: payments.status,
          count: sql`count(*)::int`,
        })
        .from(payments)
        .groupBy(payments.status),

      db
        .select({
          total: sql`coalesce(sum(${payments.amountPesewas}), 0)::int`,
        })
        .from(payments)
        .where(eq(payments.status, "approved")),

      db
        .select({
          total: sql`coalesce(sum(${creditTransactions.amount}), 0)::int`,
        })
        .from(creditTransactions),

      db
        .select({
          total: sql`count(*)::int`,
        })
        .from(users),

      db
        .select({
          id: payments.id,
          packageName: payments.packageName,
          amountPesewas: payments.amountPesewas,
          status: payments.status,
          createdAt: payments.createdAt,
          paymentReference: payments.paymentReference,
          userName: users.fullName,
          userEmail: users.email,
        })
        .from(payments)
        .innerJoin(users, eq(payments.userId, users.id))
        .orderBy(desc(payments.createdAt))
        .limit(8),

      db
        .select({
          day: sql`to_char(date_trunc('day', ${payments.reviewedAt}), 'YYYY-MM-DD')`,
          revenuePesewas: sql`coalesce(sum(${payments.amountPesewas}), 0)::int`,
          paymentCount: sql`count(*)::int`,
        })
        .from(payments)
        .where(
          and(
            eq(payments.status, "approved"),
            gte(payments.reviewedAt, since),
          ),
        )
        .groupBy(sql`date_trunc('day', ${payments.reviewedAt})`)
        .orderBy(sql`date_trunc('day', ${payments.reviewedAt})`),
    ]);

    const counts = Object.fromEntries(
      statusRows.map((row) => [row.status, Number(row.count)]),
    );

    return response.json({
      metrics: {
        pendingReview: counts.pending_review ?? 0,
        approvedPayments: counts.approved ?? 0,
        rejectedPayments: counts.rejected ?? 0,
        awaitingPayment: counts.awaiting_payment ?? 0,
        revenueGhs: Number(revenueRows[0]?.total ?? 0) / 100,
        creditsIssued: Number(creditRows[0]?.total ?? 0),
        customers: Number(customerRows[0]?.total ?? 0),
      },
      recentPayments,
      dailyRevenue,
    });
  } catch (error) {
    return next(error);
  }
});

router.get("/payments", async (request, response, next) => {
  const status =
    typeof request.query.status === "string" ? request.query.status : "all";

  const allowedStatuses = new Set([
    "all",
    "awaiting_payment",
    "pending_review",
    "approved",
    "rejected",
  ]);

  if (!allowedStatuses.has(status)) {
    return response.status(400).json({
      error: "Invalid payment status filter.",
    });
  }

  const limit = Math.min(Math.max(Number(request.query.limit) || 50, 1), 100);

  try {
    const rows = await db
      .select({
        id: payments.id,
        packageCode: payments.packageCode,
        packageName: payments.packageName,
        amountPesewas: payments.amountPesewas,
        credits: payments.credits,
        accessDays: payments.accessDays,
        provider: payments.provider,
        paymentReference: payments.paymentReference,
        status: payments.status,
        senderName: payments.senderName,
        senderPhone: payments.senderPhone,
        confirmationMessage: payments.confirmationMessage,
        momoTransactionId: payments.momoTransactionId,
        submittedAt: payments.submittedAt,
        reviewedAt: payments.reviewedAt,
        reviewNote: payments.reviewNote,
        createdAt: payments.createdAt,
        userId: users.id,
        userName: users.fullName,
        userEmail: users.email,
      })
      .from(payments)
      .innerJoin(users, eq(payments.userId, users.id))
      .where(status === "all" ? undefined : eq(payments.status, status))
      .orderBy(desc(payments.createdAt))
      .limit(limit);

    return response.json({ payments: rows });
  } catch (error) {
    return next(error);
  }
});

router.get("/payments/:id/proof", async (request, response, next) => {
  try {
    const [payment] = await db
      .select({
        mimeType: payments.proofMimeType,
        base64: payments.proofBase64,
      })
      .from(payments)
      .where(eq(payments.id, request.params.id))
      .limit(1);

    if (!payment?.base64 || !payment.mimeType) {
      return response.status(404).json({
        error: "No proof screenshot was attached.",
      });
    }

    response.set({
      "Content-Type": payment.mimeType,
      "Content-Disposition": "inline",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    });

    return response.send(Buffer.from(payment.base64, "base64"));
  } catch (error) {
    return next(error);
  }
});

router.get("/payments/:id", async (request, response, next) => {
  try {
    const [payment] = await db
      .select({
        id: payments.id,
        packageCode: payments.packageCode,
        packageName: payments.packageName,
        amountPesewas: payments.amountPesewas,
        credits: payments.credits,
        accessDays: payments.accessDays,
        paymentReference: payments.paymentReference,
        status: payments.status,
        senderName: payments.senderName,
        senderPhone: payments.senderPhone,
        confirmationMessage: payments.confirmationMessage,
        momoTransactionId: payments.momoTransactionId,
        hasProof: sql`(${payments.proofBase64} is not null)`,
        submittedAt: payments.submittedAt,
        reviewedAt: payments.reviewedAt,
        reviewNote: payments.reviewNote,
        createdAt: payments.createdAt,
        userId: users.id,
        userName: users.fullName,
        userEmail: users.email,
        userPhone: users.phone,
      })
      .from(payments)
      .innerJoin(users, eq(payments.userId, users.id))
      .where(eq(payments.id, request.params.id))
      .limit(1);

    if (!payment) {
      return response.status(404).json({ error: "Payment not found." });
    }

    return response.json({ payment });
  } catch (error) {
    return next(error);
  }
});

router.patch("/payments/:id/review", async (request, response, next) => {
  const parsed = reviewSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({
      error: "Choose approve or reject and enter a valid review note.",
    });
  }

  if (parsed.data.decision === "rejected" && !parsed.data.note) {
    return response.status(400).json({
      error: "Add a short reason before rejecting this payment.",
    });
  }

  try {
    const result = await db.transaction(async (tx) => {
      // Claim the pending payment first. Only one admin can review it.
      const [payment] = await tx
        .update(payments)
        .set({
          status: parsed.data.decision,
          reviewedBy: request.admin.id,
          reviewedAt: new Date(),
          reviewNote: parsed.data.note || null,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(payments.id, request.params.id),
            eq(payments.status, "pending_review"),
          ),
        )
        .returning();

      if (!payment) return null;

      const [user] = await tx
        .select()
        .from(users)
        .where(eq(users.id, payment.userId))
        .limit(1);

      if (!user) {
        throw new Error("Payment customer was not found.");
      }

      let creditBalance = user.creditBalance;
      let unlimitedUntil = user.unlimitedUntil;

      if (parsed.data.decision === "approved") {
        if (payment.accessDays > 0) {
          const startTime = Math.max(
            Date.now(),
            user.unlimitedUntil?.getTime() ?? 0,
          );

          unlimitedUntil = new Date(
            startTime + payment.accessDays * 24 * 60 * 60 * 1000,
          );
        }

        creditBalance = user.creditBalance + payment.credits;

        await tx
          .update(users)
          .set({
            creditBalance,
            unlimitedUntil,
            updatedAt: new Date(),
          })
          .where(eq(users.id, user.id));

        await tx.insert(creditTransactions).values({
          userId: user.id,
          paymentId: payment.id,
          adminId: request.admin.id,
          kind:
            payment.accessDays > 0
              ? "unlimited_purchase"
              : "package_purchase",
          amount: payment.credits,
          balanceAfter: creditBalance,
          unlimitedUntil:
            payment.accessDays > 0 ? unlimitedUntil : null,
          note:
            payment.accessDays > 0
              ? `${payment.packageName}: ${payment.credits.toLocaleString()} credits and ${payment.accessDays} days Unlimited`
              : `${payment.packageName} package approved`,
        });
      }

      return {
        payment,
        user,
        creditBalance,
        unlimitedUntil,
      };
    });

    if (!result) {
      return response.status(409).json({
        error: "This payment has already been reviewed or does not exist.",
      });
    }

    try {
      await sendPaymentDecisionEmail(result.user, result.payment);
    } catch (emailError) {
      console.error(
        "Could not send payment decision email:",
        emailError.message,
      );
    }

    return response.json({
      payment: {
        id: result.payment.id,
        status: result.payment.status,
        paymentReference: result.payment.paymentReference,
        reviewNote: result.payment.reviewNote,
      },
      account: {
        creditBalance: result.creditBalance,
        unlimitedUntil: result.unlimitedUntil,
      },
    });
  } catch (error) {
    return next(error);
  }
});

router.get("/efootball/requests", async (request, response, next) => {
  const status =
    typeof request.query.status === "string" ? request.query.status : "all";

  if (!["all", "pending", "fulfilled", "rejected"].includes(status)) {
    return response.status(400).json({ error: "Invalid request status." });
  }

  try {
    const requests = await db
      .select({
        id: efootballRequests.id,
        status: efootballRequests.status,
        creditsCharged: efootballRequests.creditsCharged,
        bookingCode: efootballRequests.bookingCode,
        kickoffAt: efootballRequests.kickoffAt,
        adminNote: efootballRequests.adminNote,
        createdAt: efootballRequests.createdAt,
        userId: users.id,
        userName: users.fullName,
        userEmail: users.email,
        userPhone: users.phone,
      })
      .from(efootballRequests)
      .innerJoin(users, eq(efootballRequests.userId, users.id))
      .where(
        status === "all" ? undefined : eq(efootballRequests.status, status),
      )
      .orderBy(desc(efootballRequests.createdAt))
      .limit(100);

    return response.json({ requests });
  } catch (error) {
    return next(error);
  }
});

router.patch(
  "/efootball/requests/:id/review",
  async (request, response, next) => {
    const parsed = efootballReviewSchema.safeParse(request.body);

    if (!parsed.success) {
      return response.status(400).json({
        error: "Enter valid booking request details.",
      });
    }

    let kickoffAt = null;

    if (parsed.data.decision === "fulfilled") {
      kickoffAt = new Date(parsed.data.kickoffAt);

      if (
        !parsed.data.bookingCode ||
        !parsed.data.kickoffAt ||
        Number.isNaN(kickoffAt.getTime())
      ) {
        return response.status(400).json({
          error: "Enter the booking code and a valid kickoff date and time.",
        });
      }
    }

    if (parsed.data.decision === "rejected" && !parsed.data.note) {
      return response.status(400).json({
        error: "Add a reason before rejecting this request.",
      });
    }

    try {
      const result = await db.transaction(async (tx) => {
        const now = new Date();

        const [bookingRequest] = await tx
          .update(efootballRequests)
          .set({
            status: parsed.data.decision,
            bookingCode:
              parsed.data.decision === "fulfilled"
                ? parsed.data.bookingCode
                : null,
            kickoffAt:
              parsed.data.decision === "fulfilled" ? kickoffAt : null,
            adminNote: parsed.data.note || null,
            reviewedBy: request.admin.id,
            fulfilledAt:
              parsed.data.decision === "fulfilled" ? now : null,
            updatedAt: now,
          })
          .where(
            and(
              eq(efootballRequests.id, request.params.id),
              eq(efootballRequests.status, "pending"),
            ),
          )
          .returning();

        if (!bookingRequest) return null;

        let creditBalance = null;

        if (parsed.data.decision === "rejected") {
          const [refundedAccount] = await tx
            .update(users)
            .set({
              creditBalance: sql`
                ${users.creditBalance} + ${bookingRequest.creditsCharged}
              `,
              updatedAt: now,
            })
            .where(eq(users.id, bookingRequest.userId))
            .returning({ creditBalance: users.creditBalance });

          if (!refundedAccount) {
            throw new Error("The customer account was not found.");
          }

          creditBalance = refundedAccount.creditBalance;

          await tx.insert(creditTransactions).values({
            userId: bookingRequest.userId,
            adminId: request.admin.id,
            kind: "efootball_refund",
            amount: bookingRequest.creditsCharged,
            balanceAfter: creditBalance,
            note: "Refund for rejected eFootball booking code request",
          });
        }

        return { bookingRequest, creditBalance };
      });

      if (!result) {
        return response.status(409).json({
          error: "This request was already reviewed or does not exist.",
        });
      }

      return response.json(result);
    } catch (error) {
      return next(error);
    }
  },
);

router.get("/customers", async (request, response, next) => {
  const search =
    typeof request.query.search === "string" ? request.query.search.trim() : "";

  try {
    const rows = await db
      .select({
        id: users.id,
        fullName: users.fullName,
        email: users.email,
        phone: users.phone,
        creditBalance: users.creditBalance,
        unlimitedUntil: users.unlimitedUntil,
        createdAt: users.createdAt,
        totalPayments: sql`count(${payments.id})::int`,
        paidPesewas: sql`
          coalesce(
            sum(
              case
                when ${payments.status} = 'approved'
                then ${payments.amountPesewas}
                else 0
              end
            ),
            0
          )::int
        `,
      })
      .from(users)
      .leftJoin(payments, eq(payments.userId, users.id))
      .where(search ? ilike(users.email, `%${search}%`) : undefined)
      .groupBy(users.id)
      .orderBy(desc(users.createdAt))
      .limit(100);

    return response.json({ customers: rows });
  } catch (error) {
    return next(error);
  }
});

router.get("/credits/recent", async (_request, response, next) => {
  try {
    const transactions = await db
      .select({
        id: creditTransactions.id,
        kind: creditTransactions.kind,
        amount: creditTransactions.amount,
        balanceAfter: creditTransactions.balanceAfter,
        unlimitedUntil: creditTransactions.unlimitedUntil,
        note: creditTransactions.note,
        createdAt: creditTransactions.createdAt,
        userName: users.fullName,
        userEmail: users.email,
        adminEmail: admins.email,
        paymentReference: payments.paymentReference,
      })
      .from(creditTransactions)
      .innerJoin(users, eq(creditTransactions.userId, users.id))
      .leftJoin(admins, eq(creditTransactions.adminId, admins.id))
      .leftJoin(payments, eq(creditTransactions.paymentId, payments.id))
      .orderBy(desc(creditTransactions.createdAt))
      .limit(100);

    return response.json({ transactions });
  } catch (error) {
    return next(error);
  }
});

export default router;