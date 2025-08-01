import {
  type User,
  type UserRegistration,
  type UserLogin,
  type Material,
  type InsertMaterial,
  type MaterialRequest,
  type InsertMaterialRequest,
  type TransportRequest,
  type InsertTransportRequest,
  type ShopItem,
  type PointTransaction,
  type Review,
  type InsertReview,
  users, 
  materials, 
  materialRequests,
  transportRequests, 
  shopItems, 
  pointTransactions, 
  reviews
} from "@shared/schema";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { db } from "./db";
import { eq, desc, sql, and, inArray, gte, lte, or, ilike, asc, ne } from "drizzle-orm";

export interface MaterialFilters {
  category?: string;
  location?: string;
  radius?: number;
  condition?: string[];
  minQuantity?: number;
  maxQuantity?: number;
  dateRange?: string;
  sortBy?: string;
}

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getAllUsers(): Promise<User[]>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByNickname(nickname: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByPhone(phone: string): Promise<User | undefined>;
  createUser(user: UserRegistration): Promise<User>;
  updateUser(id: string, updates: Partial<User>): Promise<User | undefined>;
  validateLogin(email: string, password: string): Promise<User | null>;

  // Material methods
  getMaterials(filters?: MaterialFilters): Promise<Material[]>;
  getAllMaterials(): Promise<Material[]>;
  getMaterial(id: string): Promise<Material | undefined>;
  getMaterialsByUser(userId: string): Promise<Material[]>;
  createMaterial(material: InsertMaterial): Promise<Material>;
  updateMaterial(id: string, updates: Partial<InsertMaterial>): Promise<Material | undefined>;
  deleteMaterial(id: string): Promise<boolean>;

  // Material Request methods
  createMaterialRequest(request: InsertMaterialRequest): Promise<MaterialRequest>;
  getMaterialRequest(id: string): Promise<MaterialRequest | undefined>;
  getMaterialRequestsByRequester(requesterId: string): Promise<MaterialRequest[]>;
  getMaterialRequestsByProvider(providerId: string): Promise<MaterialRequest[]>;
  updateMaterialRequestStatus(id: string, status: string, notes?: string): Promise<MaterialRequest | undefined>;
  getMaterialRequestsByMaterial(materialId: string): Promise<MaterialRequest[]>;

  // Transport methods
  getTransportRequest(id: string): Promise<TransportRequest | undefined>;
  getTransportsByUser(userId: string): Promise<TransportRequest[]>;
  createTransportRequest(transport: InsertTransportRequest): Promise<TransportRequest>;
  updateTransportPayment(id: string, paymentIntentId: string): Promise<void>;
  updateTransportStatus(id: string, status: string): Promise<void>;

  // Shop methods
  getShopItems(category?: string): Promise<ShopItem[]>;
  getAllShopItems(): Promise<ShopItem[]>;
  getShopItem(id: string): Promise<ShopItem | undefined>;
  createShopItem(shopItem: Omit<ShopItem, 'id'>): Promise<ShopItem>;
  updateShopItem(id: string, updates: Partial<ShopItem>): Promise<ShopItem | undefined>;
  deleteShopItem(id: string): Promise<boolean>;
  updateShopItemStock(id: string, stock: number): Promise<void>;

  // Point transaction methods
  createPointTransaction(transaction: Omit<PointTransaction, 'id' | 'createdAt'>): Promise<PointTransaction>;
  getUserPointTransactions(userId: string): Promise<PointTransaction[]>;

  // Review methods
  createReview(review: InsertReview): Promise<Review>;
  getMaterialReviews(materialId: string): Promise<Review[]>;

  // Stats methods
  getStats(): Promise<{
    totalMaterials: number;
    carbonReduced: number;
    activeUsers: number;
    savedCost: number;
  }>;
}

export class DatabaseStorage implements IStorage {
  constructor() {
    this.initializeAdminAccount();
  }

