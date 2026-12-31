import { Router } from "express";
import { and, desc, eq, gte, sql } from "drizzle-orm";
import { db } from "../db/index.js";
import {
  creditTransactions,
  efootballRequests,
  users,
} from "../db/schema.js";
import { authenticate } from "../middleware/authenticate.js";

const router = Router();
const REQUEST_FEE = 10;

router.get("/mine", authenticate, async (request, response, next) => {
  try {
    const requests = await db
      .select({
        id: efootballRequests.id,
        status: efootballRequests.status,
        creditsCharged: efootballRequests.creditsCharged,
        bookingCode: efootballRequests.bookingCode,
        kickoffAt: efootballRequests.kickoffAt,
        adminNote: efootballRequests.adminNote,
        fulfilledAt: efootballRequests.fulfilledAt,
        createdAt: efootballRequests.createdAt,
      })
      .from(efootballRequests)
      .where(eq(efootballRequests.userId, request.user.id))
      .orderBy(desc(efootballRequests.createdAt));

    return response.json({ requests });
  } catch (error) {
    return next(error);
  }
});

router.post("/requests", authenticate, async (request, response, next) => {
  try {
    const result = await db.transaction(async (tx) => {
      const [account] = await tx
        .update(users)
        .set({
          creditBalance: sql`${users.creditBalance} - ${REQUEST_FEE}`,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(users.id, request.user.id),
            gte(users.creditBalance, REQUEST_FEE),
          ),
        )
        .returning({ creditBalance: users.creditBalance });

      if (!account) {
        return { error: "insufficient_credits" };
      }

      const [newRequest] = await tx
        .insert(efootballRequests)
        .values({
          userId: request.user.id,
          creditsCharged: REQUEST_FEE,
        })
        .returning({
          id: efootballRequests.id,
          status: efootballRequests.status,
          creditsCharged: efootballRequests.creditsCharged,
          createdAt: efootballRequests.createdAt,
        });

      await tx.insert(creditTransactions).values({
        userId: request.user.id,
        kind: "efootball_request",
        amount: -REQUEST_FEE,
        balanceAfter: account.creditBalance,
        note: "eFootball booking code request",
      });

      return {
        request: newRequest,
        creditBalance: account.creditBalance,
      };
    });

    if (result.error === "insufficient_credits") {
      return response.status(402).json({
        error: "You need 10 credits to request an eFootball booking code.",
      });
    }

    return response.status(201).json(result);
  } catch (error) {
    return next(error);
  }
});

export default router;