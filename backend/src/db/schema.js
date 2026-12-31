import {
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    fullName: varchar("full_name", { length: 100 }).notNull(),
    email: varchar("email", { length: 254 }).notNull(),
    phone: varchar("phone", { length: 16 }).notNull(),
    passwordHash: text("password_hash").notNull(),

    creditBalance: integer("credit_balance").default(0).notNull(),
    unlimitedUntil: timestamp("unlimited_until", { withTimezone: true }),

    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    emailUnique: uniqueIndex("users_email_unique").on(table.email),
    phoneUnique: uniqueIndex("users_phone_unique").on(table.phone),
  }),
);

export const userPasswordResets = pgTable(
  "user_password_resets",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),

    tokenHash: text("token_hash").notNull(),

    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),

    usedAt: timestamp("used_at", { withTimezone: true }),

    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    tokenHashUnique: uniqueIndex("user_password_resets_token_hash_unique").on(
      table.tokenHash,
    ),
    userIdIndex: index("user_password_resets_user_id_idx").on(table.userId),
    expiresAtIndex: index("user_password_resets_expires_at_idx").on(
      table.expiresAt,
    ),
  }),
);

export const admins = pgTable(
  "admins",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: varchar("email", { length: 254 }).notNull(),
    passwordHash: text("password_hash").notNull(),
    fullName: varchar("full_name", { length: 100 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    emailUnique: uniqueIndex("admins_email_unique").on(table.email),
  }),
);

export const payments = pgTable(
  "payments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),

    packageCode: varchar("package_code", { length: 30 }).notNull(),
    packageName: varchar("package_name", { length: 40 }).notNull(),

    // Store GH₵ as pesewas: GH₵200.00 becomes 20000.
    amountPesewas: integer("amount_pesewas").notNull(),
    credits: integer("credits").default(0).notNull(),
    accessDays: integer("access_days").default(0).notNull(),

    provider: varchar("provider", { length: 20 })
      .default("telecel")
      .notNull(),
    paymentReference: varchar("payment_reference", { length: 32 })
      .notNull()
      .unique(),

    status: varchar("status", { length: 24 })
      .default("awaiting_payment")
      .notNull(),

    senderName: varchar("sender_name", { length: 100 }),
    senderPhone: varchar("sender_phone", { length: 24 }),
    confirmationMessage: text("confirmation_message"),
    momoTransactionId: varchar("momo_transaction_id", { length: 100 }),

    // Optional screenshot. The admin-only API will serve this proof.
    proofMimeType: varchar("proof_mime_type", { length: 40 }),
    proofBase64: text("proof_base64"),

    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    reviewedBy: uuid("reviewed_by").references(() => admins.id, {
      onDelete: "set null",
    }),
    reviewNote: varchar("review_note", { length: 500 }),

    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    momoTransactionUnique: uniqueIndex(
      "payments_momo_transaction_unique",
    ).on(table.momoTransactionId),
    userIndex: index("payments_user_id_idx").on(table.userId),
    statusCreatedIndex: index("payments_status_created_idx").on(
      table.status,
      table.createdAt,
    ),
  }),
);

export const creditTransactions = pgTable(
  "credit_transactions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    paymentId: uuid("payment_id").references(() => payments.id, {
      onDelete: "set null",
    }),
    adminId: uuid("admin_id").references(() => admins.id, {
      onDelete: "set null",
    }),

    kind: varchar("kind", { length: 30 }).notNull(),
    amount: integer("amount").default(0).notNull(),
    balanceAfter: integer("balance_after").notNull(),
    unlimitedUntil: timestamp("unlimited_until", { withTimezone: true }),
    note: varchar("note", { length: 500 }),

    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    paymentUnique: uniqueIndex("credit_transactions_payment_unique").on(
      table.paymentId,
    ),
    userCreatedIndex: index("credit_transactions_user_created_idx").on(
      table.userId,
      table.createdAt,
    ),
  }),
);

export const predictions = pgTable(
  "predictions",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),

    // One screenshot prediction contains four match picks.
    matches: jsonb("matches").notNull(),

    // Normally 50 credits; 0 when the user has active Unlimited access.
    creditsCharged: integer("credits_charged").default(0).notNull(),

    method: varchar("method", { length: 40 })
      .default("odds_baseline_v1")
      .notNull(),

    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    userCreatedIndex: index("predictions_user_created_idx").on(
      table.userId,
      table.createdAt,
    ),
  }),
);

export const spinBottlePredictions = pgTable(
  "spin_bottle_predictions",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),

    outcome: varchar("outcome", { length: 4 }).notNull(),

    creditsCharged: integer("credits_charged")
      .notNull()
      .default(50),

    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    userCreatedIndex: index("spin_bottle_predictions_user_created_idx").on(
      table.userId,
      table.createdAt,
    ),
  }),
);

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    refreshTokenHash: text("refresh_token_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    refreshTokenUnique: uniqueIndex(
      "sessions_refresh_token_hash_unique",
    ).on(table.refreshTokenHash),
    userIdIndex: index("sessions_user_id_idx").on(table.userId),
    expiresAtIndex: index("sessions_expires_at_idx").on(table.expiresAt),
  }),
);

export const adminSessions = pgTable(
  "admin_sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    adminId: uuid("admin_id")
      .notNull()
      .references(() => admins.id, { onDelete: "cascade" }),
    refreshTokenHash: text("refresh_token_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    refreshTokenUnique: uniqueIndex(
      "admin_sessions_refresh_hash_unique",
    ).on(table.refreshTokenHash),
    adminIdIndex: index("admin_sessions_admin_id_idx").on(table.adminId),
  }),
);

export const adminPasswordResets = pgTable(
  "admin_password_resets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    adminId: uuid("admin_id")
      .notNull()
      .references(() => admins.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    tokenUnique: uniqueIndex(
      "admin_password_resets_token_hash_unique",
    ).on(table.tokenHash),
    adminIndex: index("admin_password_resets_admin_id_idx").on(table.adminId),
  }),
);

export const efootballRequests = pgTable(
  "efootball_requests",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),

    status: varchar("status", { length: 20 })
      .notNull()
      .default("pending"),

    creditsCharged: integer("credits_charged")
      .notNull()
      .default(10),

    bookingCode: text("booking_code"),
    kickoffAt: timestamp("kickoff_at", { withTimezone: true }),
    adminNote: text("admin_note"),

    reviewedBy: uuid("reviewed_by").references(() => admins.id, {
      onDelete: "set null",
    }),

    fulfilledAt: timestamp("fulfilled_at", { withTimezone: true }),

    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),

    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    userIdIndex: index("efootball_requests_user_id_idx").on(table.userId),
    statusIndex: index("efootball_requests_status_idx").on(table.status),
    createdAtIndex: index("efootball_requests_created_at_idx").on(
      table.createdAt,
    ),
  }),
);
