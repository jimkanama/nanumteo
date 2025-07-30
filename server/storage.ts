import { 
  type User, 
  type InsertUser, 
  type UserRegistration,
  type UserLogin,
  type Material,
  type InsertMaterial,
  type TransportRequest,
  type InsertTransportRequest,
  type ShopItem,
  type PointTransaction,
  type Review,
  type InsertReview,
  users, 
  materials, 
  transportRequests, 
  shopItems, 
  pointTransactions, 
  reviews
} from "@shared/schema";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { db } from "./db";
import { eq, desc, sql, and } from "drizzle-orm";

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
  createUser(user: UserRegistration): Promise<User>;
  updateUser(id: string, updates: Partial<User>): Promise<User | undefined>;
  validateLogin(email: string, password: string): Promise<User | null>;

  // Material methods
  getMaterials(filters?: MaterialFilters): Promise<Material[]>;
  getAllMaterials(): Promise<Material[]>;
  getMaterial(id: string): Promise<Material | undefined>;
  getMaterialsByUser(userId: string): Promise<Material[]>;
  createMaterial(material: InsertMaterial): Promise<Material>;
  updateMaterialStatus(id: string, status: string): Promise<void>;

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
    this.initializeSampleData();
  }

  private async initializeSampleData() {
    try {
      // Check if sample data already exists
      const existingUser = await db.select().from(users).limit(1);
      if (existingUser.length > 0) return;

      // Create test users
      const hashedPassword = await bcrypt.hash("test123", 12);
      
      // Admin user
      const [mockUser] = await db.insert(users).values({
        id: "270a067e-d010-4aca-bc49-fc0cee248d90",
        name: "관리자",
        email: "admin@nanumter.com",
        nickname: "나눔이",
        password: hashedPassword,
        phone: "010-1234-5678",
        address: "서울시 강남구 테헤란로 123",
        userType: "admin",
        location: { lat: 37.5665, lng: 126.9780 },
      }).returning();

      // Donor users (기부자 3명)
      const donorUsers = [
        {
          id: "donor-001",
          name: "김건설",
          email: "kim@construction.com",
          nickname: "건설왕",
          password: hashedPassword,
          phone: "010-2345-6789",
          address: "서울시 송파구 잠실동 456",
          userType: "donor" as const,
          location: { lat: 37.5145, lng: 127.1037 },
          carbonPoints: 850,
          totalCarbonSaved: "3.20",
          level: "gold"
        },
        {
          id: "donor-002",
          name: "이철강",
          email: "lee@steelwork.com",
          nickname: "철강마스터",
          password: hashedPassword,
          phone: "010-3456-7890",
          address: "경기도 성남시 분당구 정자동 789",
          userType: "donor" as const,
          location: { lat: 37.3595, lng: 127.1052 },
          carbonPoints: 650,
          totalCarbonSaved: "2.80",
          level: "silver"
        },
        {
          id: "donor-003",
          name: "박목재",
          email: "park@woodwork.com",
          nickname: "목재장인",
          password: hashedPassword,
          phone: "010-4567-8901",
          address: "인천시 연수구 송도동 123",
          userType: "donor" as const,
          location: { lat: 37.3894, lng: 126.6409 },
          carbonPoints: 1200,
          totalCarbonSaved: "4.50",
          level: "platinum"
        }
      ];

      // Beneficiary users (수혜자 3명)
      const beneficiaryUsers = [
        {
          id: "beneficiary-001",
          name: "최재활용",
          email: "choi@recycle.com",
          nickname: "재활용왕",
          password: hashedPassword,
          phone: "010-5678-9012",
          address: "서울시 마포구 홍대입구 456",
          userType: "beneficiary" as const,
          location: { lat: 37.5566, lng: 126.9236 },
          carbonPoints: 300,
          totalCarbonSaved: "1.20",
          level: "bronze"
        },
        {
          id: "beneficiary-002",
          name: "정환경",
          email: "jung@ecolife.com",
          nickname: "친환경인",
          password: hashedPassword,
          phone: "010-6789-0123",
          address: "서울시 종로구 대학로 789",
          userType: "beneficiary" as const,
          location: { lat: 37.5817, lng: 127.0017 },
          carbonPoints: 450,
          totalCarbonSaved: "1.80",
          level: "silver"
        },
        {
          id: "beneficiary-003",
          name: "한절약",
          email: "han@save.com",
          nickname: "절약달인",
          password: hashedPassword,
          phone: "010-7890-1234",
          address: "부산시 해운대구 해운대동 321",
          userType: "beneficiary" as const,
          location: { lat: 35.1584, lng: 129.1609 },
          carbonPoints: 750,
          totalCarbonSaved: "2.60",
          level: "gold"
        }
      ];

      // Insert all users
      await db.insert(users).values([...donorUsers, ...beneficiaryUsers]);

      // Update user with carbon points
      await db.update(users).set({
        carbonPoints: 1247,
        totalCarbonSaved: "2.40",
        level: "gold"
      }).where(eq(users.id, mockUser.id));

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

      // Create sample materials from different donors
      const sampleMaterials = [
        {
          id: "material-001",
          title: "고급 원목 자재 (새제품)",
          description: "아파트 내부 공사에서 남은 원목 자재입니다. 상태가 매우 좋습니다.",
          category: "목재",
          condition: "new",
          weight: "245.00",
          volume: "2.30",
          images: ["https://images.unsplash.com/photo-1581578731548-c64695cc6952?ixlib=rb-4.0.3&w=600&h=300&fit=crop"],
          location: {
            lat: 37.5145,
            lng: 127.1037,
            address: "서울시 송파구 잠실동 456"
          },
          carbonSavings: "86.25",
          points: 103,
          userId: "donor-001",
        },
        {
          id: "material-002",
          title: "적벽돌 및 블록 (사용감 있음)",
          description: "외벽 공사에서 남은 적벽돌과 블록입니다. 일부 사용감이 있지만 재사용 가능합니다.",
          category: "벽돌/블록",
          condition: "used",
          weight: "1200.00",
          volume: "8.50",
          images: ["https://images.unsplash.com/photo-1600298881974-6be191ceeda1?ixlib=rb-4.0.3&w=600&h=300&fit=crop"],
          location: {
            lat: 37.3595,
            lng: 127.1052,
            address: "경기도 성남시 분당구 정자동 789"
          },
          carbonSavings: "230.40",
          points: 230,
          userId: "donor-002",
        },
        {
          id: "material-003",
          title: "철근 H빔 (폐자재)",
          description: "상업용 건물 해체에서 나온 철근입니다. 재가공 가능합니다.",
          category: "철근/철골",
          condition: "waste",
          weight: "500.00",
          volume: "4.20",
          images: ["https://images.unsplash.com/photo-1504917595217-d4dc5ebe6122?ixlib=rb-4.0.3&w=600&h=300&fit=crop"],
          location: {
            lat: 37.3595,
            lng: 127.1052,
            address: "경기도 성남시 분당구 정자동 789"
          },
          carbonSavings: "234.80",
          points: 469,
          userId: "donor-002",
        },
        {
          id: "material-004",
          title: "천연 대리석 타일 (사용감 있음)",
          description: "호텔 리모델링에서 나온 대리석 타일입니다.",
          category: "타일/석재",
          condition: "used",
          weight: "300.00",
          volume: "2.50",
          images: ["https://images.unsplash.com/photo-1558608924-a1b1b3dc8e3d?ixlib=rb-4.0.3&w=600&h=300&fit=crop"],
          location: {
            lat: 37.3894,
            lng: 126.6409,
            address: "인천시 연수구 송도동 123"
          },
          carbonSavings: "156.30",
          points: 312,
          userId: "donor-003",
        },
        {
          id: "material-005",
          title: "보온재 스티로폼 (새제품)",
          description: "공장 창고에서 남은 건축용 보온재입니다.",
          category: "보온재",
          condition: "new",
          weight: "80.00",
          volume: "3.00",
          images: ["https://images.unsplash.com/photo-1588880331179-bc9b93a8cb5e?ixlib=rb-4.0.3&w=600&h=300&fit=crop"],
          location: {
            lat: 37.3894,
            lng: 126.6409,
            address: "인천시 연수구 송도동 123"
          },
          carbonSavings: "45.60",
          points: 91,
          userId: "donor-003",
        },
      ];

      await db.insert(materials).values(sampleMaterials);
    } catch (error) {
      console.log('Sample data initialization skipped:', error);
    }
  }

  // User methods
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users).orderBy(desc(users.createdAt));
  }

  async getUserByNickname(nickname: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.nickname, nickname));
    return user || undefined;
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User | undefined> {
    const [user] = await db.update(users)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  async createUser(userData: UserRegistration): Promise<User> {
    // Hash password
    const hashedPassword = await bcrypt.hash(userData.password, 12);
    
    // Generate email verification token
    const emailVerificationToken = crypto.randomBytes(32).toString('hex');
    
    const userToInsert = {
      name: userData.name,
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
  async getMaterials(filters?: MaterialFilters): Promise<Material[]> {
    let query = db.select().from(materials);
    
    if (filters?.category) {
      query = query.where(eq(materials.category, filters.category));
    }
    
    return await query.orderBy(desc(materials.createdAt));
  }

  async getAllMaterials(): Promise<Material[]> {
    return await db.select().from(materials).orderBy(desc(materials.createdAt));
  }

  async getMaterial(id: string): Promise<Material | undefined> {
    const [material] = await db.select().from(materials).where(eq(materials.id, id));
    return material || undefined;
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

  async updateMaterialStatus(id: string, status: string): Promise<void> {
    await db.update(materials).set({ status }).where(eq(materials.id, id));
  }

  // Transport methods
  async getTransportRequest(id: string): Promise<TransportRequest | undefined> {
    const [transport] = await db.select().from(transportRequests).where(eq(transportRequests.id, id));
    return transport || undefined;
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
    await db.update(transportRequests).set({ paymentIntentId }).where(eq(transportRequests.id, id));
  }

  async updateTransportStatus(id: string, status: string): Promise<void> {
    await db.update(transportRequests).set({ status }).where(eq(transportRequests.id, status));
  }

  // Shop methods
  async getShopItems(category?: string): Promise<ShopItem[]> {
    let query = db.select().from(shopItems);
    
    if (category) {
      query = query.where(eq(shopItems.category, category));
    }
    
    return await query.where(eq(shopItems.available, true));
  }

  async getAllShopItems(): Promise<ShopItem[]> {
    return await db.select().from(shopItems);
  }

  async getShopItem(id: string): Promise<ShopItem | undefined> {
    const [item] = await db.select().from(shopItems).where(eq(shopItems.id, id));
    return item || undefined;
  }

  async createShopItem(shopItemData: Omit<ShopItem, 'id'>): Promise<ShopItem> {
    const [newItem] = await db.insert(shopItems).values(shopItemData).returning();
    return newItem;
  }

  async updateShopItem(id: string, updates: Partial<ShopItem>): Promise<ShopItem | undefined> {
    const [updatedItem] = await db.update(shopItems)
      .set(updates)
      .where(eq(shopItems.id, id))
      .returning();
    return updatedItem;
  }

  async deleteShopItem(id: string): Promise<boolean> {
    const result = await db.delete(shopItems).where(eq(shopItems.id, id));
    return result.rowCount > 0;
  }

  async updateShopItemStock(id: string, stock: number): Promise<void> {
    await db.update(shopItems).set({ stock }).where(eq(shopItems.id, id));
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
    const [materialCount] = await db.select({ count: sql<number>`count(*)` }).from(materials);
    const [userCount] = await db.select({ count: sql<number>`count(*)` }).from(users);
    const [carbonSum] = await db.select({ 
      sum: sql<number>`sum(${materials.carbonSavings})` 
    }).from(materials);

    return {
      totalMaterials: materialCount.count || 0,
      carbonReduced: carbonSum.sum || 0,
      activeUsers: userCount.count || 0,
      savedCost: (carbonSum.sum || 0) * 15000, // Estimate 15,000 KRW per kg CO2
    };
  }
}

export const storage = new DatabaseStorage();