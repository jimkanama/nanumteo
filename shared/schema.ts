import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, decimal, timestamp, boolean, jsonb, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// User type enum for regular users and admin
export const userTypeEnum = pgEnum('user_type', ['user', 'admin']);
// Account type enum for individual and business
export const accountTypeEnum = pgEnum('account_type', ['individual', 'business']);

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  nickname: text("nickname").notNull().unique(),
  password: text("password").notNull(),
  phone: text("phone").notNull(),
  address: text("address").notNull(),
  location: jsonb("location").$type<{ lat: number; lng: number }>(),
  userType: userTypeEnum("user_type").notNull(), // user or admin
  accountType: accountTypeEnum("account_type").default('individual'), // individual or business
  businessNumber: text("business_number"), // 사업자등록번호 (사업자인 경우)
  businessName: text("business_name"), // 사업자명 (사업자인 경우)
  representativeName: text("representative_name"), // 대표자명 (사업자인 경우)
  carbonPoints: integer("carbon_points").default(0),
  totalCarbonSaved: decimal("total_carbon_saved", { precision: 10, scale: 2 }).default("0"),
  level: text("level").default("bronze"), // bronze, silver, gold, platinum
  isEmailVerified: boolean("is_email_verified").default(false),
  emailVerificationToken: text("email_verification_token"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const materials = pgTable("materials", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  materialName: text("material_name"), // 품명
  description: text("description"),
  category: text("category").notNull(), // 토목자재, 건축자재, 인테리어자재, 조경자재, 기타
  condition: text("condition").notNull(), // new, used, repair_needed
  specifications: text("specifications"), // 규격 (예: 가로*세로*높이, 사이즈 등)
  quantity: text("quantity").notNull(), // 수량 (개) - 텍스트와 숫자 모두 지원
  estimatedWeight: varchar("estimated_weight").notNull(), // 예상무게 (kg) - 문자열로 저장
  weight: varchar("weight").notNull(), // kg (기존 호환성 유지) - 문자열로 저장
  volume: varchar("volume").notNull(), // 수량(개) (기존 호환성 유지) - 문자열로 저장
  images: jsonb("images").$type<string[]>().default([]),
  location: jsonb("location").$type<{ lat: number; lng: number; address: string }>().notNull(),
  carbonSavings: decimal("carbon_savings", { precision: 10, scale: 2 }).notNull(),
  points: integer("points").notNull(),
  status: text("status").default("available"), // available, reserved, completed, shared
  userId: varchar("user_id").references(() => users.id).notNull(),
  aiAnalysis: jsonb("ai_analysis").$type<{
    materialType: string;
    conditionScore: number;
    recyclingPotential: number;
    recommendations: string[];
    environmentalImpact: {
      carbonSavings: number;
      wasteReduction: number;
    };
    suggestedUses: string[];
    analysisDate: string;
  }>(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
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
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const recyclingRecommendations = pgTable("recycling_recommendations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  materialIds: jsonb("material_ids").$type<string[]>().notNull(),
  recommendations: jsonb("recommendations").$type<{
    id: string;
    method: string;
    description: string;
    difficulty: "쉬움" | "보통" | "어려움";
    costEfficiency: number;
    environmentalBenefit: number;
    estimatedTime: string;
    requiredTools: string[];
    stepByStep: string[];
    potentialValue: {
      materials: string[];
      estimatedCost: number;
    };
  }[]>().notNull(),
  overallPlan: text("overall_plan"),
  totalEnvironmentalImpact: jsonb("total_environmental_impact").$type<{
    carbonSavings: number;
    wasteReduction: number;
    energySavings: number;
  }>(),
  economicBenefit: jsonb("economic_benefit").$type<{
    totalSavings: number;
    potentialRevenue: number;
  }>(),
  status: text("status").default("draft"), // draft, approved, in_progress, completed
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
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
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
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

// Material requests table for matching system
export const materialRequests = pgTable("material_requests", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  materialId: varchar("material_id").references(() => materials.id).notNull(),
  requesterId: varchar("requester_id").references(() => users.id).notNull(),
  providerId: varchar("provider_id").references(() => users.id).notNull(),
  message: text("message"), // Optional message from requester
  status: text("status").default("pending"), // pending, approved, rejected, completed
  requesterLocation: jsonb("requester_location").$type<{ lat: number; lng: number; address: string }>(),
  requestedQuantity: decimal("requested_quantity", { precision: 10, scale: 2 }), // 요청 수량
  agreedPickupDate: timestamp("agreed_pickup_date"),
  contactInfo: text("contact_info"), // 연락처 정보
  notes: text("notes"), // Provider's notes
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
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
  isEmailVerified: true,
  emailVerificationToken: true,
  createdAt: true,
  updatedAt: true,
});

// User registration schema
export const userRegistrationSchema = insertUserSchema.omit({
  name: true,
  username: true,
  userType: true,
}).extend({
  password: z.string()
    .min(8, "비밀번호는 8자 이상이어야 합니다")
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, "대문자, 소문자, 숫자를 포함해야 합니다"),
  confirmPassword: z.string().min(8, "비밀번호는 최소 8자 이상이어야 합니다."),
  address: z.string().optional(),
  location: z.object({
    lat: z.number(),
    lng: z.number(),
  }).optional(),
  accountType: z.enum(['individual', 'business']).default('individual'),
  businessNumber: z.string().optional(),
  businessName: z.string().optional(),
  representativeName: z.string().optional(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "비밀번호가 일치하지 않습니다.",
  path: ["confirmPassword"],
}).refine((data) => {
  // 사업자인 경우 사업자 정보 필수
  if (data.accountType === 'business') {
    return !!data.businessNumber && !!data.businessName && !!data.representativeName;
  }
  return true;
}, {
  message: "사업자 정보를 모두 입력해주세요.",
  path: ["businessNumber"],
});

// User login schema
export const userLoginSchema = z.object({
  email: z.string().email("올바른 이메일 주소를 입력해주세요."),
  password: z.string().min(1, "비밀번호를 입력해주세요."),
});

export const insertMaterialSchema = createInsertSchema(materials).omit({
  id: true,
  status: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  // Override quantity to ensure it's treated as string
  quantity: z.string().min(1, "수량을 입력해주세요"),
  estimatedWeight: z.string().min(1, "예상무게를 입력해주세요"),
});

export const insertTransportRequestSchema = createInsertSchema(transportRequests).omit({
  id: true,
  status: true,
  driverId: true,
  estimatedDelivery: true,
  actualDelivery: true,
  paymentIntentId: true,
  createdAt: true,
  updatedAt: true,
});

export const insertMaterialRequestSchema = createInsertSchema(materialRequests).omit({
  id: true,
  status: true,
  createdAt: true,
  updatedAt: true,
});

export const insertReviewSchema = createInsertSchema(reviews).omit({
  id: true,
  createdAt: true,
});

// Types
export type InsertUser = z.infer<typeof insertUserSchema>;
export type UserRegistration = z.infer<typeof userRegistrationSchema>;
export type UserLogin = z.infer<typeof userLoginSchema>;
export type User = typeof users.$inferSelect;
export type InsertMaterial = z.infer<typeof insertMaterialSchema>;
export type Material = typeof materials.$inferSelect;
export type InsertMaterialRequest = z.infer<typeof insertMaterialRequestSchema>;
export type MaterialRequest = typeof materialRequests.$inferSelect;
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
  materialRequestsAsRequester: many(materialRequests, { relationName: "requester" }),
  materialRequestsAsProvider: many(materialRequests, { relationName: "provider" }),
  transportRequestsAsRequester: many(transportRequests, { relationName: "requester" }),
  transportRequestsAsProvider: many(transportRequests, { relationName: "provider" }),
  pointTransactions: many(pointTransactions),
  reviews: many(reviews),
}));

export const materialRequestsRelations = relations(materialRequests, ({ one }) => ({
  material: one(materials, { fields: [materialRequests.materialId], references: [materials.id] }),
  requester: one(users, { fields: [materialRequests.requesterId], references: [users.id], relationName: "requester" }),
  provider: one(users, { fields: [materialRequests.providerId], references: [users.id], relationName: "provider" }),
}));

export const materialsRelations = relations(materials, ({ one, many }) => ({
  user: one(users, {
    fields: [materials.userId],
    references: [users.id],
  }),
  materialRequests: many(materialRequests),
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
