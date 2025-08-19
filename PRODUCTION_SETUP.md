# IntentFlow Production Setup Guide

## 🚀 Phase 2 Implementation Status

### ✅ Completed Components

1. **Backend Productionization** - Enhanced API with robust data handling
2. **Graph Database Integration** - Neo4j setup for persistent storage
3. **PostgreSQL Schema** - User authentication and multi-tenancy
4. **Database Services** - Connection management and query optimization

### 🔧 Infrastructure Setup

#### Prerequisites
- Docker Desktop installed and running
- Node.js 18+ installed
- PostgreSQL client (optional, for direct database access)
- Git for version control

#### Environment Configuration

1. **Copy environment file:**
   ```bash
   cp .env.example .env
   ```

2. **Update .env with your values:**
   ```env
   # Required: Get from Google AI Studio
   GEMINI_API_KEY=your_actual_gemini_api_key_here
   
   # Database passwords (change these!)
   POSTGRES_PASSWORD=your_secure_postgres_password
   NEO4J_PASSWORD=your_secure_neo4j_password
   REDIS_PASSWORD=your_secure_redis_password
   
   # JWT secret (generate a strong random string)
   JWT_SECRET=your_256_bit_jwt_secret_here
   ```

#### Database Setup

1. **Start database services:**
   ```bash
   # Windows
   .\scripts\start-databases.bat
   
   # Or manually with Docker Compose
   docker-compose up -d
   ```

2. **Verify services are running:**
   ```bash
   docker-compose ps
   ```

3. **Setup Neo4j schema:**
   ```bash
   cd backend
   npm install
   node scripts/setup-neo4j.js
   ```

4. **Access database interfaces:**
   - **PostgreSQL**: Use any PostgreSQL client with:
     - Host: localhost:5432
     - Database: intentflow
     - User: intentflow_admin
     - Password: (from .env file)
   
   - **Neo4j Browser**: http://localhost:7474
     - Username: neo4j
     - Password: (from .env file)

#### Backend Server

1. **Install dependencies:**
   ```bash
   cd backend
   npm install
   ```

2. **Start development server:**
   ```bash
   npm start
   ```

3. **Verify server is running:**
   ```bash
   curl http://localhost:3001/api/v1/health
   ```

#### Frontend Application

1. **Install dependencies:**
   ```bash
   cd frontend
   npm install
   ```

2. **Start development server:**
   ```bash
   npm start
   ```

3. **Access application:** http://localhost:3000

## 🏗️ Architecture Overview

### Database Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   PostgreSQL    │    │      Neo4j      │    │      Redis      │
│                 │    │                 │    │                 │
│ • Users         │    │ • Knowledge     │    │ • Sessions      │
│ • Agencies      │    │   Graphs        │    │ • Cache         │
│ • Clients       │    │ • Relationships │    │ • Rate Limits   │
│ • Usage Logs    │    │ • Analytics     │    │                 │
│ • Billing       │    │                 │    │                 │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

### API Structure

```
/api/v1/
├── auth/
│   ├── POST /register
│   ├── POST /login
│   └── GET  /me
├── knowledge-graphs/
│   ├── POST /generate
│   ├── GET  /:id
│   ├── GET  /:id/similar
│   └── PATCH /:id/archive
├── agencies/
│   ├── GET /:id/knowledge-graphs
│   ├── GET /:id/users
│   └── GET /:id/stats
└── health/
    ├── GET /health
    └── GET /stats
```

### Multi-Tenant Data Model

```sql
-- Agency hierarchy
agencies (id, name, subscription_tier, settings)
    ├── users (agency_id, role, permissions)
    ├── clients (agency_id, industry, settings)
    └── knowledge_graphs (agency_id, client_id)
```

## 🔐 Authentication & Authorization

### User Roles & Permissions

1. **Owner** - Full access to agency settings, billing, users
2. **Admin** - Manage clients and graphs, view analytics
3. **User** - Create graphs and reports for assigned clients
4. **Viewer** - Read-only access to graphs and reports

### JWT Token Structure

```json
{
  "userId": "uuid",
  "email": "user@agency.com",
  "agencyId": "uuid", 
  "role": "admin",
  "iat": 1640995200,
  "exp": 1641600000
}
```

