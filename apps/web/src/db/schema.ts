/**
 * Database schema (PostgreSQL, Drizzle ORM).
 *
 * - Money is stored as integer cents (`integer`), never as floats.
 * - Every business row belongs to a workspace (one self-employed person or
 *   business). Users join workspaces through `workspace_members` with a role,
 *   so a tax adviser can be invited later.
 * - The `user`, `session`, `account` and `verification` tables follow the
 *   Better Auth core schema.
 */
import {
  boolean,
  date,
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

const id = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());

/* ------------------------------------------------------------------ */
/* Better Auth                                                         */
/* ------------------------------------------------------------------ */

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [index("session_user_idx").on(t.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("account_user_idx").on(t.userId)],
);

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ------------------------------------------------------------------ */
/* Workspaces                                                          */
/* ------------------------------------------------------------------ */

export const taxRegion = pgEnum("tax_region", ["canarias", "peninsula"]);
export const memberRole = pgEnum("member_role", ["owner", "editor", "viewer"]);

export const workspaces = pgTable("workspaces", {
  id: id(),
  /** Fiscal identity printed on invoices. */
  name: text("name").notNull(),
  nif: text("nif").notNull().default(""),
  address: text("address").notNull().default(""),
  email: text("email").notNull().default(""),
  phone: text("phone").notNull().default(""),
  region: taxRegion("region").notNull().default("peninsula"),
  /** The shared, read-only workspace used by the demo edition. */
  isDemo: boolean("is_demo").notNull().default(false),
  ...timestamps,
});

export const workspaceMembers = pgTable(
  "workspace_members",
  {
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    role: memberRole("role").notNull().default("owner"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.workspaceId, t.userId] }), index("members_user_idx").on(t.userId)],
);

/* ------------------------------------------------------------------ */
/* Business data                                                       */
/* ------------------------------------------------------------------ */

export const clientKind = pgEnum("client_kind", ["company", "individual"]);

export const clients = pgTable(
  "clients",
  {
    id: id(),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    kind: clientKind("kind").notNull().default("company"),
    nif: text("nif").notNull().default(""),
    email: text("email").notNull().default(""),
    address: text("address").notNull().default(""),
    ...timestamps,
  },
  (t) => [index("clients_workspace_idx").on(t.workspaceId)],
);

export const invoiceStatus = pgEnum("invoice_status", [
  "draft",
  "issued",
  "partially_paid",
  "paid",
  "overdue",
  "void",
]);

export const invoices = pgTable(
  "invoices",
  {
    id: id(),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    clientId: text("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "restrict" }),
    /** Formatted number such as `0011-26`; empty while it is a draft. */
    number: text("number").notNull(),
    date: date("date", { mode: "string" }).notNull(),
    dueDate: date("due_date", { mode: "string" }),
    status: invoiceStatus("status").notNull().default("draft"),
    taxRateId: text("tax_rate_id").notNull(),
    irpfPercent: numeric("irpf_percent", { mode: "number" }).notNull().default(0),
    paymentMethod: text("payment_method").notNull().default(""),
    notes: text("notes"),
    ...timestamps,
  },
  (t) => [
    index("invoices_workspace_idx").on(t.workspaceId, t.date),
    uniqueIndex("invoices_number_unique").on(t.workspaceId, t.number),
  ],
);

export const invoiceLines = pgTable(
  "invoice_lines",
  {
    id: id(),
    invoiceId: text("invoice_id")
      .notNull()
      .references(() => invoices.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    description: text("description").notNull(),
    quantity: numeric("quantity", { mode: "number" }).notNull(),
    unitPrice: integer("unit_price").notNull(),
  },
  (t) => [index("invoice_lines_invoice_idx").on(t.invoiceId)],
);

export const payments = pgTable(
  "payments",
  {
    id: id(),
    invoiceId: text("invoice_id")
      .notNull()
      .references(() => invoices.id, { onDelete: "cascade" }),
    date: date("date", { mode: "string" }).notNull(),
    amount: integer("amount").notNull(),
    method: text("method").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("payments_invoice_idx").on(t.invoiceId)],
);

export const quoteStatus = pgEnum("quote_status", ["draft", "sent", "accepted", "rejected", "expired"]);

export const quotes = pgTable(
  "quotes",
  {
    id: id(),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    clientId: text("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "restrict" }),
    number: text("number").notNull(),
    date: date("date", { mode: "string" }).notNull(),
    validUntil: date("valid_until", { mode: "string" }).notNull(),
    status: quoteStatus("status").notNull().default("draft"),
    taxRateId: text("tax_rate_id").notNull(),
    irpfPercent: numeric("irpf_percent", { mode: "number" }).notNull().default(0),
    ...timestamps,
  },
  (t) => [index("quotes_workspace_idx").on(t.workspaceId, t.date)],
);

export const quoteLines = pgTable(
  "quote_lines",
  {
    id: id(),
    quoteId: text("quote_id")
      .notNull()
      .references(() => quotes.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    description: text("description").notNull(),
    quantity: numeric("quantity", { mode: "number" }).notNull(),
    unitPrice: integer("unit_price").notNull(),
  },
  (t) => [index("quote_lines_quote_idx").on(t.quoteId)],
);

export const recurrence = pgEnum("recurrence", ["monthly", "yearly"]);

export const expenses = pgTable(
  "expenses",
  {
    id: id(),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    date: date("date", { mode: "string" }).notNull(),
    supplier: text("supplier").notNull(),
    category: text("category").notNull(),
    base: integer("base").notNull(),
    tax: integer("tax").notNull().default(0),
    deductible: boolean("deductible").notNull().default(true),
    missingReceipt: boolean("missing_receipt").notNull().default(false),
    recurring: recurrence("recurring"),
    ...timestamps,
  },
  (t) => [index("expenses_workspace_idx").on(t.workspaceId, t.date)],
);
