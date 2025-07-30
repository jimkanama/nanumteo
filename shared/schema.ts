import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, decimal, timestamp, boolean, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  carbonPoints: integer("carbon_points").default(0),
  totalCarbonSaved: decimal("total_carbon_saved", { precision: 10, scale: 2 }).default("0"),
  level: text("level").default("bronze"), // bronze, silver, gold, platinum
  createdAt: timestamp("created_at").defaultNow(),
});

export const materials = pgTable("materials", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  description: text("description"),
  category: text("category").notNull(), // 목재, 철근/철골, 벽돌/블록, 타일/석재, 보온재, 기타
  condition: text("condition").notNull(), // new, used, repair_needed
  weight: decimal("weight", { precision: 10, scale: 2 }).notNull(), // kg
  volume: decimal("volume", { precision: 10, scale: 2 }).notNull(), // m³
  images: jsonb("images").$type<string[]>().default([]),
  location: jsonb("location").$type<{ lat: number; lng: number; address: string }>().notNull(),
  carbonSavings: decimal("carbon_savings", { precision: 10, scale: 2 }).notNull(),
  points: integer("points").notNull(),
  status: text("status").default("available"), // available, reserved, completed
  userId: varchar("user_id").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const transportRequests = pgTable("transport_requests", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  materialId: varchar("material_id").references(() => materials.id).notNull(),
  requesterId: varchar("requester_id").references(() => users.id).notNull(),
  providerId: varchar("provider_id").references(() => users.id).notNull(),
  pickup: jsonb("pickup").$type<{ lat: number; lng: number; address: string }>().notNull(),
  delivery: jsonb("delivery").$type<{ lat: number; lng: number; address: string }>().notNull(),
  distance: decimal("distance", { precision: 10, scale: 2 }).notNull(), // km
  cost: decimal("cost", { precision: 10, scale: 2 }).notNull(),
  vehicleType: text("vehicle_type").notNull(), // small, medium, large
  status: text("status").default("pending"), // pending, assigned, in_transit, completed, cancelled
  driverId: varchar("driver_id"),
  estimatedDelivery: timestamp("estimated_delivery"),
  actualDelivery: timestamp("actual_delivery"),
  paymentIntentId: text("payment_intent_id"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const shopItems = pgTable("shop_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description"),
  category: text("category").notNull(), // voucher, eco_product, donation, education
  pointsCost: integer("points_cost").notNull(),
  image: text("image"),
  available: boolean("available").default(true),
  stock: integer("stock"),
});

export const pointTransactions = pgTable("point_transactions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  type: text("type").notNull(), // earned, spent
  amount: integer("amount").notNull(),
  source: text("source").notNull(), // material_share, shop_purchase, donation
  sourceId: varchar("source_id"), // material_id, shop_item_id, etc.
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const reviews = pgTable("reviews", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  materialId: varchar("material_id").references(() => materials.id).notNull(),
  reviewerId: varchar("reviewer_id").references(() => users.id).notNull(),
  rating: integer("rating").notNull(), // 1-5
  comment: text("comment"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  carbonPoints: true,
  totalCarbonSaved: true,
  level: true,
  createdAt: true,
});

export const insertMaterialSchema = createInsertSchema(materials).omit({
  id: true,
  status: true,
  createdAt: true,
});

export const insertTransportRequestSchema = createInsertSchema(transportRequests).omit({
  id: true,
  status: true,
  driverId: true,
  estimatedDelivery: true,
  actualDelivery: true,
  paymentIntentId: true,
  createdAt: true,
});

export const insertReviewSchema = createInsertSchema(reviews).omit({
  id: true,
  createdAt: true,
});

// Types
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertMaterial = z.infer<typeof insertMaterialSchema>;
export type Material = typeof materials.$inferSelect;
export type InsertTransportRequest = z.infer<typeof insertTransportRequestSchema>;
export type TransportRequest = typeof transportRequests.$inferSelect;
export type InsertReview = z.infer<typeof insertReviewSchema>;
export type Review = typeof reviews.$inferSelect;
export type ShopItem = typeof shopItems.$inferSelect;
export type PointTransaction = typeof pointTransactions.$inferSelect;

// Relations
import { relations } from "drizzle-orm";

export const usersRelations = relations(users, ({ many }) => ({
  materials: many(materials),
  transportRequestsAsRequester: many(transportRequests, { relationName: "requester" }),
  transportRequestsAsProvider: many(transportRequests, { relationName: "provider" }),
  pointTransactions: many(pointTransactions),
  reviews: many(reviews),
}));

export const materialsRelations = relations(materials, ({ one, many }) => ({
  user: one(users, {
    fields: [materials.userId],
    references: [users.id],
  }),
  transportRequests: many(transportRequests),
  reviews: many(reviews),
}));

export const transportRequestsRelations = relations(transportRequests, ({ one }) => ({
  material: one(materials, {
    fields: [transportRequests.materialId],
    references: [materials.id],
  }),
  requester: one(users, {
    fields: [transportRequests.requesterId],
    references: [users.id],
    relationName: "requester",
  }),
  provider: one(users, {
    fields: [transportRequests.providerId],
    references: [users.id],
    relationName: "provider",
  }),
}));

export const pointTransactionsRelations = relations(pointTransactions, ({ one }) => ({
  user: one(users, {
    fields: [pointTransactions.userId],
    references: [users.id],
  }),
}));

export const reviewsRelations = relations(reviews, ({ one }) => ({
  material: one(materials, {
    fields: [reviews.materialId],
    references: [materials.id],
  }),
  reviewer: one(users, {
    fields: [reviews.reviewerId],
    references: [users.id],
  }),
}));