### Protected Endpoints

All `/api/v1/*` endpoints (except auth) require:
- Valid JWT token in Authorization header
- Active user account
- Appropriate permissions for the action

## 📊 Sample Data

The system includes sample data for development:

### Demo Agency
- **Name**: Demo Marketing Agency
- **Subdomain**: demo.intentflow.com
- **Subscription**: Professional

### Demo Users
1. **admin@demo.intentflow.com** (Owner)
2. **strategist@demo.intentflow.com** (Admin)  
3. **analyst@demo.intentflow.com** (User)

All demo users have password: `demo123`

### Demo Clients
1. **TechStart SaaS** - B2B SaaS project management
2. **GrowthCorp** - E-commerce sustainability platform

## 🧪 Testing the System

### 1. Authentication Flow

```bash
# Register new user
curl -X POST http://localhost:3001/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@agency.com",
    "password": "securepass123",
    "firstName": "Test",
    "lastName": "User",
    "agencyId": "550e8400-e29b-41d4-a716-446655440000",
    "role": "user"
  }'

# Login
curl -X POST http://localhost:3001/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@demo.intentflow.com",
    "password": "demo123"
  }'
```

### 2. Knowledge Graph Generation

```bash
# Generate graph with multi-tenant data
curl -X POST http://localhost:3001/api/v1/knowledge-graph/generate \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "topic": "B2B SaaS Marketing",
    "agencyId": "550e8400-e29b-41d4-a716-446655440000",
    "clientId": "550e8400-e29b-41d4-a716-446655440010",
    "industry": "B2B SaaS",
    "targetAudience": "Marketing directors in mid-size companies",
    "seedKeywords": ["marketing automation", "lead generation"]
  }'
```

### 3. Data Retrieval

```bash
# Get agency graphs
curl -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  "http://localhost:3001/api/v1/agencies/550e8400-e29b-41d4-a716-446655440000/knowledge-graphs"

# Get graph analytics
curl -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  "http://localhost:3001/api/v1/knowledge-graphs/GRAPH_ID?analytics=true"
```

## 🚀 Next Steps (Frontend Development)

1. **Component Architecture** - Modular React components
2. **Dashboard Interface** - Agency management dashboard
3. **Client Management** - CRUD operations for clients
4. **White-Label Branding** - Customizable UI themes
5. **Testing Infrastructure** - Comprehensive test suite

## 🔧 Development Commands

```bash
# Database management
docker-compose up -d          # Start all services
docker-compose down           # Stop services
docker-compose down -v        # Stop and remove data

# Backend development
cd backend
npm install                   # Install dependencies
npm start                     # Start with nodemon
npm run setup-neo4j          # Initialize Neo4j schema

# Frontend development  
cd frontend
npm install                   # Install dependencies
npm start                     # Start React dev server
npm run build                 # Production build

# Database access
docker exec -it intent-flow-mvp-postgres-1 psql -U intentflow_admin -d intentflow
docker exec -it intent-flow-mvp-neo4j-1 cypher-shell -u neo4j -p intentflow_admin
```

## 🛠️ Troubleshooting

### Common Issues

1. **Database connection failed**
   - Ensure Docker is running
   - Check port conflicts (5432, 7687, 6379)
   - Verify environment variables

2. **JWT token issues**
   - Check JWT_SECRET is set in .env
   - Verify token format: `Bearer <token>`
   - Ensure user account is active

3. **Permission denied errors**
   - Check user role and permissions
   - Verify agencyId matches in requests
   - Ensure proper JWT payload

### Health Checks

```bash
# System health
curl http://localhost:3001/api/v1/health

# Database statistics  
curl http://localhost:3001/api/v1/stats

# Docker service status
docker-compose ps
```

---

## 📝 Implementation Status

✅ **Phase 2 Core Infrastructure Complete**
- Multi-tenant PostgreSQL schema with user management
- Neo4j knowledge graph persistence and analytics  
- JWT-based authentication and role-based permissions
- Production-ready API endpoints with validation
- Database connection pooling and error handling

🚧 **Next: Frontend Component Development**
- React component architecture refactoring
- Agency dashboard and client management interface
- White-label branding system implementation