  private async initializeAdminAccount() {
    try {
      // Check if admin already exists
      const existingAdmin = await this.getUserByEmail('admin@naneumteo.com');
      if (existingAdmin) return;

      console.log('Creating admin account...');
      
      // Create admin account with email: admin@naneumteo.com, Password: 1234
      const adminPassword = await bcrypt.hash("1234", 12);
      
      await db.insert(users).values({
        username: "admin",
        name: "관리자",
        email: "admin@naneumteo.com", 
        nickname: "admin",
        password: adminPassword,
        phone: "010-0000-0000",
        address: "나눔터 본사",
        userType: "admin",
        location: { lat: 37.5665, lng: 126.9780 },
        carbonPoints: 0,
        totalCarbonSaved: "0.00",
        level: "admin"
      });

      console.log('Admin account created successfully: admin@naneumteo.com / 1234');
      
      // Initialize sample shop items
      const sampleShopItems = [
        {
          name: "스타벅스 상품권 1만원",
          description: "전국 스타벅스 매장에서 사용 가능",
          category: "voucher",
          pointsCost: 500,
          image: "https://images.unsplash.com/photo-1607472586893-edb57bdc0e39?ixlib=rb-4.0.3&w=400&h=200&fit=crop",
          available: true,
          stock: 100,
        },
        {
          name: "친환경 대나무 칫솔 세트",
          description: "생분해 가능한 대나무 칫솔 4개 세트",
          category: "eco_product",
          pointsCost: 300,
          image: "https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?ixlib=rb-4.0.3&w=400&h=200&fit=crop",
          available: true,
          stock: 50,
        },
        {
          name: "나무 한 그루 심기 기부",
          description: "산림청과 함께하는 탄소중립 숲 조성",
          category: "donation",
          pointsCost: 200,
          image: "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?ixlib=rb-4.0.3&w=400&h=200&fit=crop",
          available: true,
          stock: null,
        },
        {
          name: "지속가능한 건설 교육과정",
          description: "온라인 수료증 제공 (4시간)",
          category: "education",
          pointsCost: 400,
          image: "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?ixlib=rb-4.0.3&w=400&h=200&fit=crop",
          available: true,
          stock: null,
        },
      ];

      await db.insert(shopItems).values(sampleShopItems);
    } catch (error) {
      console.error('Error creating admin account:', error);
    }
  }

