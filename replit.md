# Construction Material Sharing Platform (나눔터)

## Overview

나눔터 is a full-stack web application designed for sharing construction waste materials, promoting a circular economy and environmental sustainability. It functions as a location-based marketplace where users can register and request construction materials via an interactive map. The platform automatically calculates distance-based transport costs, which are paid by requesters, streamlining material exchange and fostering environmental responsibility.

## User Preferences

Preferred communication style: Simple, everyday language.
Language: All explanations and responses should be in Korean, regardless of the language used in user commands.

## System Architecture

### Frontend
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite
- **UI**: Shadcn/ui (Radix UI primitives), Tailwind CSS
- **Routing**: Wouter
- **State Management**: TanStack Query
- **Form Management**: React Hook Form with Zod validation

### Backend
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript
- **API**: RESTful
- **Session Management**: Express sessions with PostgreSQL store

### Database
- **Type**: PostgreSQL (configured for Neon serverless)
- **ORM**: Drizzle ORM
- **Migrations**: Drizzle Kit
- **Schema**: Shared (`shared/schema.ts`)
- **Core Entities**: Users, Materials, Transport Requests, Payment Integration, Location Services, Carbon Credits.

### Core Business Flow
The platform facilitates material registration, map-based discovery, automatic distance and cost calculation for transport, integrated payment processing, and coordination of material pickup/delivery.

### Key Features
- **Unified User System**: All users can register and request materials.
- **Material Categories**: 토목자재, 건축자재, 인테리어자재, 조경자재, 기타 (with custom input).
- **Authentication**: Session-based with PostgreSQL.
- **AI-Based Recycling Recommendation**: Provides detailed recycling guides and environmental impact analysis.
- **Enhanced UI/UX**: Interactive map visualization with category-specific markers, detailed popups, and improved material registration forms.
- **Integrated Dashboard**: Comprehensive user-specific dashboard with statistics and activity overview.
- **Material Editing**: Dedicated page for editing registered materials.
- **Administrator Role System**: Admin dashboard for managing shop items, users, and system statistics.
- **Carbon Credit System**: Calculates carbon savings, awards points, and tracks user levels based on environmental contributions.
- **PWA Support**: Progressive Web App with manifest.json, service worker, and install prompt for Android app-like experience.

## Deployment

### GitHub Repository
- **URL**: https://github.com/jimkanama/nanumteo
- **Branch**: main

### Cloudflare Pages (Frontend)
- **URL**: https://nanumteo.pages.dev
- **Config**: `wrangler.toml` (project settings, build config)
- **Build Output**: `dist/public/`
- **SPA Routing**: `client/public/_redirects` for client-side routing
- **Security Headers**: `client/public/_headers` with security/cache configurations

### Architecture Note (Frontend/Backend Split)
- **Frontend**: Deployed to Cloudflare Pages as static files. No server-side rendering.
- **Backend**: Runs on Replit (Express.js + PostgreSQL). Not deployed to Cloudflare.
- **API Connection**: The frontend expects API endpoints at the same origin (`/api/*`). When using Cloudflare Pages independently, the frontend cannot reach the Replit backend API.
- **Full-Stack Production**: For a fully independent production deployment, either:
  1. Host the backend separately (e.g., Railway, Fly.io) and configure CORS + API base URL, or
  2. Convert Express routes to Cloudflare Workers (requires significant refactoring of sessions, filesystem, bcrypt dependencies).

### Manual Cloudflare Deployment
```bash
npx vite build
CLOUDFLARE_ACCOUNT_ID=<id> CLOUDFLARE_API_TOKEN=<token> npx wrangler pages deploy dist/public --project-name nanumteo --branch main
```

## External Dependencies

### Payment Processing
- **Toss Payments**: For transport services.

### Database
- **Neon PostgreSQL**: Serverless PostgreSQL.

### UI Components
- **Radix UI**: Accessible component primitives.
- **Lucide React**: Icon library.
- **Class Variance Authority**: Component variant management.
- **Tailwind Merge**: Utility class merging.