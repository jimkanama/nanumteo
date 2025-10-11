import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { generateRecyclingRecommendations, generateCustomRecyclingPlan, analyzeMaterialImage, type RecyclingRecommendation } from "./ai-service";
import { calculateTransportCost } from "./storage";
import { userRegistrationSchema, userLoginSchema, insertMaterialSchema, insertMaterialRequestSchema, insertTransportRequestSchema, insertReviewSchema } from "@shared/schema";
import { fromZodError } from "zod-validation-error";
import archiver from "archiver";
import * as fs from "fs";
import * as path from "path";

// 토스페이먼츠 설정 (환경변수가 없어도 동작하도록)
const TOSS_PAYMENTS_SECRET_KEY = process.env.TOSS_PAYMENTS_SECRET_KEY || "";
const TOSS_PAYMENTS_CLIENT_KEY = process.env.TOSS_PAYMENTS_CLIENT_KEY || "";

export async function registerRoutes(app: Express): Promise<Server> {
  // Session-based authentication middleware
  const requireAuth = (req: any, res: any, next: any) => {
    if (req.session?.userId) {
      next();
    } else {
      res.status(401).json({ message: "Authentication required" });
    }
  };

  // Admin authentication middleware
  const requireAdmin = async (req: any, res: any, next: any) => {
    if (!req.session?.userId) {
      return res.status(401).json({ message: "Authentication required" });
    }
    
    try {
      const user = await storage.getUser(req.session.userId);
      if (!user) {
        return res.status(401).json({ message: "User not found" });
      }
      
      if (user.userType !== 'admin') {
        return res.status(403).json({ message: "Admin access required" });
      }
      
      req.user = user; // Add user to request for convenience
      next();
    } catch (error) {
      console.error("Admin auth error:", error);
      res.status(500).json({ message: "Authentication error" });
    }
  };

  // Authentication routes
  app.post("/api/auth/register", async (req, res) => {
    try {
      const validatedData = userRegistrationSchema.parse(req.body);
      
      // Check if email already exists
      const existingUser = await storage.getUserByEmail(validatedData.email);
      if (existingUser) {
        return res.status(400).json({ message: "이미 등록된 이메일입니다." });
      }
      
      // Check if nickname already exists
      const existingNickname = await storage.getUserByNickname(validatedData.nickname);
      if (existingNickname) {
        return res.status(400).json({ message: "이미 사용 중인 닉네임입니다." });
      }
      
      // Generate unique username - use email prefix if nickname conflicts
      let username = validatedData.nickname;
      const existingUsername = await storage.getUserByUsername(username);
      if (existingUsername) {
        // Use email prefix as fallback username
        const emailPrefix = validatedData.email.split('@')[0];
        username = emailPrefix;
        
        // If email prefix also exists, add random suffix
        const existingEmailUsername = await storage.getUserByUsername(username);
        if (existingEmailUsername) {
          username = `${emailPrefix}_${Date.now()}`;
        }
      }
      
      // Add default values for name, username, and userType
      const userDataWithDefaults = {
        ...validatedData,
        name: validatedData.nickname, // Use nickname as name
        username: username, // Use generated unique username
        userType: "user" as const, // Default to 'user' type for all new registrations
      };
      
      const user = await storage.createUser(userDataWithDefaults);
      
      // Don't return password in response
      const { password, ...userWithoutPassword } = user;
      res.status(201).json(userWithoutPassword);
    } catch (error: any) {
      console.error("Registration error:", error);
      if (error.name === "ZodError") {
        return res.status(400).json({ message: fromZodError(error).toString() });
      }
      res.status(500).json({ message: error.message || "회원가입 중 오류가 발생했습니다." });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const validatedData = userLoginSchema.parse(req.body);
      
      const user = await storage.validateLogin(validatedData.email, validatedData.password);
      if (!user) {
        return res.status(401).json({ message: "이메일 또는 비밀번호가 올바르지 않습니다." });
      }
      
      // Set session
      req.session.userId = user.id;
      
      // Don't return password in response
      const { password, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error: any) {
      if (error.name === "ZodError") {
        return res.status(400).json({ message: fromZodError(error).toString() });
      }
      res.status(500).json({ message: error.message || "로그인 중 오류가 발생했습니다." });
    }
  });

  app.post("/api/auth/logout", (req: any, res) => {
    try {
      // Clear the userId from session first
      if (req.session) {
        req.session.userId = null;
        console.log("Cleared userId from session");
      }
      
      req.session.destroy((err: any) => {
        if (err) {
          console.error('Session destroy error:', err);
          return res.status(500).json({ message: "로그아웃 중 오류가 발생했습니다." });
        }
        
        res.clearCookie('connect.sid', { 
          path: '/',
          httpOnly: true,
          secure: false, // Set to false for development
          sameSite: 'lax'
        });
        
        console.log("User logged out successfully - session destroyed and cookie cleared");
        res.json({ message: "로그아웃되었습니다." });
      });
    } catch (error: any) {
      console.error("Logout error:", error);
      res.status(500).json({ message: "로그아웃 중 오류가 발생했습니다." });
    }
  });

  // Get current user info
  app.get("/api/user/me", requireAuth, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.session.userId);
      if (!user) {
        return res.status(404).json({ message: "사용자를 찾을 수 없습니다." });
      }
      
      const { password, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Duplicate check endpoints
  app.post("/api/auth/check-email", async (req, res) => {
    try {
      const { email } = req.body;
      if (!email) {
        return res.status(400).json({ message: "이메일이 필요합니다." });
      }

      const existingUser = await storage.getUserByEmail(email);
      res.json({ isAvailable: !existingUser });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/auth/check-nickname", async (req, res) => {
    try {
      const { nickname } = req.body;
      if (!nickname) {
        return res.status(400).json({ message: "닉네임이 필요합니다." });
      }

      const existingUser = await storage.getUserByNickname(nickname);
      res.json({ isAvailable: !existingUser });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/auth/check-phone", async (req, res) => {
    try {
      const { phone } = req.body;
      if (!phone) {
        return res.status(400).json({ message: "전화번호가 필요합니다." });
      }

      const existingUser = await storage.getUserByPhone(phone);
      res.json({ isAvailable: !existingUser });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Email verification endpoints
  app.post("/api/auth/send-verification", async (req, res) => {
    try {
      const { email } = req.body;
      if (!email) {
        return res.status(400).json({ message: "이메일이 필요합니다." });
      }

      // Generate 6-digit verification code
      const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
      
      // Store verification code in session (in production, use Redis or database)
      req.session.emailVerification = {
        email,
        code: verificationCode,
        expires: Date.now() + 10 * 60 * 1000 // 10 minutes
      };

      // In production, send email here using SendGrid or similar service
      console.log(`Verification code for ${email}: ${verificationCode}`);
      
      res.json({ 
        message: "인증번호가 발송되었습니다.",
        // For development only - remove in production
        code: verificationCode 
      });
    } catch (error: any) {
      res.status(500).json({ message: error.message || "인증번호 발송에 실패했습니다." });
    }
  });

  app.post("/api/auth/verify-email", async (req, res) => {
    try {
      const { email, code } = req.body;
      if (!email || !code) {
        return res.status(400).json({ message: "이메일과 인증번호가 필요합니다." });
      }

      const verification = req.session.emailVerification;
      if (!verification) {
        return res.status(400).json({ message: "인증번호를 먼저 요청해주세요." });
      }

      if (verification.email !== email) {
        return res.status(400).json({ message: "이메일이 일치하지 않습니다." });
      }

      if (Date.now() > verification.expires) {
        return res.status(400).json({ message: "인증번호가 만료되었습니다. 다시 요청해주세요." });
      }

      if (verification.code !== code) {
        return res.status(400).json({ message: "인증번호가 올바르지 않습니다." });
      }

      // Mark email as verified
      req.session.emailVerified = email;
      delete req.session.emailVerification;

      res.json({ message: "이메일 인증이 완료되었습니다." });
    } catch (error: any) {
      res.status(500).json({ message: error.message || "이메일 인증에 실패했습니다." });
    }
  });

  // Find email by nickname and phone
  app.post("/api/auth/find-email", async (req, res) => {
    try {
      const { nickname, phone } = req.body;
      if (!nickname || !phone) {
        return res.status(400).json({ message: "닉네임과 전화번호가 필요합니다." });
      }

      const user = await storage.getUserByNicknameAndPhone(nickname, phone);
      if (!user) {
        return res.status(404).json({ message: "일치하는 사용자를 찾을 수 없습니다." });
      }

      res.json({ email: user.email });
    } catch (error: any) {
      res.status(500).json({ message: error.message || "이메일 조회에 실패했습니다." });
    }
  });

  // Send password reset code
  app.post("/api/auth/send-reset-code", async (req, res) => {
    try {
      const { email } = req.body;
      if (!email) {
        return res.status(400).json({ message: "이메일이 필요합니다." });
      }

      // Check if user exists
      const user = await storage.getUserByEmail(email);
      if (!user) {
        return res.status(404).json({ message: "등록되지 않은 이메일입니다." });
      }

      // Generate 6-digit reset code
      const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
      
      // Store reset code in session
      req.session.passwordReset = {
        email,
        code: resetCode,
        expires: Date.now() + 10 * 60 * 1000 // 10 minutes
      };

      console.log(`Password reset code for ${email}: ${resetCode}`);
      
      res.json({ 
        message: "인증번호가 발송되었습니다.",
        // For development only
        code: resetCode 
      });
    } catch (error: any) {
      res.status(500).json({ message: error.message || "인증번호 발송에 실패했습니다." });
    }
  });

  // Verify password reset code
  app.post("/api/auth/verify-reset-code", async (req, res) => {
    try {
      const { email, code } = req.body;
      if (!email || !code) {
        return res.status(400).json({ message: "이메일과 인증번호가 필요합니다." });
      }

      const reset = req.session.passwordReset;
      if (!reset) {
        return res.status(400).json({ message: "인증번호를 먼저 요청해주세요." });
      }

      if (reset.email !== email) {
        return res.status(400).json({ message: "이메일이 일치하지 않습니다." });
      }

      if (Date.now() > reset.expires) {
        return res.status(400).json({ message: "인증번호가 만료되었습니다. 다시 요청해주세요." });
      }

      if (reset.code !== code) {
        return res.status(400).json({ message: "인증번호가 올바르지 않습니다." });
      }

      // Mark as verified
      req.session.resetVerified = email;

      res.json({ message: "인증이 완료되었습니다." });
    } catch (error: any) {
      res.status(500).json({ message: error.message || "인증에 실패했습니다." });
    }
  });

  // Reset password
  app.post("/api/auth/reset-password", async (req, res) => {
    try {
      const { email, code, newPassword } = req.body;
      if (!email || !code || !newPassword) {
        return res.status(400).json({ message: "모든 필드가 필요합니다." });
      }

      const reset = req.session.passwordReset;
      if (!reset || reset.email !== email || reset.code !== code) {
        return res.status(400).json({ message: "유효하지 않은 요청입니다." });
      }

      if (Date.now() > reset.expires) {
        return res.status(400).json({ message: "인증번호가 만료되었습니다." });
      }

      // Reset password
      const user = await storage.getUserByEmail(email);
      if (!user) {
        return res.status(404).json({ message: "사용자를 찾을 수 없습니다." });
      }

      // Hash new password
      const bcrypt = require('bcryptjs');
      const hashedPassword = await bcrypt.hash(newPassword, 10);

      // Update password
      await storage.updateUser(user.id, { password: hashedPassword });

      // Clear session
      delete req.session.passwordReset;
      delete req.session.resetVerified;

      res.json({ message: "비밀번호가 재설정되었습니다." });
    } catch (error: any) {
      res.status(500).json({ message: error.message || "비밀번호 재설정에 실패했습니다." });
    }
  });

  // Development user switching functionality
  let currentTestUserId = "270a067e-d010-4aca-bc49-fc0cee248d90"; // Default to admin

  // Switch user for testing (development only)
  app.post("/api/dev/switch-user", async (req, res) => {
    try {
      const { userId } = req.body;
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      currentTestUserId = userId;
      res.json({ message: "User switched successfully", user });
    } catch (error) {
      console.error("Error switching user:", error);
      res.status(500).json({ message: "Error switching user" });
    }
  });

  // Get all test users for switching
  app.get("/api/dev/users", async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      res.json(users.map(user => ({
        id: user.id,
        name: user.name,
        nickname: user.nickname,
        userType: user.userType,
        level: user.level,
        carbonPoints: user.carbonPoints
      })));
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Error fetching users" });
    }
  });

  // Download source code endpoint (Admin only)
  app.get("/api/download/source", requireAdmin, async (req: any, res) => {
    try {
      console.log("Starting source code download request...");
      
      // Set response headers for zip download
      const timestamp = new Date().toISOString().slice(0, 10);
      const filename = `nanumteo-source-${timestamp}.zip`;
      
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      
      // Create archiver instance
      const archive = archiver('zip', {
        zlib: { level: 9 } // Sets the compression level
      });
      
      // Handle archiver errors
      archive.on('error', (err) => {
        console.error('Archiver error:', err);
        if (!res.headersSent) {
          res.status(500).json({ message: 'Archive creation failed' });
        }
      });
      
      // Handle archiver warnings
      archive.on('warning', (err) => {
        if (err.code === 'ENOENT') {
          console.warn('Archiver warning:', err);
        } else {
          console.error('Archiver error:', err);
          throw err;
        }
      });
      
      // Pipe archive data to response
      archive.pipe(res);
      
      // Get the project root directory
      const projectRoot = process.cwd();
      
      // Files and directories to include in the zip
      const filesToInclude = [
        'client/',
        'server/',
        'shared/',
        'package.json',
        'package-lock.json',
        'tsconfig.json',
        'vite.config.ts',
        'tailwind.config.ts',
        'postcss.config.js',
        'components.json',
        'drizzle.config.ts',
        'replit.md'
      ];
      
      // Files and directories to exclude
      const excludePatterns = [
        'node_modules/',
        '.git/',
        'dist/',
        'build/',
        '.next/',
        '.cache/',
        '.env',
        '.env.local',
        '.env.production',
        'cookies.txt',
        'test_session.txt',
        'test_session2.txt',
        'attached_assets/'
      ];
      
      // Add files to archive
      for (const filePattern of filesToInclude) {
        const fullPath = path.join(projectRoot, filePattern);
        
        try {
          const stats = fs.statSync(fullPath);
          
          if (stats.isDirectory()) {
            // Add entire directory with filtering
            console.log(`Adding directory: ${filePattern}`);
            
            // Use glob pattern to exclude unwanted files
            const addDirectoryWithFilter = (dirPath: string, archivePath: string) => {
              const files = fs.readdirSync(dirPath, { withFileTypes: true });
              
              for (const file of files) {
                const fullFilePath = path.join(dirPath, file.name);
                const relativePath = path.relative(projectRoot, fullFilePath);
                const archiveFilePath = path.join(archivePath, file.name);
                
                // Check if file should be excluded
                const shouldExclude = excludePatterns.some(pattern => 
                  relativePath.includes(pattern) || 
                  relativePath.startsWith(pattern) ||
                  file.name.startsWith('.')
                );
                
                if (shouldExclude) {
                  console.log(`Excluding: ${relativePath}`);
                  continue;
                }
                
                if (file.isDirectory()) {
                  addDirectoryWithFilter(fullFilePath, archiveFilePath);
                } else {
                  archive.file(fullFilePath, { name: archiveFilePath });
                }
              }
            };
            
            addDirectoryWithFilter(fullPath, filePattern);
          } else if (stats.isFile()) {
            // Add individual file
            console.log(`Adding file: ${filePattern}`);
            archive.file(fullPath, { name: filePattern });
          }
        } catch (error) {
          console.warn(`File/directory not found: ${filePattern}`);
          // Continue with other files even if some are missing
        }
      }
      
      // Finalize the archive
      console.log("Finalizing archive...");
      await archive.finalize();
      
      console.log("Source code download completed successfully");
      
    } catch (error: any) {
      console.error("Download error:", error);
      if (!res.headersSent) {
        res.status(500).json({ message: "소스코드 다운로드 중 오류가 발생했습니다." });
      }
    }
  });

  app.get("/api/user/materials", requireAuth, async (req: any, res) => {
    try {
      const materials = await storage.getMaterialsByUser(req.session.userId);
      res.json(materials);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/user/transports", requireAuth, async (req: any, res) => {
    try {
      const transports = await storage.getTransportsByUser(req.session.userId);
      res.json(transports);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Get user monthly stats endpoint
  app.get("/api/user/stats/monthly", async (req, res) => {
    try {
      const stats = {
        totalMaterials: 5,
        totalTransports: 3,
        totalSavings: 125000,
        monthlyStats: [
          { month: "2025-01", materials: 2, carbon: 15.5, points: 450 },
          { month: "2025-02", materials: 1, carbon: 8.2, points: 250 },
          { month: "2025-03", materials: 2, carbon: 22.0, points: 550 }
        ]
      };
      res.json(stats);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Update user profile endpoint
  app.put("/api/user/profile", requireAuth, async (req: any, res) => {
    try {
      const userId = req.session.userId;
      const { name, nickname, phone, address, accountType, businessNumber, businessName, representativeName } = req.body;

      const updates: any = {
        name,
        nickname,
        phone,
        address,
      };

      // 계정 타입 업데이트
      if (accountType !== undefined) {
        updates.accountType = accountType;
      }

      // 사업자 정보 업데이트
      if (accountType === 'business') {
        updates.businessNumber = businessNumber;
        updates.businessName = businessName;
        updates.representativeName = representativeName;
      } else if (accountType === 'individual') {
        // 개인회원으로 변경 시 사업자 정보 제거
        updates.businessNumber = null;
        updates.businessName = null;
        updates.representativeName = null;
      }

      const updatedUser = await storage.updateUser(userId, updates);

      if (!updatedUser) {
        return res.status(404).json({ message: "사용자를 찾을 수 없습니다" });
      }

      const { password, ...userWithoutPassword } = updatedUser;
      res.json(userWithoutPassword);
    } catch (error: any) {
      console.error("Profile update error:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Materials routes
  app.get("/api/materials", async (req, res) => {
    try {
      const { category, location, radius, condition, minQuantity, maxQuantity, dateRange, sortBy } = req.query;
      
      const filters = {
        category: category as string,
        location: location as string,
        radius: radius ? parseInt(radius as string) : undefined,
        condition: condition ? (condition as string).split(',') : undefined,
        minQuantity: minQuantity ? parseFloat(minQuantity as string) : undefined,
        maxQuantity: maxQuantity ? parseFloat(maxQuantity as string) : undefined,
        dateRange: dateRange as string,
        sortBy: sortBy as string || 'latest',
      };

      const materials = await storage.getMaterials(filters);
      res.json(materials);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/materials", requireAuth, async (req: any, res) => {
    try {
      console.log("Received material data:", req.body); // Debug log
      
      const materialData = insertMaterialSchema.parse({
        ...req.body,
        userId: req.session.userId,
      });

      console.log("Parsed material data:", materialData); // Debug log

      const material = await storage.createMaterial(materialData);
      
      // Award points to user
      await storage.createPointTransaction({
        userId: req.session.userId,
        type: "earned",
        amount: material.points,
        source: "material_share",
        sourceId: material.id,
        description: `나눔 등록: ${material.title}`,
      });

      res.json(material);
    } catch (error: any) {
      console.error("Material creation error:", error); // Debug log
      if (error.name === "ZodError") {
        return res.status(400).json({ message: fromZodError(error).toString() });
      }
      res.status(400).json({ message: error.message });
    }
  });

  app.get("/api/materials/:id", async (req, res) => {
    try {
      console.log("Getting material by ID:", req.params.id); // Debug log
      const material = await storage.getMaterial(req.params.id);
      console.log("Material retrieved:", material); // Debug log
      if (!material) {
        return res.status(404).json({ message: "Material not found" });
      }
      res.json(material);
    } catch (error: any) {
      console.error("Error getting material:", error); // Debug log
      res.status(500).json({ message: error.message });
    }
  });

  // Update material endpoint with image support
  app.put("/api/materials/:id", requireAuth, async (req: any, res) => {
    try {
      const materialId = req.params.id;
      const userId = req.session.userId;
      
      // Check if material exists and belongs to user
      const existingMaterial = await storage.getMaterial(materialId);
      if (!existingMaterial) {
        return res.status(404).json({ message: "자재를 찾을 수 없습니다." });
      }
      
      if (existingMaterial.userId !== userId) {
        return res.status(403).json({ message: "권한이 없습니다." });
      }

      let materialData: any = {};
      let imagesToDelete: string[] = [];

      // Handle both JSON and FormData requests
      if (req.headers['content-type']?.includes('application/json')) {
        // JSON request
        materialData = insertMaterialSchema.partial().parse(req.body);
        imagesToDelete = req.body.imagesToDelete || [];
      } else {
        // FormData request - parse manually for now
        // In production, use multer or similar middleware
        materialData = {
          title: req.body.title,
          category: req.body.category,
          customMaterial: req.body.customMaterial,
          condition: req.body.condition,
          volume: req.body.volume,
          description: req.body.description,
          specifications: req.body.specifications,
          pickupLocation: req.body.pickupLocation,
          contactInfo: req.body.contactInfo,
          availableUntil: req.body.availableUntil ? new Date(req.body.availableUntil) : null,
        };

        if (req.body.imagesToDelete) {
          try {
            imagesToDelete = JSON.parse(req.body.imagesToDelete);
          } catch (e) {
            console.error('Error parsing imagesToDelete:', e);
            imagesToDelete = [];
          }
        }
      }

      // Process image updates
      let updatedImages = existingMaterial.images || [];
      
      // Remove deleted images
      if (imagesToDelete.length > 0) {
        updatedImages = updatedImages.filter((img: string) => !imagesToDelete.includes(img));
      }

      // For new images, we use placeholder URLs for now
      // In production, you'd upload to cloud storage and get real URLs
      // Check if there are new image files (in FormData case)
      if (req.files && req.files.newImages) {
        const newImageFiles = Array.isArray(req.files.newImages) ? req.files.newImages : [req.files.newImages];
        const newImageUrls = newImageFiles.map((_: any, index: number) => 
          `https://via.placeholder.com/400x300?text=Material+Image+${Date.now()}+${index}`
        );
        updatedImages = [...updatedImages, ...newImageUrls];
      }

      // Update material with new image list
      materialData.images = updatedImages;
      
      const updatedMaterial = await storage.updateMaterial(materialId, materialData);
      
      res.json(updatedMaterial);
    } catch (error: any) {
      console.error("Material update error:", error);
      if (error.name === "ZodError") {
        return res.status(400).json({ message: fromZodError(error).toString() });
      }
      res.status(500).json({ message: error.message });
    }
  });

  // Delete material endpoint  
  app.delete("/api/materials/:id", requireAuth, async (req: any, res) => {
    try {
      const materialId = req.params.id;
      const userId = req.session.userId;
      
      // Check if material exists and belongs to user
      const material = await storage.getMaterial(materialId);
      if (!material) {
        return res.status(404).json({ message: "자재를 찾을 수 없습니다." });
      }
      
      if (material.userId !== userId) {
        return res.status(403).json({ message: "권한이 없습니다." });
      }
      
      const deleted = await storage.deleteMaterial(materialId);
      if (deleted) {
        res.json({ message: "자재가 성공적으로 삭제되었습니다." });
      } else {
        res.status(500).json({ message: "자재 삭제에 실패했습니다." });
      }
    } catch (error: any) {
      console.error("Material deletion error:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Get material for editing
  app.get("/api/materials/:id/edit", requireAuth, async (req: any, res) => {
    try {
      const materialId = req.params.id;
      let userId = req.session.userId;
      
      // Development fallback - use current test user if no session
      if (!userId && process.env.NODE_ENV === "development") {
        userId = currentTestUserId;
        console.log("Using development test user:", userId);
      }
      
      console.log("Fetching material for edit - ID:", materialId, "User:", userId);
      
      const material = await storage.getMaterial(materialId);
      console.log("Found material:", material);
      
      if (!material) {
        console.log("Material not found for ID:", materialId);
        return res.status(404).json({ message: "자재를 찾을 수 없습니다." });
      }
      
      console.log("Material userId:", material.userId, "Request userId:", userId);
      
      if (material.userId !== userId) {
        console.log("Access denied - material belongs to different user");
        return res.status(403).json({ message: "권한이 없습니다." });
      }
      
      console.log("Returning material for edit:", material);
      res.json(material);
    } catch (error: any) {
      console.error("Material edit fetch error:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Material Request routes (매칭 시스템)
  app.post("/api/materials/:id/request", requireAuth, async (req: any, res) => {
    try {
      const materialId = req.params.id;
      
      // 자재 확인
      const material = await storage.getMaterial(materialId);
      if (!material) {
        return res.status(404).json({ message: "자재를 찾을 수 없습니다." });
      }

      // 자신의 자재에 요청할 수 없음
      if (material.userId === req.session.userId) {
        return res.status(400).json({ message: "자신의 자료에는 요청할 수 없습니다." });
      }

      const requestData = insertMaterialRequestSchema.parse({
        materialId,
        requesterId: req.session.userId,
        providerId: material.userId,
        message: req.body.message,
        requesterLocation: req.body.requesterLocation,
        requestedQuantity: req.body.requestedQuantity || material.volume,
      });

      const materialRequest = await storage.createMaterialRequest(requestData);
      res.json(materialRequest);
    } catch (error: any) {
      console.error("Material request creation error:", error);
      if (error.name === "ZodError") {
        return res.status(400).json({ message: fromZodError(error).toString() });
      }
      res.status(500).json({ message: error.message });
    }
  });

  // 받은 나눔 요청 목록 (자재 제공자용)
  app.get("/api/requests/received", requireAuth, async (req: any, res) => {
    try {
      const requests = await storage.getMaterialRequests(req.session.userId, 'provider');
      res.json(requests);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // 보낸 나눔 요청 목록 (자재 요청자용)
  app.get("/api/requests/sent", requireAuth, async (req: any, res) => {
    try {
      const requests = await storage.getMaterialRequests(req.session.userId, 'requester');
      res.json(requests);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // 나눔 요청 승인/거절
  app.put("/api/requests/:id/status", requireAuth, async (req: any, res) => {
    try {
      const requestId = req.params.id;
      const { status, notes } = req.body;

      // 요청 확인 및 권한 검증
      const materialRequest = await storage.getMaterialRequest(requestId);
      if (!materialRequest) {
        return res.status(404).json({ message: "요청을 찾을 수 없습니다." });
      }

      if (materialRequest.providerId !== req.session.userId) {
        return res.status(403).json({ message: "권한이 없습니다." });
      }

      await storage.updateMaterialRequestStatus(requestId, status, notes);

      // 요청이 승인되면 자재 상태 업데이트
      if (status === 'approved') {
        await storage.updateMaterialStatus(materialRequest.materialId, 'reserved');
        
        // 요청자에게 탄소 포인트 지급
        const material = await storage.getMaterial(materialRequest.materialId);
        if (material) {
          await storage.createPointTransaction({
            userId: materialRequest.requesterId,
            type: "earned",
            amount: material.points,
            source: "material_share",
            sourceId: material.id,
            description: `나눔 받기: ${material.title}`,
          });
        }
      }

      res.json({ message: "요청이 처리되었습니다." });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Transport routes
  app.post("/api/transport/request", requireAuth, async (req: any, res) => {
    try {
      const transportData = insertTransportRequestSchema.parse({
        ...req.body,
        requesterId: req.session.userId,
      });

      const transport = await storage.createTransportRequest(transportData);
      res.json(transport);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.get("/api/transport/:id", async (req, res) => {
    try {
      const transport = await storage.getTransportRequest(req.params.id);
      if (!transport) {
        return res.status(404).json({ message: "Transport request not found" });
      }
      
      // Include material information
      const material = await storage.getMaterial(transport.materialId);
      res.json({ ...transport, material });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Shop routes
  app.get("/api/shop/items", async (req, res) => {
    try {
      const { category } = req.query;
      const items = await storage.getShopItems(category as string);
      res.json(items);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/shop/redeem/:itemId", requireAuth, async (req: any, res) => {
    try {
      const item = await storage.getShopItem(req.params.itemId);
      if (!item) {
        return res.status(404).json({ message: "Item not found" });
      }

      if (!item.available || (item.stock !== null && item.stock <= 0)) {
        return res.status(400).json({ message: "Item not available" });
      }

      const user = await storage.getUser(req.session.userId);
      if (!user || (user.carbonPoints || 0) < item.pointsCost) {
        return res.status(400).json({ message: "Insufficient points" });
      }

      // Deduct points and create transaction
      await storage.createPointTransaction({
        userId: req.session.userId,
        type: "spent",
        amount: item.pointsCost,
        source: "shop_purchase",
        sourceId: item.id,
        description: `포인트샵 구매: ${item.name}`,
      });

      // Update stock if applicable
      if (item.stock !== null) {
        await storage.updateShopItemStock(item.id, item.stock - 1);
      }

      res.json({ message: "Item redeemed successfully" });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Reviews routes
  app.post("/api/materials/:materialId/reviews", requireAuth, async (req: any, res) => {
    try {
      const reviewData = insertReviewSchema.parse({
        ...req.body,
        materialId: req.params.materialId,
        reviewerId: req.session.userId,
      });

      const review = await storage.createReview(reviewData);
      res.json(review);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // Search suggestions endpoint
  app.get("/api/search/suggestions", async (req, res) => {
    try {
      const query = req.query.q as string;
      if (!query || query.length < 2) {
        return res.json([]);
      }

      // Get material suggestions
      const materials = await storage.getAllMaterials();
      const suggestions = [];

      // Material name suggestions
      const materialSuggestions = materials
        .filter(m => m.title && m.title.toLowerCase().includes(query.toLowerCase()))
        .slice(0, 5)
        .map(m => ({
          id: `material-${m.id}`,
          text: m.title,
          type: "material" as const,
          count: 1
        }));

      // Category suggestions
      const categories = ["토목자재", "건축자재", "인테리어자재", "조경자재", "기타"];
      const categorySuggestions = categories
        .filter(c => c.toLowerCase().includes(query.toLowerCase()))
        .map(c => ({
          id: `category-${c}`,
          text: c,
          type: "category" as const,
          count: materials.filter(m => m.category === c).length
        }));

      // Location suggestions (based on existing materials)
      const locationSuggestions = materials
        .filter(m => m.location?.address && m.location.address.toLowerCase().includes(query.toLowerCase()))
        .slice(0, 3)
        .map(m => ({
          id: `location-${m.id}`,
          text: m.location!.address,
          type: "location" as const,
          count: 1
        }));

      suggestions.push(...materialSuggestions, ...categorySuggestions, ...locationSuggestions);
      
      res.json(suggestions.slice(0, 8));
    } catch (error: any) {
      console.error("Search suggestions error:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Popular searches endpoint
  app.get("/api/search/popular", async (req, res) => {
    try {
      // Return popular search terms based on material categories and common items
      const popularSearches = [
        "철근",
        "시멘트",
        "벽돌",
        "목재",
        "타일",
        "보온재",
        "건축자재",
        "토목자재"
      ];
      
      res.json(popularSearches);
    } catch (error: any) {
      console.error("Popular searches error:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Stats routes
  app.get("/api/stats", async (req, res) => {
    try {
      const stats = await storage.getStats();
      res.json(stats);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // AI analysis routes
  app.post("/api/materials/analyze", requireAuth, async (req: any, res) => {
    try {
      const { imageBase64, materialType, condition, weight, volume } = req.body;
      
      if (!imageBase64) {
        return res.status(400).json({ message: "이미지가 필요합니다" });
      }

      const analysis = await analyzeMaterialImage(imageBase64);
      const recommendations = await generateRecyclingRecommendations(
        materialType || analysis.materialType,
        condition,
        weight,
        volume
      );

      res.json({
        ...analysis,
        recommendations: [...analysis.recommendations, ...recommendations].slice(0, 8)
      });
    } catch (error: any) {
      console.error("AI 분석 오류:", error);
      res.status(500).json({ message: "AI 분석 중 오류가 발생했습니다" });
    }
  });

  app.post("/api/materials/recommendations", requireAuth, async (req: any, res) => {
    try {
      const { materialType, condition, weight, volume } = req.body;
      
      const recommendations = await generateRecyclingRecommendations(
        materialType,
        condition,
        weight || 0,
        volume || 0
      );

      res.json({ recommendations });
    } catch (error: any) {
      console.error("추천 생성 오류:", error);
      res.status(500).json({ message: "추천 생성 중 오류가 발생했습니다" });
    }
  });

  // Enhanced recycling recommendation routes
  app.post("/api/recycling/custom-plan", requireAuth, async (req: any, res) => {
    try {
      const { materials } = req.body;
      
      if (!materials || !Array.isArray(materials) || materials.length === 0) {
        return res.status(400).json({ message: "자재 목록이 필요합니다." });
      }

      const plan = await generateCustomRecyclingPlan(materials);
      
      res.json(plan);
    } catch (error: any) {
      console.error("맞춤 재활용 계획 생성 오류:", error);
      res.status(500).json({ message: "맞춤 재활용 계획 생성 중 오류가 발생했습니다." });
    }
  });

  app.post("/api/recycling/detailed-recommendations", requireAuth, async (req: any, res) => {
    try {
      const { materialType, condition, weight, volume } = req.body;
      
      if (!materialType || !condition || !weight || !volume) {
        return res.status(400).json({ message: "모든 필드가 필요합니다." });
      }

      const recommendations = await generateRecyclingRecommendations(
        materialType,
        condition,
        parseFloat(weight),
        parseFloat(volume)
      );
      
      res.json({ 
        success: true,
        recommendations,
        materialInfo: {
          type: materialType,
          condition,
          weight: parseFloat(weight),
          volume: parseFloat(volume)
        }
      });
    } catch (error: any) {
      console.error("상세 재활용 추천 생성 오류:", error);
      res.status(500).json({ message: "상세 재활용 추천 생성 중 오류가 발생했습니다." });
    }
  });

  // 토스페이먼츠 결제 준비 API
  app.post("/api/create-payment", requireAuth, async (req: any, res) => {
    try {
      const { amount, transportId } = req.body;
      const user = await storage.getUser(req.session.userId);
      
      // 토스페이먼츠 결제 정보 생성
      const paymentData = {
        orderId: `transport_${transportId}_${Date.now()}`,
        amount: Math.round(amount),
        orderName: "폐자재 운반 서비스",
        customerName: user?.nickname || user?.name || "사용자",
        customerEmail: user?.email || "",
        successUrl: `${req.get('origin') || 'http://localhost:5000'}/payment/success`,
        failUrl: `${req.get('origin') || 'http://localhost:5000'}/payment/fail`,
      };

      // 실제 토스페이먼츠 API 호출 대신 모의 응답
      const mockPaymentResponse = {
        paymentKey: `payment_${Date.now()}`,
        orderId: paymentData.orderId,
        amount: paymentData.amount,
        status: "READY",
        checkoutUrl: `/checkout-mock/${transportId}?amount=${amount}&orderId=${paymentData.orderId}`,
      };

      // Update transport request with payment info
      if (transportId) {
        await storage.updateTransportPayment(transportId, mockPaymentResponse.paymentKey);
      }

      res.json(mockPaymentResponse);
    } catch (error: any) {
      res.status(500).json({ message: "결제 준비 중 오류가 발생했습니다: " + error.message });
    }
  });

  // 토스페이먼츠 결제 승인 API
  app.post("/api/confirm-payment", async (req, res) => {
    try {
      const { paymentKey, orderId, amount } = req.body;

      // 실제 토스페이먼츠 승인 API 호출 대신 모의 승인
      const mockConfirmResponse = {
        paymentKey,
        orderId,
        amount,
        status: "DONE",
        approvedAt: new Date().toISOString(),
        method: "카드",
        card: {
          company: "신한카드",
          number: "1234****",
        },
      };

      // Extract transportId from orderId
      const transportId = orderId.split('_')[1];
      if (transportId) {
        await storage.updateTransportStatus(transportId, "assigned");
      }

      res.json(mockConfirmResponse);
    } catch (error: any) {
      res.status(500).json({ message: "결제 승인 중 오류가 발생했습니다: " + error.message });
    }
  });

  // 결제 성공 페이지 리디렉션
  app.get("/payment/success", (req, res) => {
    res.redirect("/dashboard?payment=success");
  });

  // 결제 실패 페이지 리디렉션
  app.get("/payment/fail", (req, res) => {
    res.redirect("/dashboard?payment=fail");
  });

  // Admin routes (using the correct requireAdmin middleware defined above)

  app.get("/api/admin/stats", requireAdmin, async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      const materials = await storage.getAllMaterials();
      const shopItems = await storage.getAllShopItems();
      
      const totalCarbonSaved = materials.reduce((sum, material) => 
        sum + parseFloat(material.carbonSavings || "0"), 0
      );

      res.json({
        totalUsers: users.length,
        totalMaterials: materials.length,
        totalShopItems: shopItems.length,
        totalCarbonSaved: totalCarbonSaved.toFixed(2),
      });
    } catch (error) {
      console.error("Error fetching admin stats:", error);
      res.status(500).json({ message: "Failed to fetch admin stats" });
    }
  });

  app.get("/api/admin/users", requireAdmin, async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      res.json(users);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  // User statistics for admin dashboard
  app.get("/api/admin/user-stats", requireAdmin, async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      const materials = await storage.getAllMaterials();
      const requests = await storage.getAllMaterialRequests();
      
      const userStats: { [userId: string]: any } = {};
      
      // Calculate statistics for each user
      for (const user of users) {
        const userMaterials = materials.filter(m => m.userId === user.id);
        const userRequests = requests.filter((r: any) => r.requesterId === user.id);
        const completedRequests = requests.filter((r: any) => r.requesterId === user.id && r.status === 'approved');
        
        userStats[user.id] = {
          materialCount: userMaterials.length,
          requestCount: userRequests.length,
          completedRequests: completedRequests.length,
          recentMaterials: userMaterials
            .sort((a, b) => new Date(b.createdAt || '').getTime() - new Date(a.createdAt || '').getTime())
            .slice(0, 5)
        };
      }
      
      res.json(userStats);
    } catch (error: any) {
      console.error("Error fetching user stats:", error);
      res.status(500).json({ message: "Failed to fetch user statistics" });
    }
  });

  app.post("/api/admin/users/:userId/:action", requireAdmin, async (req, res) => {
    try {
      const { userId, action } = req.params;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const updatedUser = await storage.updateUser(userId, {
        isEmailVerified: action === "activate"
      });

      res.json({ message: "User status updated successfully", user: updatedUser });
    } catch (error) {
      console.error("Error updating user status:", error);
      res.status(500).json({ message: "Failed to update user status" });
    }
  });

  // Promote current user to admin (for development/setup purposes)
  app.post("/api/auth/promote-to-admin", requireAuth, async (req, res) => {
    try {
      const userId = req.session?.userId;
      if (!userId) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Update user to admin
      const updatedUser = await storage.updateUser(userId, {
        userType: "admin"
      });

      res.json({ 
        message: "Successfully promoted to admin", 
        user: {
          ...updatedUser,
          password: undefined // Don't return password
        }
      });
    } catch (error) {
      console.error("Error promoting user to admin:", error);
      res.status(500).json({ message: "Failed to promote user to admin" });
    }
  });

  app.get("/api/admin/shop-items", requireAdmin, async (req, res) => {
    try {
      const shopItems = await storage.getAllShopItems();
      res.json(shopItems);
    } catch (error) {
      console.error("Error fetching shop items:", error);
      res.status(500).json({ message: "Failed to fetch shop items" });
    }
  });

  app.post("/api/admin/shop-items", requireAdmin, async (req, res) => {
    try {
      const shopItemData = req.body;
      const shopItem = await storage.createShopItem(shopItemData);
      res.status(201).json(shopItem);
    } catch (error) {
      console.error("Error creating shop item:", error);
      res.status(500).json({ message: "Failed to create shop item" });
    }
  });

  app.put("/api/admin/shop-items/:id", requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const updateData = req.body;
      const shopItem = await storage.updateShopItem(id, updateData);
      
      if (!shopItem) {
        return res.status(404).json({ message: "Shop item not found" });
      }
      
      res.json(shopItem);
    } catch (error) {
      console.error("Error updating shop item:", error);
      res.status(500).json({ message: "Failed to update shop item" });
    }
  });

  app.delete("/api/admin/shop-items/:id", requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const success = await storage.deleteShopItem(id);
      
      if (!success) {
        return res.status(404).json({ message: "Shop item not found" });
      }
      
      res.json({ message: "Shop item deleted successfully" });
    } catch (error) {
      console.error("Error deleting shop item:", error);
      res.status(500).json({ message: "Failed to delete shop item" });
    }
  });

  // Material Request Routes - 나눔 요청 시스템
  app.post("/api/material-requests", requireAuth, async (req: any, res) => {
    try {
      console.log("Material request payload:", req.body); // Debug log
      
      const requestData = insertMaterialRequestSchema.parse({
        ...req.body,
        requesterId: req.session.userId,
        status: "pending",
      });
      
      // Check if material exists and is available
      const material = await storage.getMaterial(requestData.materialId);
      if (!material) {
        return res.status(404).json({ message: "자재를 찾을 수 없습니다." });
      }
      
      if (material.status !== "available") {
        return res.status(400).json({ message: "현재 나눔 불가능한 자재입니다." });
      }
      
      // Check if requested quantity is available
      const availableQuantity = parseFloat(material.volume);
      const requestedQuantity = requestData.requestedQuantity ? parseFloat(requestData.requestedQuantity.toString()) : 0;
      
      if (requestedQuantity > availableQuantity) {
        return res.status(400).json({ 
          message: `요청 수량이 보유 수량을 초과합니다. (보유: ${availableQuantity}개, 요청: ${requestedQuantity}개)` 
        });
      }
      
      // Prevent self-request
      if (material.userId === req.session.userId) {
        return res.status(400).json({ message: "본인이 등록한 자재는 요청할 수 없습니다." });
      }
      
      const materialRequest = await storage.createMaterialRequest(requestData);
      res.status(201).json(materialRequest);
    } catch (error: any) {
      console.error("Material request error:", error);
      if (error.name === "ZodError") {
        return res.status(400).json({ message: fromZodError(error).toString() });
      }
      res.status(500).json({ message: error.message || "나눔 요청 중 오류가 발생했습니다." });
    }
  });

  // Get user's requests (both made and received)
  app.get("/api/material-requests", requireAuth, async (req: any, res) => {
    try {
      const userId = req.session.userId;
      const type = req.query.type; // 'sent' or 'received'
      
      if (type === "sent") {
        const sentRequests = await storage.getMaterialRequestsByRequester(userId);
        res.json(sentRequests);
      } else if (type === "received") {
        const receivedRequests = await storage.getMaterialRequestsByProvider(userId);
        res.json(receivedRequests);
      } else {
        // Get all requests for the user
        const [sentRequests, receivedRequests] = await Promise.all([
          storage.getMaterialRequestsByRequester(userId),
          storage.getMaterialRequestsByProvider(userId)
        ]);
        res.json({ sent: sentRequests, received: receivedRequests });
      }
    } catch (error: any) {
      console.error("Get material requests error:", error);
      res.status(500).json({ message: "요청 목록을 가져오는 중 오류가 발생했습니다." });
    }
  });

  // Update request status (approve/reject)
  app.put("/api/requests/:id/status", requireAuth, async (req: any, res) => {
    try {
      const requestId = req.params.id;
      const { status, notes } = req.body;
      const userId = req.session.userId;
      
      // Validate status
      if (!["approved", "rejected", "completed"].includes(status)) {
        return res.status(400).json({ message: "유효하지 않은 상태입니다." });
      }
      
      // Get the request to verify ownership
      const materialRequest = await storage.getMaterialRequest(requestId);
      if (!materialRequest) {
        return res.status(404).json({ message: "요청을 찾을 수 없습니다." });
      }
      
      // Only provider can approve/reject, only requester can mark as completed
      if (status === "completed" && materialRequest.requesterId !== userId) {
        return res.status(403).json({ message: "요청자만 완료 처리할 수 있습니다." });
      }
      
      if (["approved", "rejected"].includes(status) && materialRequest.providerId !== userId) {
        return res.status(403).json({ message: "자재 제공자만 승인/거절할 수 있습니다." });
      }
      
      // Update request status
      const updatedRequest = await storage.updateMaterialRequestStatus(requestId, status, notes);
      
      // If request is approved, update material status to "shared"
      if (status === "approved") {
        console.log(`Updating material ${materialRequest.materialId} status to "shared"`);
        await storage.updateMaterialStatus(materialRequest.materialId, "shared");
        console.log(`Material ${materialRequest.materialId} status updated successfully`);
      }
      
      res.json(updatedRequest);
    } catch (error: any) {
      console.error("Update request status error:", error);
      res.status(500).json({ message: error.message || "요청 상태 업데이트 중 오류가 발생했습니다." });
    }
  });

  // Transport cost calculation
  app.post("/api/transport/calculate-cost", async (req, res) => {
    try {
      const { pickup, delivery, vehicleType = "medium" } = req.body;
      
      if (!pickup || !delivery) {
        return res.status(400).json({ message: "픽업 및 배송 위치가 필요합니다." });
      }
      
      const calculation = await calculateTransportCost(pickup, delivery, vehicleType);
      res.json(calculation);
    } catch (error: any) {
      console.error("Transport cost calculation error:", error);
      res.status(500).json({ message: "운반비 계산 중 오류가 발생했습니다." });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