  // User methods
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users).orderBy(desc(users.createdAt));
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async getUserByNickname(nickname: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.nickname, nickname));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async getUserByPhone(phone: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.phone, phone));
    return user || undefined;
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User | undefined> {
    const [user] = await db.update(users)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  async createUser(userData: UserRegistration & { name?: string; username?: string }): Promise<User> {
    // Hash password
    const hashedPassword = await bcrypt.hash(userData.password, 12);
    
    // Generate email verification token
    const emailVerificationToken = crypto.randomBytes(32).toString('hex');
    
    const userToInsert = {
      username: userData.username || userData.nickname,
      name: userData.name || userData.nickname,
      email: userData.email,
      nickname: userData.nickname,
      password: hashedPassword,
      phone: userData.phone,
      address: userData.address,
      location: userData.location,
      userType: userData.userType,
      emailVerificationToken,
    };

    const [newUser] = await db.insert(users).values(userToInsert).returning();
    return newUser;
  }

  async validateLogin(email: string, password: string): Promise<User | null> {
    const user = await this.getUserByEmail(email);
    if (!user) return null;
    
    const isValid = await bcrypt.compare(password, user.password);
    return isValid ? user : null;
  }

  // Material methods
  async getMaterials(filters?: any): Promise<Material[]> {
    const conditions = [];
    
    // 기본적으로 나눔완료된 자재는 제외 (명시적으로 포함 요청시 제외)
    if (!filters?.includeShared) {
      conditions.push(ne(materials.status, "shared"));
    }
    
    // Handle search query
    if (filters?.q) {
      conditions.push(
        or(
          ilike(materials.title, `%${filters.q}%`),
          ilike(materials.description, `%${filters.q}%`),
          ilike(materials.category, `%${filters.q}%`)
        )
      );
    }
    
    // Apply category filter
    if (filters?.category && filters.category !== 'all') {
      conditions.push(eq(materials.category, filters.category));
    }
    
    // Apply condition filter (single condition, not array)
    if (filters?.condition) {
      conditions.push(eq(materials.condition, filters.condition));
    }

    // Location filter (simple address search)
    if (filters?.location) {
      conditions.push(
        sql`${materials.location}->>'address' ILIKE ${'%' + filters.location + '%'}`
      );
    }
    
    // Apply quantity filters
    if (filters?.minQuantity) {
      conditions.push(gte(sql`CAST(${materials.volume} AS INTEGER)`, parseInt(filters.minQuantity)));
    }
    if (filters?.maxQuantity) {
      conditions.push(lte(sql`CAST(${materials.volume} AS INTEGER)`, parseInt(filters.maxQuantity)));
    }

    // Date range filter
    if (filters?.dateRange) {
      const now = new Date();
      let dateThreshold = new Date();
      
      switch (filters.dateRange) {
        case 'today':
          dateThreshold.setHours(0, 0, 0, 0);
          break;
        case 'week':
          dateThreshold.setDate(now.getDate() - 7);
          break;
        case 'month':
          dateThreshold.setMonth(now.getMonth() - 1);
          break;
        case '3months':
          dateThreshold.setMonth(now.getMonth() - 3);
          break;
      }
      
      if (filters.dateRange !== 'all') {
        conditions.push(gte(materials.createdAt, dateThreshold));
      }
    }
    
    // Build query with combined where conditions
    let query = db.select().from(materials);
    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }
    
    // Apply sorting
    switch (filters?.sortBy) {
      case 'oldest':
        query = query.orderBy(asc(materials.createdAt));
        break;
      case 'points':
        query = query.orderBy(desc(materials.points));
        break;
      case 'weight':
        query = query.orderBy(desc(materials.weight));
        break;
      case 'quantity':
        query = query.orderBy(desc(sql`CAST(${materials.volume} AS INTEGER)`));
        break;
      case 'latest':
      default:
        query = query.orderBy(desc(materials.createdAt));
    }
    
    const result = await query;
    console.log(`getMaterials: applied filters`, filters, `returned ${result.length} materials`);
    return result;
  }

  async getAllMaterials(): Promise<Material[]> {
    return await db.select().from(materials).orderBy(desc(materials.createdAt));
  }

  async getMaterial(id: string): Promise<Material | undefined> {
    const [material] = await db.select().from(materials).where(eq(materials.id, id));
    return material;
  }

  async getMaterialsByUser(userId: string): Promise<Material[]> {
    return await db.select().from(materials)
      .where(eq(materials.userId, userId))
      .orderBy(desc(materials.createdAt));
  }

  async createMaterial(material: InsertMaterial): Promise<Material> {
    const [newMaterial] = await db.insert(materials).values(material).returning();
    return newMaterial;
  }

  async updateMaterial(id: string, updates: Partial<Material>): Promise<Material | undefined> {
    const [material] = await db.update(materials)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(materials.id, id))
      .returning();
    return material;
  }

  async updateMaterialStatus(id: string, status: string): Promise<void> {
    await db.update(materials)
      .set({ status, updatedAt: new Date() })
      .where(eq(materials.id, id));
  }

  async deleteMaterial(id: string): Promise<boolean> {
    try {
      // 자재 삭제 전에 관련된 요청들도 삭제 (CASCADE 효과)
      await db.delete(materialRequests)
        .where(eq(materialRequests.materialId, id));
      
      // 자재 삭제
      const result = await db.delete(materials)
        .where(eq(materials.id, id));
      
      return true;
    } catch (error) {
      console.error('자재 삭제 오류:', error);
      return false;
    }
  }

  // Material Request methods (매칭 시스템)
  async getMaterialRequests(userId: string, type: 'requester' | 'provider'): Promise<MaterialRequest[]> {
    const condition = type === 'requester' 
      ? eq(materialRequests.requesterId, userId)
      : eq(materialRequests.providerId, userId);
    
    return await db.select().from(materialRequests)
      .where(condition)
      .orderBy(desc(materialRequests.createdAt));
  }

  async getMaterialRequest(id: string): Promise<MaterialRequest | undefined> {
    const [request] = await db.select().from(materialRequests).where(eq(materialRequests.id, id));
    return request;
  }

  async createMaterialRequest(request: InsertMaterialRequest): Promise<MaterialRequest> {
    const [newRequest] = await db.insert(materialRequests).values(request).returning();
    return newRequest;
  }

  async updateMaterialRequestStatus(id: string, status: string, notes?: string): Promise<MaterialRequest> {
    const updateData: any = { status, updatedAt: new Date() };
    if (notes) updateData.notes = notes;
    
    const [updatedRequest] = await db.update(materialRequests)
      .set(updateData)
      .where(eq(materialRequests.id, id))
      .returning();
      
    return updatedRequest;
  }

  async getMaterialRequestsByMaterial(materialId: string): Promise<MaterialRequest[]> {
    return await db.select().from(materialRequests)
      .where(eq(materialRequests.materialId, materialId))
      .orderBy(desc(materialRequests.createdAt));
  }

  // Transport methods
  async getTransportRequest(id: string): Promise<TransportRequest | undefined> {
    const [transport] = await db.select().from(transportRequests).where(eq(transportRequests.id, id));
    return transport;
  }

  async getTransportsByUser(userId: string): Promise<TransportRequest[]> {
    return await db.select().from(transportRequests)
      .where(eq(transportRequests.requesterId, userId))
      .orderBy(desc(transportRequests.createdAt));
  }

  async createTransportRequest(transport: InsertTransportRequest): Promise<TransportRequest> {
    const [newTransport] = await db.insert(transportRequests).values(transport).returning();
    return newTransport;
  }

  async updateTransportPayment(id: string, paymentIntentId: string): Promise<void> {
    await db.update(transportRequests)
      .set({ paymentIntentId, status: "paid", updatedAt: new Date() })
      .where(eq(transportRequests.id, id));
  }

  async updateTransportStatus(id: string, status: string): Promise<void> {
    await db.update(transportRequests)
      .set({ status, updatedAt: new Date() })
      .where(eq(transportRequests.id, id));
  }

  // Shop methods
  async getShopItems(category?: string): Promise<ShopItem[]> {
    if (category && category !== 'all') {
      return await db.select().from(shopItems)
        .where(eq(shopItems.category, category));
    }
    return await db.select().from(shopItems);
  }

  async getAllShopItems(): Promise<ShopItem[]> {
    return await db.select().from(shopItems);
  }

  async getShopItem(id: string): Promise<ShopItem | undefined> {
    const [item] = await db.select().from(shopItems).where(eq(shopItems.id, id));
    return item;
  }

  async createShopItem(shopItem: Omit<ShopItem, 'id'>): Promise<ShopItem> {
    const [newItem] = await db.insert(shopItems).values(shopItem).returning();
    return newItem;
  }

  async updateShopItem(id: string, updates: Partial<ShopItem>): Promise<ShopItem | undefined> {
    const [updatedItem] = await db.update(shopItems)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(shopItems.id, id))
      .returning();
    return updatedItem;
  }

  async deleteShopItem(id: string): Promise<boolean> {
    const result = await db.delete(shopItems).where(eq(shopItems.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async updateShopItemStock(id: string, stock: number): Promise<void> {
    await db.update(shopItems)
      .set({ stock, updatedAt: new Date() })
      .where(eq(shopItems.id, id));
  }

  // Point transaction methods
  async createPointTransaction(transaction: Omit<PointTransaction, 'id' | 'createdAt'>): Promise<PointTransaction> {
    const [newTransaction] = await db.insert(pointTransactions).values(transaction).returning();
    return newTransaction;
  }

  async getUserPointTransactions(userId: string): Promise<PointTransaction[]> {
    return await db.select().from(pointTransactions)
      .where(eq(pointTransactions.userId, userId))
      .orderBy(desc(pointTransactions.createdAt));
  }

  // Review methods
  async createReview(review: InsertReview): Promise<Review> {
    const [newReview] = await db.insert(reviews).values(review).returning();
    return newReview;
  }

  async getMaterialReviews(materialId: string): Promise<Review[]> {
    return await db.select().from(reviews)
      .where(eq(reviews.materialId, materialId))
      .orderBy(desc(reviews.createdAt));
  }

  // Stats methods
  async getStats(): Promise<{
    totalMaterials: number;
    carbonReduced: number;
    activeUsers: number;
    savedCost: number;
  }> {
    const [materialStats] = await db.select({
      count: sql<number>`count(*)`,
      totalCarbon: sql<number>`sum(cast(${materials.carbonSavings} as decimal))`,
    }).from(materials);

    const [userStats] = await db.select({
      count: sql<number>`count(*)`,
    }).from(users);

    return {
      totalMaterials: materialStats?.count || 0,
      carbonReduced: materialStats?.totalCarbon || 0,
      activeUsers: userStats?.count || 0,
      savedCost: (materialStats?.totalCarbon || 0) * 15000, // 톤당 1.5만원 가정
    };
  }

  // Material Request methods implementation
  async createMaterialRequest(request: InsertMaterialRequest): Promise<MaterialRequest> {
    const [materialRequest] = await db
      .insert(materialRequests)
      .values(request)
      .returning();
    return materialRequest;
  }

  async getMaterialRequest(id: string): Promise<MaterialRequest | undefined> {
    const [request] = await db
      .select()
      .from(materialRequests)
      .where(eq(materialRequests.id, id));
    return request;
  }

  async getMaterialRequestsByRequester(requesterId: string): Promise<MaterialRequest[]> {
    return db
      .select()
      .from(materialRequests)
      .where(eq(materialRequests.requesterId, requesterId))
      .orderBy(desc(materialRequests.createdAt));
  }

  async getMaterialRequestsByProvider(providerId: string): Promise<MaterialRequest[]> {
    return db
      .select()
      .from(materialRequests)
      .where(eq(materialRequests.providerId, providerId))
      .orderBy(desc(materialRequests.createdAt));
  }

  async updateMaterialRequestStatus(id: string, status: string, notes?: string): Promise<MaterialRequest | undefined> {
    const updateData: any = { status };
    if (notes) updateData.notes = notes;
    
    const [updatedRequest] = await db
      .update(materialRequests)
      .set(updateData)
      .where(eq(materialRequests.id, id))
      .returning();
    return updatedRequest;
  }

  async getMaterialRequestsByMaterial(materialId: string): Promise<MaterialRequest[]> {
    return db
      .select()
      .from(materialRequests)
      .where(eq(materialRequests.materialId, materialId))
      .orderBy(desc(materialRequests.createdAt));
  }

  // Get all material requests for admin
  async getAllMaterialRequests(): Promise<MaterialRequest[]> {
    return db
      .select()
      .from(materialRequests)
      .orderBy(desc(materialRequests.createdAt));
  }
}

// Transport cost calculation utility
export function calculateTransportCost(
  pickup: { lat: number; lng: number; address: string },
  delivery: { lat: number; lng: number; address: string },
  vehicleType: string = "medium"
): Promise<{ distance: number; cost: number; estimatedTime: string }> {
  return new Promise((resolve) => {
    // Calculate distance using Haversine formula
    const R = 6371; // Earth's radius in kilometers
    const dLat = (delivery.lat - pickup.lat) * Math.PI / 180;
    const dLng = (delivery.lng - pickup.lng) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(pickup.lat * Math.PI / 180) * Math.cos(delivery.lat * Math.PI / 180) * 
      Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    const distance = R * c; // Distance in km

    // Cost calculation based on vehicle type and distance
    const basePrices = {
      small: 5000,   // 5,000원 기본요금
      medium: 8000,  // 8,000원 기본요금
      large: 12000   // 12,000원 기본요금
    };

    const kmPrices = {
      small: 800,    // km당 800원
      medium: 1200,  // km당 1,200원
      large: 1800    // km당 1,800원
    };

    const basePrice = basePrices[vehicleType as keyof typeof basePrices] || basePrices.medium;
    const kmPrice = kmPrices[vehicleType as keyof typeof kmPrices] || kmPrices.medium;
    
    const totalCost = basePrice + (distance * kmPrice);
    
    // Estimated time calculation (assuming 40km/h average speed in city)
    const estimatedHours = distance / 40;
    const estimatedMinutes = Math.ceil(estimatedHours * 60);
    const estimatedTime = estimatedMinutes < 60 
      ? `${estimatedMinutes}분`
      : `${Math.floor(estimatedMinutes / 60)}시간 ${estimatedMinutes % 60}분`;

    resolve({
      distance: Math.round(distance * 10) / 10, // Round to 1 decimal place
      cost: Math.round(totalCost),
      estimatedTime
    });
  });
}

export const storage = new DatabaseStorage();