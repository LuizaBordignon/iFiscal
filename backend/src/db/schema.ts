import {pgEnum, pgTable, unique, integer, uuid, text, timestamp, jsonb} from "drizzle-orm/pg-core";

export const statusEnum = pgEnum("nfse_status",["PENDING", "PROCESSING", "AUTHORIZED", "REJECTED", "FAILED"]);
export const attemptEnum = pgEnum("attempt_type", ["EMISSION", "WEBHOOK"]);
export const attemptStatusEnum = pgEnum("attempt_status", ["SUCCESS", "TRANSIENT_ERROR", "PERMANENT_ERROR"]);

export const tenants = pgTable('tenants',{
    id: uuid().defaultRandom().primaryKey(),
    name: text().notNull(),
    apiKey: text("api_key").notNull().unique(),
    webhookUrl: text("webhook_url").notNull(),
    webhookSecret: text("webhook_secret").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull()
})

export const nfseDocuments = pgTable('nfse_documents',{
    id: uuid().defaultRandom().primaryKey(),
    tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
    idempotencyKey: text("idempotency_key").notNull(),
    payloadHash: text("payload_hash").notNull(),
    payload: jsonb().notNull(),
    status: statusEnum().default("PENDING"),
    nfseNumber: text("nfse_number"),
    errorReason: text("error_reason"),
    createdAt: timestamp().defaultNow().notNull()
}, (table) => [ 
    unique("unique_tenant_idempotency").on(table.tenantId,table.idempotencyKey),
]);

export const nfseAttempts = pgTable('nfse_attempts',{
    id: uuid().defaultRandom().primaryKey(),
    nfseId: uuid("nfse_id").notNull().references(() => nfseDocuments.id),
    type: attemptEnum(),
    attemptNumber: integer("attempt_number").notNull(),
    status: attemptStatusEnum(),
    details: text(),
    createdAt: timestamp("created_at").defaultNow().notNull()
})