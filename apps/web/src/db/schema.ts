/**
 * Database schema (MySQL 8, Drizzle ORM).
 *
 * - Money is stored as integer cents (`int`), never as floats.
 * - Every business row belongs to a workspace (one self-employed person or
 *   business). Users join workspaces through `workspace_members` with a role,
 *   so a tax adviser can be invited later.
 * - The `user`, `session`, `account` and `verification` tables follow the
 *   Better Auth core schema.
 */
import {
  boolean,
  customType,
  date,
  decimal,
  index,
  int,
  json,
  mediumtext,
  mysqlEnum,
  mysqlTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";

/** Ids are UUIDs (ours) or Better Auth ids (32 chars); 64 leaves room. */
const idColumn = (name: string) => varchar(name, { length: 64 });

const timestamps = {
  createdAt: timestamp("created_at", { fsp: 3 }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { fsp: 3 })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

const id = () =>
  idColumn("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());

/* ------------------------------------------------------------------ */
/* Better Auth                                                         */
/* ------------------------------------------------------------------ */

export const user = mysqlTable("user", {
  id: idColumn("id").primaryKey(),
  name: text("name").notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  /** Asks for a code sent by email after the password. */
  twoFactorEnabled: boolean("two_factor_enabled").notNull().default(false),
  createdAt: timestamp("created_at", { fsp: 3 }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { fsp: 3 }).notNull().defaultNow(),
});

export const session = mysqlTable(
  "session",
  {
    id: idColumn("id").primaryKey(),
    expiresAt: timestamp("expires_at", { fsp: 3 }).notNull(),
    token: varchar("token", { length: 255 }).notNull().unique(),
    createdAt: timestamp("created_at", { fsp: 3 }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { fsp: 3 }).notNull().defaultNow(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: idColumn("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [index("session_user_idx").on(t.userId)],
);

export const account = mysqlTable(
  "account",
  {
    id: idColumn("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: idColumn("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { fsp: 3 }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { fsp: 3 }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { fsp: 3 }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { fsp: 3 }).notNull().defaultNow(),
  },
  (t) => [index("account_user_idx").on(t.userId)],
);

export const verification = mysqlTable("verification", {
  id: idColumn("id").primaryKey(),
  identifier: varchar("identifier", { length: 255 }).notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { fsp: 3 }).notNull(),
  createdAt: timestamp("created_at", { fsp: 3 }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { fsp: 3 }).notNull().defaultNow(),
});

/**
 * Required by Better Auth's two-factor plugin, which reads it on every sign-in
 * with a second step. Only authenticator apps write to it, and they are off:
 * with codes by email it stays empty.
 */
export const twoFactor = mysqlTable(
  "two_factor",
  {
    id: idColumn("id").primaryKey(),
    secret: text("secret").notNull(),
    backupCodes: text("backup_codes").notNull(),
    userId: idColumn("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    verified: boolean("verified").default(true),
    failedVerificationCount: int("failed_verification_count").default(0),
    lockedUntil: timestamp("locked_until", { fsp: 3 }),
  },
  (t) => [index("two_factor_user_idx").on(t.userId)],
);

/** Who accepted which version of the terms, and when. Rows are never changed. */
export const legalAcceptances = mysqlTable(
  "legal_acceptances",
  {
    userId: idColumn("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    version: varchar("version", { length: 32 }).notNull(),
    acceptedAt: timestamp("accepted_at", { fsp: 3 }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.version] })],
);

/* ------------------------------------------------------------------ */
/* Workspaces                                                          */
/* ------------------------------------------------------------------ */

export const workspaces = mysqlTable("workspaces", {
  id: id(),
  /** Fiscal identity printed on invoices. */
  name: text("name").notNull(),
  nif: varchar("nif", { length: 255 }).notNull().default(""),
  address: varchar("address", { length: 255 }).notNull().default(""),
  email: varchar("email", { length: 255 }).notNull().default(""),
  phone: varchar("phone", { length: 255 }).notNull().default(""),
  region: mysqlEnum("region", ["canarias", "peninsula"]).notNull().default("peninsula"),
  /**
   * First number to use here (`0012-26`), for people who already issued
   * invoices elsewhere that year. NULL: the series starts at 0001.
   */
  firstInvoiceNumber: varchar("first_invoice_number", { length: 32 }),
  /** The shared, read-only workspace used by the demo edition. */
  isDemo: boolean("is_demo").notNull().default(false),
  /**
   * Payment reminders to clients (Pro). Only invoices due on or after
   * `remindersSince` get them, so turning them on never writes about old ones.
   */
  remindersSince: date("reminders_since", { mode: "string" }),
  reminderDaysBefore: int("reminder_days_before").notNull().default(3),
  reminderDaysAfter: int("reminder_days_after").notNull().default(7),
  ...timestamps,
});

export const workspaceMembers = mysqlTable(
  "workspace_members",
  {
    workspaceId: idColumn("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    userId: idColumn("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    role: mysqlEnum("role", ["owner", "editor", "viewer"]).notNull().default("owner"),
    createdAt: timestamp("created_at", { fsp: 3 }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.workspaceId, t.userId] }), index("members_user_idx").on(t.userId)],
);

/**
 * Invitations to join a workspace (Pro): sent by its owner to an email, accepted
 * by whoever signs in with that same email. Only the hash of the link is stored.
 */
export const workspaceInvitations = mysqlTable(
  "workspace_invitations",
  {
    id: id(),
    workspaceId: idColumn("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    email: varchar("email", { length: 255 }).notNull(),
    role: mysqlEnum("role", ["editor", "viewer"]).notNull(),
    tokenHash: varchar("token_hash", { length: 64 }).notNull().unique(),
    expiresAt: timestamp("expires_at", { fsp: 3 }).notNull(),
    createdAt: timestamp("created_at", { fsp: 3 }).notNull().defaultNow(),
  },
  (t) => [index("invitations_workspace_idx").on(t.workspaceId)],
);

/**
 * Keys that let an AI agent act for a person in a workspace (see `lib/agents`).
 * Only the hash is stored, so a copy of the database cannot be used to connect.
 * Revoking a key deletes its row.
 */
export const agentTokens = mysqlTable(
  "agent_tokens",
  {
    id: id(),
    workspaceId: idColumn("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    userId: idColumn("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** Chosen by the person, to tell their keys apart. */
    name: varchar("name", { length: 80 }).notNull(),
    /** SHA-256 of the key, in hexadecimal. */
    tokenHash: varchar("token_hash", { length: 64 }).notNull().unique(),
    /** Last characters of the key, shown in the list. */
    hint: varchar("hint", { length: 8 }).notNull(),
    scope: mysqlEnum("scope", ["read", "write"]).notNull(),
    expiresAt: timestamp("expires_at", { fsp: 3 }).notNull(),
    lastUsedAt: timestamp("last_used_at", { fsp: 3 }),
    createdAt: timestamp("created_at", { fsp: 3 }).notNull().defaultNow(),
  },
  (t) => [index("agent_tokens_user_idx").on(t.userId, t.workspaceId), index("agent_tokens_workspace_idx").on(t.workspaceId)],
);

/**
 * Hosted edition only: the Stripe subscription of each workspace. Stripe is the
 * source of truth; this row is a copy kept up to date by `lib/billing/sync`.
 * The row is created with just the customer, before the first checkout.
 */
export const subscriptions = mysqlTable("subscriptions", {
  workspaceId: idColumn("workspace_id")
    .primaryKey()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  stripeCustomerId: varchar("stripe_customer_id", { length: 255 }).notNull().unique(),
  /** NULL until the first checkout is completed. */
  stripeSubscriptionId: varchar("stripe_subscription_id", { length: 255 }).unique(),
  planId: mysqlEnum("plan_id", ["autonomo", "pro", "gestoria"]),
  cycle: mysqlEnum("cycle", ["month", "year"]),
  /** Stripe status as is: trialing, active, past_due, canceled, unpaid… */
  status: varchar("status", { length: 32 }),
  trialEndsAt: timestamp("trial_ends_at", { fsp: 3 }),
  currentPeriodEnd: timestamp("current_period_end", { fsp: 3 }),
  cancelAtPeriodEnd: boolean("cancel_at_period_end").notNull().default(false),
  /** Current discount: a percentage or a fixed amount. All NULL when there is none. */
  discountPercent: decimal("discount_percent", { precision: 5, scale: 2, mode: "number" }),
  discountCents: int("discount_cents"),
  discountDuration: mysqlEnum("discount_duration", ["once", "repeating", "forever"]),
  discountEndsAt: timestamp("discount_ends_at", { fsp: 3 }),
  /** Discount code used when subscribing. */
  promoCode: varchar("promo_code", { length: 64 }),
  ...timestamps,
});

/**
 * Hosted edition only: workspaces with everything included for free, because an
 * administrator gave it to them. Apart from `subscriptions`, which copies Stripe.
 */
export const premiumGrants = mysqlTable("premium_grants", {
  workspaceId: idColumn("workspace_id")
    .primaryKey()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  /** First instant without access; NULL when it does not end. */
  endsAt: timestamp("ends_at", { fsp: 3 }),
  ...timestamps,
});

/* ------------------------------------------------------------------ */
/* Telemetry (see lib/telemetry)                                       */
/* ------------------------------------------------------------------ */

/** Values of this installation itself, such as its random telemetry id. */
export const appMeta = mysqlTable("app_meta", {
  name: varchar("name", { length: 64 }).primaryKey(),
  value: varchar("value", { length: 255 }).notNull(),
});

/**
 * Hosted edition only: self-hosted installations that sent the anonymous daily
 * ping. It holds what the ping contains and nothing else: never an IP address.
 */
export const installations = mysqlTable(
  "installations",
  {
    id: idColumn("id").primaryKey(),
    version: varchar("version", { length: 32 }).notNull(),
    invoicesRange: varchar("invoices_range", { length: 16 }).notNull(),
    clientsRange: varchar("clients_range", { length: 16 }).notNull(),
    firstSeenAt: timestamp("first_seen_at", { fsp: 3 }).notNull().defaultNow(),
    lastSeenAt: timestamp("last_seen_at", { fsp: 3 }).notNull().defaultNow(),
  },
  (t) => [index("installations_last_seen_idx").on(t.lastSeenAt)],
);

/**
 * Design of the PDFs, one row per workspace that customised it. Apart from
 * `workspaces` because the logo is large and only the PDFs need it.
 */
export const documentTemplates = mysqlTable("document_templates", {
  workspaceId: idColumn("workspace_id")
    .primaryKey()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  /** PNG or JPEG as a data URL. */
  logo: mediumtext("logo"),
  /** `DocumentTemplate` (lib/pdf/template); always read through `parseTemplate`. */
  invoice: json("invoice").notNull(),
  quote: json("quote").notNull(),
  ...timestamps,
});

/* ------------------------------------------------------------------ */
/* Business data                                                       */
/* ------------------------------------------------------------------ */

export const clients = mysqlTable(
  "clients",
  {
    id: id(),
    workspaceId: idColumn("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    kind: mysqlEnum("kind", ["company", "individual"]).notNull().default("company"),
    nif: varchar("nif", { length: 255 }).notNull().default(""),
    email: varchar("email", { length: 255 }).notNull().default(""),
    address: varchar("address", { length: 255 }).notNull().default(""),
    ...timestamps,
  },
  (t) => [index("clients_workspace_idx").on(t.workspaceId)],
);

export const invoices = mysqlTable(
  "invoices",
  {
    id: id(),
    workspaceId: idColumn("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    clientId: idColumn("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "restrict" }),
    /**
     * Formatted number such as `0011-26`, assigned when the invoice is issued.
     * NULL while it is a draft (the unique index allows several NULLs), so
     * drafts never consume a number of the legal sequence.
     */
    number: varchar("number", { length: 32 }),
    date: date("date", { mode: "string" }).notNull(),
    dueDate: date("due_date", { mode: "string" }),
    status: mysqlEnum("status", [
  "draft",
  "issued",
  "partially_paid",
  "paid",
  "overdue",
  "void",
]).notNull().default("draft"),
    taxRateId: varchar("tax_rate_id", { length: 64 }).notNull(),
    irpfPercent: decimal("irpf_percent", { precision: 5, scale: 2, mode: "number" }).notNull().default(0),
    paymentMethod: varchar("payment_method", { length: 255 }).notNull().default(""),
    notes: text("notes"),
    ...timestamps,
  },
  (t) => [
    index("invoices_workspace_idx").on(t.workspaceId, t.date),
    uniqueIndex("invoices_number_unique").on(t.workspaceId, t.number),
  ],
);

export const invoiceLines = mysqlTable(
  "invoice_lines",
  {
    id: id(),
    invoiceId: idColumn("invoice_id")
      .notNull()
      .references(() => invoices.id, { onDelete: "cascade" }),
    position: int("position").notNull(),
    description: text("description").notNull(),
    quantity: decimal("quantity", { precision: 12, scale: 3, mode: "number" }).notNull(),
    unitPrice: int("unit_price").notNull(),
  },
  (t) => [index("invoice_lines_invoice_idx").on(t.invoiceId)],
);

export const payments = mysqlTable(
  "payments",
  {
    id: id(),
    invoiceId: idColumn("invoice_id")
      .notNull()
      .references(() => invoices.id, { onDelete: "cascade" }),
    date: date("date", { mode: "string" }).notNull(),
    amount: int("amount").notNull(),
    method: varchar("method", { length: 255 }).notNull().default(""),
    createdAt: timestamp("created_at", { fsp: 3 }).notNull().defaultNow(),
  },
  (t) => [index("payments_invoice_idx").on(t.invoiceId)],
);

export const quotes = mysqlTable(
  "quotes",
  {
    id: id(),
    workspaceId: idColumn("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    clientId: idColumn("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "restrict" }),
    number: varchar("number", { length: 32 }).notNull(),
    date: date("date", { mode: "string" }).notNull(),
    validUntil: date("valid_until", { mode: "string" }).notNull(),
    /** Invoice created from this quote; set once, so a quote converts only once. */
    convertedInvoiceId: idColumn("converted_invoice_id"),
    status: mysqlEnum("status", ["draft", "sent", "accepted", "rejected", "expired"]).notNull().default("draft"),
    taxRateId: varchar("tax_rate_id", { length: 64 }).notNull(),
    irpfPercent: decimal("irpf_percent", { precision: 5, scale: 2, mode: "number" }).notNull().default(0),
    /** Set when the client accepted or rejected it in the portal: when, with which email and what they said. */
    respondedAt: timestamp("responded_at", { fsp: 3 }),
    respondedBy: varchar("responded_by", { length: 255 }),
    clientComment: text("client_comment"),
    ...timestamps,
  },
  (t) => [index("quotes_workspace_idx").on(t.workspaceId, t.date)],
);

export const quoteLines = mysqlTable(
  "quote_lines",
  {
    id: id(),
    quoteId: idColumn("quote_id")
      .notNull()
      .references(() => quotes.id, { onDelete: "cascade" }),
    position: int("position").notNull(),
    description: text("description").notNull(),
    quantity: decimal("quantity", { precision: 12, scale: 3, mode: "number" }).notNull(),
    unitPrice: int("unit_price").notNull(),
  },
  (t) => [index("quote_lines_quote_idx").on(t.quoteId)],
);

export const expenses = mysqlTable(
  "expenses",
  {
    id: id(),
    workspaceId: idColumn("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    date: date("date", { mode: "string" }).notNull(),
    supplier: text("supplier").notNull(),
    category: text("category").notNull(),
    base: int("base").notNull(),
    tax: int("tax").notNull().default(0),
    deductible: boolean("deductible").notNull().default(true),
    missingReceipt: boolean("missing_receipt").notNull().default(false),
    recurring: mysqlEnum("recurring", ["monthly", "yearly"]),
    ...timestamps,
  },
  (t) => [index("expenses_workspace_idx").on(t.workspaceId, t.date)],
);

/* ------------------------------------------------------------------ */
/* Client portal (see lib/portal)                                      */
/* ------------------------------------------------------------------ */

/**
 * Links that let a client into the portal: sent with an invoice, copied by the
 * freelancer or asked for on the access page. They can be opened more than
 * once until they expire, because mail scanners open links before people do.
 * Only the hash is stored.
 */
export const portalLinks = mysqlTable(
  "portal_links",
  {
    id: id(),
    workspaceId: idColumn("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    clientId: idColumn("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "cascade" }),
    tokenHash: varchar("token_hash", { length: 64 }).notNull().unique(),
    expiresAt: timestamp("expires_at", { fsp: 3 }).notNull(),
    createdAt: timestamp("created_at", { fsp: 3 }).notNull().defaultNow(),
  },
  (t) => [index("portal_links_client_idx").on(t.clientId, t.createdAt)],
);

/** A client signed in to the portal, in one browser. Only the hash of the cookie is stored. */
export const portalSessions = mysqlTable(
  "portal_sessions",
  {
    id: id(),
    workspaceId: idColumn("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    clientId: idColumn("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "cascade" }),
    tokenHash: varchar("token_hash", { length: 64 }).notNull().unique(),
    expiresAt: timestamp("expires_at", { fsp: 3 }).notNull(),
    createdAt: timestamp("created_at", { fsp: 3 }).notNull().defaultNow(),
  },
  (t) => [index("portal_sessions_client_idx").on(t.clientId)],
);

/* ------------------------------------------------------------------ */
/* Recurring invoices and reminders (see lib/jobs)                     */
/* ------------------------------------------------------------------ */

/** An invoice that is made again every month, quarter or year. */
export const recurringInvoices = mysqlTable(
  "recurring_invoices",
  {
    id: id(),
    workspaceId: idColumn("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    clientId: idColumn("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "cascade" }),
    /** `InvoiceLine[]`, amounts in cents. */
    lines: json("lines").notNull(),
    taxRateId: varchar("tax_rate_id", { length: 64 }).notNull(),
    irpfPercent: decimal("irpf_percent", { precision: 5, scale: 2, mode: "number" }).notNull().default(0),
    paymentMethod: varchar("payment_method", { length: 255 }).notNull().default(""),
    notes: text("notes"),
    /** Days from the invoice date to its due date; NULL: no due date. */
    dueDays: int("due_days"),
    frequency: mysqlEnum("frequency", ["monthly", "quarterly", "yearly"]).notNull(),
    /** Day of the month it is made on; 31 means the last day in shorter months. */
    dayOfMonth: int("day_of_month").notNull(),
    nextDate: date("next_date", { mode: "string" }).notNull(),
    /** Last date it can be made on; NULL: until it is stopped. */
    endDate: date("end_date", { mode: "string" }),
    /** draft: left to review; issue: issued; send: issued and emailed to the client. */
    mode: mysqlEnum("mode", ["draft", "issue", "send"]).notNull().default("draft"),
    active: boolean("active").notNull().default(true),
    lastInvoiceId: idColumn("last_invoice_id"),
    /** Why the last attempt failed, shown to the person. */
    lastError: varchar("last_error", { length: 255 }),
    ...timestamps,
  },
  (t) => [index("recurring_due_idx").on(t.active, t.nextDate), index("recurring_workspace_idx").on(t.workspaceId)],
);

/** Reminders already sent, so each invoice gets each one once. */
export const invoiceReminders = mysqlTable(
  "invoice_reminders",
  {
    invoiceId: idColumn("invoice_id")
      .notNull()
      .references(() => invoices.id, { onDelete: "cascade" }),
    kind: mysqlEnum("kind", ["before", "after"]).notNull(),
    sentAt: timestamp("sent_at", { fsp: 3 }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.invoiceId, t.kind] })],
);

/* ------------------------------------------------------------------ */
/* Receipts of expenses (see lib/receipts)                              */
/* ------------------------------------------------------------------ */

/** Binary up to 16 MB, read and written as a Buffer. */
const mediumBlob = customType<{ data: Buffer; driverData: Buffer }>({ dataType: () => "mediumblob" });

/**
 * The photo or PDF of an expense's receipt (Pro). It is saved when uploaded,
 * before the expense exists; uploads never attached to an expense are deleted
 * after a day by the jobs.
 */
export const expenseReceipts = mysqlTable(
  "expense_receipts",
  {
    id: id(),
    workspaceId: idColumn("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    expenseId: idColumn("expense_id").references(() => expenses.id, { onDelete: "cascade" }),
    filename: varchar("filename", { length: 255 }).notNull(),
    mimeType: varchar("mime_type", { length: 64 }).notNull(),
    size: int("size").notNull(),
    data: mediumBlob("data").notNull(),
    /** Set when it was read automatically: counts towards the monthly limit. */
    readAt: timestamp("read_at", { fsp: 3 }),
    createdAt: timestamp("created_at", { fsp: 3 }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("receipts_expense_unique").on(t.expenseId), index("receipts_workspace_idx").on(t.workspaceId, t.createdAt)],
);

/* ------------------------------------------------------------------ */
/* Contracts (see lib/contracts)                                       */
/* ------------------------------------------------------------------ */

/** A workspace's own contract templates. The built-in ones live in the code. */
export const contractTemplates = mysqlTable(
  "contract_templates",
  {
    id: id(),
    workspaceId: idColumn("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 120 }).notNull(),
    heading: varchar("heading", { length: 200 }).notNull(),
    body: mediumtext("body").notNull(),
    ...timestamps,
  },
  (t) => [index("contract_templates_workspace_idx").on(t.workspaceId)],
);

/**
 * A contract with a client. It keeps its own copy of the text and of every
 * field value, so later changes to the template or the client do not alter it.
 */
export const contracts = mysqlTable(
  "contracts",
  {
    id: id(),
    workspaceId: idColumn("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    clientId: idColumn("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "restrict" }),
    /** Name of the template it was made from, for lists. */
    templateName: varchar("template_name", { length: 120 }).notNull(),
    heading: varchar("heading", { length: 200 }).notNull(),
    body: mediumtext("body").notNull(),
    /** `ContractValues` (lib/contracts/fields): value of each field, by key. */
    fieldValues: json("field_values").notNull(),
    date: date("date", { mode: "string" }).notNull(),
    status: mysqlEnum("status", ["draft", "sent", "signed"]).notNull().default("draft"),
    sentAt: timestamp("sent_at", { fsp: 3 }),
    signedAt: timestamp("signed_at", { fsp: 3 }),
    ...timestamps,
  },
  (t) => [index("contracts_workspace_idx").on(t.workspaceId, t.date)],
);

/** The signed copy of a contract, when the person uploads it. */
export const contractFiles = mysqlTable("contract_files", {
  contractId: idColumn("contract_id")
    .primaryKey()
    .references(() => contracts.id, { onDelete: "cascade" }),
  workspaceId: idColumn("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  filename: varchar("filename", { length: 255 }).notNull(),
  mimeType: varchar("mime_type", { length: 64 }).notNull(),
  size: int("size").notNull(),
  data: mediumBlob("data").notNull(),
  createdAt: timestamp("created_at", { fsp: 3 }).notNull().defaultNow(),
});
