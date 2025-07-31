# Construction Material Sharing Platform (나눔터)

## Overview

This is a full-stack web application for sharing construction waste materials, promoting circular economy and environmental sustainability. The platform allows users to upload, share, and request construction materials while earning carbon credits and points. It features a React frontend with TypeScript, Express.js backend, PostgreSQL database with Drizzle ORM, and Stripe payment integration.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite for fast development and optimized builds
- **UI Framework**: Shadcn/ui components built on Radix UI primitives
- **Styling**: Tailwind CSS with custom CSS variables for theming
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack Query (React Query) for server state management
- **Form Management**: React Hook Form with Zod validation

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **API Pattern**: RESTful API design
- **Session Management**: Express sessions with PostgreSQL store
- **Payment Processing**: Stripe integration for transport payments

### Database Layer
- **Database**: PostgreSQL (configured for Neon serverless)
- **ORM**: Drizzle ORM with type-safe queries
- **Migration Strategy**: Drizzle Kit for schema migrations
- **Schema Location**: Shared between frontend and backend (`shared/schema.ts`)

## Key Components

### Core Entities
1. **Users**: Authentication, carbon points, and user levels (bronze/silver/gold/platinum)
2. **Materials**: Construction waste items with categories, conditions, and carbon savings calculations
3. **Transport Requests**: Delivery coordination between users with payment integration
4. **Shop Items**: Point redemption system for eco-friendly rewards
5. **Reviews**: User feedback system for materials and transactions
6. **Recycling Recommendations**: AI-generated personalized recycling suggestions with environmental and economic impact analysis

### Material Categories
- 토목자재 (Civil Engineering Materials)
- 건축자재 (Building Materials)
- 인테리어자재 (Interior Materials)
- 조경자재 (Landscaping Materials)
- 기타 (Others) - with custom input field for specific material names

### Authentication System
- Session-based authentication with PostgreSQL session store
- Unified user registration system (no user type selection required)
- All new users default to 'user' type with full platform access
- Admin users maintain separate access to administrative features

### Database Integration (Completed 2025-07-30)
- ✅ PostgreSQL database fully integrated with Neon serverless
- ✅ Complete schema with all tables: users, materials, transport_requests, shop_items, point_transactions, reviews, recycling_recommendations
- ✅ Drizzle ORM with type-safe queries and relations
- ✅ DatabaseStorage class replacing in-memory storage
- ✅ All CRUD operations working with persistent data
- ✅ Sample data initialization and foreign key constraints validated

### AI-Based Recycling Recommendation System (Completed 2025-07-30)
- ✅ Enhanced OpenAI service with advanced recycling analysis
- ✅ Single material recommendation API with detailed step-by-step guides
- ✅ Multi-material custom recycling plan generation
- ✅ Environmental impact calculation (carbon savings, waste reduction, energy savings)
- ✅ Economic benefit analysis (cost savings, potential revenue)
- ✅ Comprehensive UI components for recycling recommendations display
- ✅ Dedicated AI recycling guide page (/recycling-guide)
- ✅ Integration with existing material analysis workflow

### Unified User System (Completed 2025-07-31)
- ✅ Unified user types: removed donor/beneficiary distinction, all users are now 'user' type
- ✅ Simplified navigation: all users can access both "폐자재 등록" and "폐자재 찾기" functionality
- ✅ Removed user type selection from registration form
- ✅ Updated database schema to use unified user_type enum (user, admin only)
- ✅ Migrated existing users from donor/beneficiary to unified 'user' type
- ✅ Material category restructuring: changed from construction-specific to broader categories
  - 토목자재 (Civil Engineering Materials)
  - 건축자재 (Building Materials)  
  - 인테리어자재 (Interior Materials)
  - 조경자재 (Landscaping Materials)
  - 기타 (Others) with custom input field
- ✅ Updated carbon emission factors for new material categories
- ✅ Refreshed map visualization with new category-specific markers
- ✅ Enhanced "기타" category with custom material name input field
- ✅ Changed "부피 (m³)" to "수량 (개)" throughout the application for better usability

### Enhanced UI/UX and Map Visualization (Updated 2025-07-31)
- ✅ All button text improved with bold font-weight for better readability in both active and inactive states
- ✅ Interactive map visualization with category-specific markers for all material types
- ✅ Location-based functionality: GPS location detection and radius-based filtering
- ✅ Radius control slider: adjustable search radius from 1-50km with visual circle indicator
- ✅ User location marker: animated red marker showing current position on map
- ✅ Distance calculation: Haversine formula for accurate proximity filtering
- ✅ Material request functionality directly from map with detailed information panels
- ✅ Map legend with visual guide for all marker types and usage statistics
- ✅ Enhanced TypeScript type safety without complex external dependencies

### Integrated Dashboard System (Completed 2025-07-31)
- ✅ Dashboard functionality integrated into My Page to eliminate duplicate information
- ✅ Comprehensive 6-tab interface: Dashboard, Profile, Materials, Requests, Transports, Analytics
- ✅ Centralized user statistics and activity overview in Dashboard tab
- ✅ Quick stats cards showing carbon savings, materials, requests with visual icons
- ✅ Recent activities section displaying latest materials and requests
- ✅ Unified navigation: removed separate dashboard route, updated header menu to "마이페이지"
- ✅ Platform-wide statistics integration for comparative analysis
- ✅ Enhanced user experience with reduced navigation complexity

