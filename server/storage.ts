import { 
  type User, 
  type InsertUser, 
  type Material,
  type InsertMaterial,
  type TransportRequest,
  type InsertTransportRequest,
  type ShopItem,
  type PointTransaction,
  type Review,
  type InsertReview
} from "@shared/schema";
import { randomUUID } from "crypto";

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
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Material methods
  getMaterials(filters?: MaterialFilters): Promise<Material[]>;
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
  getShopItem(id: string): Promise<ShopItem | undefined>;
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

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private materials: Map<string, Material>;
  private transportRequests: Map<string, TransportRequest>;
  private shopItems: Map<string, ShopItem>;
  private pointTransactions: Map<string, PointTransaction>;
  private reviews: Map<string, Review>;

  constructor() {
    this.users = new Map();
    this.materials = new Map();
    this.transportRequests = new Map();
    this.shopItems = new Map();
    this.pointTransactions = new Map();
    this.reviews = new Map();

    this.initializeSampleData();
  }

  private initializeSampleData() {
    // Initialize sample shop items
    const sampleShopItems: ShopItem[] = [
      {
        id: "shop-1",
        name: "스타벅스 상품권 1만원",
        description: "전국 스타벅스 매장에서 사용 가능",
        category: "voucher",
        pointsCost: 500,
        image: "https://images.unsplash.com/photo-1607472586893-edb57bdc0e39?ixlib=rb-4.0.3&w=400&h=200&fit=crop",
        available: true,
        stock: 100,
      },
      {
        id: "shop-2",
        name: "친환경 대나무 칫솔 세트",
        description: "생분해 가능한 대나무 칫솔 4개 세트",
        category: "eco_product",
        pointsCost: 300,
        image: "https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?ixlib=rb-4.0.3&w=400&h=200&fit=crop",
        available: true,
        stock: 50,
      },
      {
        id: "shop-3",
        name: "나무 한 그루 심기 기부",
        description: "산림청과 함께하는 탄소중립 숲 조성",
        category: "donation",
        pointsCost: 200,
        image: "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?ixlib=rb-4.0.3&w=400&h=200&fit=crop",
        available: true,
        stock: null,
      },
      {
        id: "shop-4",
        name: "지속가능한 건설 교육과정",
        description: "온라인 수료증 제공 (4시간)",
        category: "education",
        pointsCost: 400,
        image: "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?ixlib=rb-4.0.3&w=400&h=200&fit=crop",
        available: true,
        stock: null,
      },
    ];

    sampleShopItems.forEach(item => {
      this.shopItems.set(item.id, item);
    });

    // Initialize sample materials
    const sampleMaterials: Material[] = [
      {
        id: "material-1",
        title: "고급 원목 자재 (새제품)",
        description: "아파트 내부 공사에서 남은 원목 자재입니다. 상태가 매우 좋습니다.",
        category: "목재",
        condition: "new",
        weight: "245.00",
        volume: "2.30",
        images: ["https://images.unsplash.com/photo-1581578731548-c64695cc6952?ixlib=rb-4.0.3&w=600&h=300&fit=crop"],
        location: {
          lat: 37.5665,
          lng: 126.9780,
          address: "서울시 강남구 테헤란로 123"
        },
        carbonSavings: "86.25",
        points: 103,
        status: "available",
        userId: "user-2",
        createdAt: new Date(),
      },
      {
        id: "material-2",
        title: "적벽돌 및 블록 (사용감 있음)",
        description: "외벽 공사에서 남은 적벽돌과 블록입니다. 일부 사용감이 있지만 재사용 가능합니다.",
        category: "벽돌/블록",
        condition: "used",
        weight: "1200.00",
        volume: "8.50",
        images: ["https://images.unsplash.com/photo-1600298881974-6be191ceeda1?ixlib=rb-4.0.3&w=600&h=300&fit=crop"],
        location: {
          lat: 37.5175,
          lng: 127.0473,
          address: "서울시 서초구 반포동 456"
        },
        carbonSavings: "230.40",
        points: 230,
        status: "available",
        userId: "user-3",
        createdAt: new Date(),
      },
      {
        id: "material-3",
        title: "철근 D16, D19 (새제품)",
        description: "아파트 기초공사에서 남은 철근입니다. 미사용 상태로 품질이 우수합니다.",
        category: "철근/철골",
        condition: "new",
        weight: "3400.00",
        volume: "12.80",
        images: ["https://images.unsplash.com/photo-1563089145-599997674d42?ixlib=rb-4.0.3&w=600&h=300&fit=crop"],
        location: {
          lat: 37.4979,
          lng: 127.0276,
          address: "서울시 서초구 서초동 789"
        },
        carbonSavings: "7140.00",
        points: 10710,
        status: "available",
        userId: "user-4",
        createdAt: new Date(),
      },
      {
        id: "material-4",
        title: "세라믹 타일 및 석재 (새제품)",
        description: "상업시설 인테리어에서 남은 고급 세라믹 타일입니다. 포장 상태 그대로 보관되었습니다.",
        category: "타일/석재",
        condition: "new",
        weight: "680.00",
        volume: "4.20",
        images: ["https://images.unsplash.com/photo-1586023492125-27b2c045efd7?ixlib=rb-4.0.3&w=600&h=300&fit=crop"],
        location: {
          lat: 37.5633,
          lng: 126.9797,
          address: "서울시 중구 명동 101"
        },
        carbonSavings: "102.00",
        points: 102,
        status: "available",
        userId: "user-5",
        createdAt: new Date(),
      },
    ];

    sampleMaterials.forEach(material => {
      this.materials.set(material.id, material);
    });

    // Initialize sample user
    const sampleUser: User = {
      id: "user-1",
      username: "김나눔",
      email: "test@example.com",
      password: "hashed_password",
      carbonPoints: 1247,
      totalCarbonSaved: "2.40",
      level: "gold",
      createdAt: new Date(),
    };
    this.users.set(sampleUser.id, sampleUser);
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { 
      ...insertUser, 
      id,
      carbonPoints: 0,
      totalCarbonSaved: "0",
      level: "bronze",
      createdAt: new Date(),
    };
    this.users.set(id, user);
    return user;
  }

  async getMaterials(filters?: MaterialFilters): Promise<Material[]> {
    let materials = Array.from(this.materials.values());

    if (filters) {
      if (filters.category) {
        materials = materials.filter(m => m.category === filters.category);
      }
      if (filters.condition && filters.condition.length > 0) {
        materials = materials.filter(m => filters.condition!.includes(m.condition));
      }
      if (filters.minQuantity !== undefined) {
        materials = materials.filter(m => parseFloat(m.weight) >= filters.minQuantity!);
      }
      if (filters.maxQuantity !== undefined) {
        materials = materials.filter(m => parseFloat(m.weight) <= filters.maxQuantity!);
      }

      // Sort
      switch (filters.sortBy) {
        case 'distance':
          // In a real implementation, you'd calculate distance from user location
          break;
        case 'quantity':
          materials.sort((a, b) => parseFloat(b.weight) - parseFloat(a.weight));
          break;
        case 'rating':
          // In a real implementation, you'd sort by average rating
          break;
        default: // 'latest'
          materials.sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime());
      }
    }

    return materials;
  }

  async getMaterial(id: string): Promise<Material | undefined> {
    return this.materials.get(id);
  }

  async getMaterialsByUser(userId: string): Promise<Material[]> {
    return Array.from(this.materials.values()).filter(m => m.userId === userId);
  }

  async createMaterial(materialData: InsertMaterial): Promise<Material> {
    const id = randomUUID();
    const material: Material = {
      ...materialData,
      id,
      status: "available",
      createdAt: new Date(),
    };
    this.materials.set(id, material);
    return material;
  }

  async updateMaterialStatus(id: string, status: string): Promise<void> {
    const material = this.materials.get(id);
    if (material) {
      material.status = status;
      this.materials.set(id, material);
    }
  }

  async getTransportRequest(id: string): Promise<TransportRequest | undefined> {
    return this.transportRequests.get(id);
  }

  async getTransportsByUser(userId: string): Promise<TransportRequest[]> {
    return Array.from(this.transportRequests.values()).filter(
      t => t.requesterId === userId || t.providerId === userId
    );
  }

  async createTransportRequest(transportData: InsertTransportRequest): Promise<TransportRequest> {
    const id = randomUUID();
    const transport: TransportRequest = {
      ...transportData,
      id,
      status: "pending",
      driverId: null,
      estimatedDelivery: null,
      actualDelivery: null,
      paymentIntentId: null,
      createdAt: new Date(),
    };
    this.transportRequests.set(id, transport);
    return transport;
  }

  async updateTransportPayment(id: string, paymentIntentId: string): Promise<void> {
    const transport = this.transportRequests.get(id);
    if (transport) {
      transport.paymentIntentId = paymentIntentId;
      this.transportRequests.set(id, transport);
    }
  }

  async updateTransportStatus(id: string, status: string): Promise<void> {
    const transport = this.transportRequests.get(id);
    if (transport) {
      transport.status = status;
      if (status === "in_transit") {
        transport.estimatedDelivery = new Date(Date.now() + 2 * 60 * 60 * 1000); // 2 hours from now
      }
      if (status === "completed") {
        transport.actualDelivery = new Date();
      }
      this.transportRequests.set(id, transport);
    }
  }

  async getShopItems(category?: string): Promise<ShopItem[]> {
    let items = Array.from(this.shopItems.values());
    if (category && category !== "all") {
      items = items.filter(item => item.category === category);
    }
    return items;
  }

  async getShopItem(id: string): Promise<ShopItem | undefined> {
    return this.shopItems.get(id);
  }

  async updateShopItemStock(id: string, stock: number): Promise<void> {
    const item = this.shopItems.get(id);
    if (item) {
      item.stock = stock;
      this.shopItems.set(id, item);
    }
  }

  async createPointTransaction(transactionData: Omit<PointTransaction, 'id' | 'createdAt'>): Promise<PointTransaction> {
    const id = randomUUID();
    const transaction: PointTransaction = {
      ...transactionData,
      id,
      createdAt: new Date(),
    };
    this.pointTransactions.set(id, transaction);

    // Update user points
    const user = this.users.get(transactionData.userId);
    if (user) {
      if (transactionData.type === "earned") {
        user.carbonPoints = (user.carbonPoints || 0) + transactionData.amount;
      } else {
        user.carbonPoints = Math.max(0, (user.carbonPoints || 0) - transactionData.amount);
      }
      this.users.set(user.id, user);
    }

    return transaction;
  }

  async getUserPointTransactions(userId: string): Promise<PointTransaction[]> {
    return Array.from(this.pointTransactions.values()).filter(t => t.userId === userId);
  }

  async createReview(reviewData: InsertReview): Promise<Review> {
    const id = randomUUID();
    const review: Review = {
      ...reviewData,
      id,
      createdAt: new Date(),
    };
    this.reviews.set(id, review);
    return review;
  }

  async getMaterialReviews(materialId: string): Promise<Review[]> {
    return Array.from(this.reviews.values()).filter(r => r.materialId === materialId);
  }

  async getStats(): Promise<{
    totalMaterials: number;
    carbonReduced: number;
    activeUsers: number;
    savedCost: number;
  }> {
    const materials = Array.from(this.materials.values());
    const users = Array.from(this.users.values());
    
    const totalCarbonSaved = materials.reduce(
      (sum, material) => sum + parseFloat(material.carbonSavings), 
      0
    );

    return {
      totalMaterials: materials.length,
      carbonReduced: Math.round(totalCarbonSaved / 1000), // Convert to tons
      activeUsers: users.length,
      savedCost: Math.round(totalCarbonSaved * 50000), // Estimated cost savings
    };
  }
}

export const storage = new MemStorage();