### Dedicated Material Edit Page (Completed 2025-07-31)
- ✅ Created separate edit-material.tsx page for dedicated material editing
- ✅ Individual material editing accessible from My Page > Materials > Edit button
- ✅ Comprehensive form with all material fields: name, category, condition, quantity, description, specifications
- ✅ Location and contact information fields for pickup coordination
- ✅ Custom material name input for "기타" (Others) category
- ✅ Full validation with error handling and user feedback
- ✅ Material status display showing current active state
- ✅ Server-side API endpoints for individual material retrieval and updates
- ✅ Proper authorization checks ensuring users can only edit their own materials
- ✅ Integrated with existing material management workflow

### Administrator Role System (Completed 2025-07-30)
- ✅ Extended user type enum to include 'admin' role alongside 'donor' and 'beneficiary'
- ✅ Comprehensive admin dashboard (/admin) with tabbed interface for different management areas
- ✅ Admin-only access control middleware for sensitive routes and operations
- ✅ Shop item management: create, edit, delete, and manage inventory of point shop items
- ✅ User management: view all users, activate/deactivate accounts, monitor user statistics
- ✅ System statistics dashboard showing total users, materials, shop items, and carbon savings
- ✅ Role-based navigation showing admin dashboard for admin users in header menu
- ✅ Updated database storage interface with admin-specific CRUD operations
- ✅ Mock admin user created for development and testing purposes

### Animated Carbon Point Progress Bar System (Completed 2025-07-30)
- ✅ Created CarbonProgressBar component with framer-motion animations
- ✅ Four-tier level system: bronze (0-999P), silver (1000-4999P), gold (5000-19999P), platinum (20000P+)
- ✅ Smooth animated point counters with visual feedback
- ✅ Animated progress bars showing level progression with gradient fills
- ✅ Level benefits display showing current perks and next level previews
- ✅ Integration across key pages: user profile (/my-page), dashboard, and shop
- ✅ Responsive design with compact and detailed view options
- ✅ Real-time progress calculation showing points needed for next level
- ✅ Level badges with appropriate colors and icons for each tier

### Carbon Credit System
- Calculates carbon savings based on material type, weight, and condition
- Different emission factors for each material category
- Points awarded based on carbon savings with category-specific multipliers
- User levels determined by accumulated carbon savings

## Data Flow

### Material Upload Flow
1. User fills upload form with material details
2. Carbon savings automatically calculated based on category and weight
3. Form validation using Zod schemas
4. Image upload handling (currently mock implementation)
5. Material stored in database with calculated carbon points

### Transport Request Flow
1. User requests material pickup/delivery
2. Distance and cost calculated based on vehicle type
3. Stripe payment intent created for transport costs
4. Driver assignment and status tracking
5. Payment confirmation and completion

### Point Redemption Flow
1. User browses shop items by category
2. Point balance validation
3. Transaction processing and inventory management
4. User notification and balance update

## External Dependencies

### Payment Processing
- **Toss Payments**: Korean payment system for transport services (replacing Stripe for local market compatibility)
- **Payment Methods**: Credit/debit cards, with future support for KakaoPay and NaverPay
- **Mock Implementation**: Currently uses simulated payment flow for development/testing

### Database
- **Neon PostgreSQL**: Serverless PostgreSQL database
- **Environment Variables**: DATABASE_URL

### Development Tools
- **Replit Integration**: Vite plugins for development environment
- **Error Overlay**: Runtime error modal for development

### UI Components
- **Radix UI**: Accessible component primitives
- **Lucide React**: Icon library
- **Class Variance Authority**: Component variant management
- **Tailwind Merge**: Utility class merging

## Deployment Strategy

### Build Process
1. **Frontend**: Vite builds React app to `dist/public`
2. **Backend**: ESBuild bundles Express server to `dist/index.js`
3. **Database**: Drizzle migrations applied via `db:push` script

### Environment Configuration
- **Development**: Uses tsx for TypeScript execution and Vite dev server
- **Production**: Serves static files from Express with built React app
- **Database**: Configured for both local development and production PostgreSQL

### File Structure
- `client/`: React frontend application
- `server/`: Express backend with API routes
- `shared/`: Common TypeScript types and schemas
- `dist/`: Built application output

### Key Environment Variables
- `DATABASE_URL`: PostgreSQL connection string
- `TOSS_PAYMENTS_SECRET_KEY`: Toss Payments API key for backend (optional)
- `TOSS_PAYMENTS_CLIENT_KEY`: Toss Payments client key for frontend (optional)
- `NODE_ENV`: Environment mode (development/production)

The application uses a monorepo structure with shared TypeScript types, enabling type safety across the full stack. The architecture supports real-time features through the material sharing and transport coordination system, with plans for map integration and enhanced geolocation services.