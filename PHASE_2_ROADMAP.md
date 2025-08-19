# IntentFlow Phase 2: MVP → Core Product Roadmap

## 🎯 **Objective: Production-Ready Multi-Tenant SaaS Platform**

Transform the proven MVP concept into a robust, scalable SaaS application following the technical specification from Phase 1 deliverables.

---

## 📋 **Phase 2 Development Plan**

### **1. Backend Productionization**

#### **API Refinement & Robustness**
**Current State:** Basic `/api/generate-graph` endpoint with simple topic input
**Target State:** Robust API handling complex inputs per Section 2.2.1

**Enhancements Needed:**
```javascript
// Enhanced API endpoint structure
POST /api/v1/knowledge-graph/generate
{
  "clientWebsiteUrl": "https://example.com",
  "targetAudience": "B2B SaaS CMOs aged 35-50",
  "seedKeywords": ["marketing automation", "lead generation"],
  "industry": "B2B SaaS",
  "competitorUrls": ["competitor1.com", "competitor2.com"],
  "contentGoals": ["thought leadership", "lead generation"]
}
```

**Implementation Tasks:**
- [ ] Enhanced input validation and sanitization
- [ ] Website crawling and analysis capabilities
- [ ] Competitor analysis integration
- [ ] Rate limiting and request queuing
- [ ] Error handling and retry logic
- [ ] Response caching and optimization

#### **Graph Database Integration (Neo4j)**
**Purpose:** Persistent storage and efficient querying of knowledge graphs

**Schema Design:**
```cypher
// Node types
(:Topic {id, name, group, size, description, industry, createdAt})
(:Agency {id, name, subscription, settings})
(:Client {id, name, industry, agencyId})
(:Question {id, text, intent, searchVolume})
(:Tool {id, name, category, popularity})
(:Metric {id, name, type, importance})

// Relationships
(:Topic)-[:RELATES_TO {strength, type}]->(:Topic)
(:Topic)-[:ANSWERS]->(:Question)
(:Topic)-[:USES]->(:Tool)
(:Topic)-[:MEASURES]->(:Metric)
(:Client)-[:HAS_GRAPH]->(:Topic)
```

**Implementation Tasks:**
- [ ] Neo4j Docker setup and configuration
- [ ] Node.js Neo4j driver integration
- [ ] Database schema creation and migration scripts
- [ ] Graph data persistence layer
- [ ] Efficient query optimization
- [ ] Graph versioning and history

#### **PostgreSQL Multi-Tenant Schema**
**Purpose:** User authentication, billing, and client management

**Database Schema:**
```sql
-- Agency Management
CREATE TABLE agencies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    subscription_tier VARCHAR(50) DEFAULT 'starter',
    white_label_settings JSONB,
    billing_info JSONB,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- User Management
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    agency_id UUID REFERENCES agencies(id),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(50) DEFAULT 'user',
    permissions JSONB,
    last_login TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Client Management
CREATE TABLE clients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    agency_id UUID REFERENCES agencies(id),
    name VARCHAR(255) NOT NULL,
    industry VARCHAR(100),
    website_url VARCHAR(500),
    settings JSONB,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Knowledge Graph Sessions
CREATE TABLE knowledge_graphs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id),
    agency_id UUID REFERENCES agencies(id),
    topic VARCHAR(255) NOT NULL,
    input_data JSONB,
    graph_data JSONB,
    report_data JSONB,
    neo4j_graph_id VARCHAR(255),
    created_at TIMESTAMP DEFAULT NOW()
);

-- Usage Tracking
CREATE TABLE usage_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    agency_id UUID REFERENCES agencies(id),
    user_id UUID REFERENCES users(id),
    action VARCHAR(100),
    resource_type VARCHAR(100),
    resource_id UUID,
    metadata JSONB,
    created_at TIMESTAMP DEFAULT NOW()
);
```

---

### **2. Frontend Productionization**

#### **Component Architecture Overhaul**
**Current State:** Basic React app with monolithic components
**Target State:** Modular, reusable component library

**New Component Structure:**
```
src/
├── components/
│   ├── KnowledgeGraph/
│   │   ├── KnowledgeGraphViewer.jsx
│   │   ├── GraphControls.jsx
│   │   ├── NodeDetailsPanel.jsx
│   │   └── GraphLegend.jsx
│   ├── Dashboard/
│   │   ├── AgencyDashboard.jsx
│   │   ├── ClientList.jsx
│   │   ├── QuickStats.jsx
│   │   └── RecentGraphs.jsx
│   ├── Reports/
│   │   ├── ReportViewer.jsx
│   │   ├── ReportGenerator.jsx
│   │   └── ReportExporter.jsx
│   ├── Auth/
│   │   ├── LoginForm.jsx
│   │   ├── SignupForm.jsx
│   │   └── PasswordReset.jsx
│   └── Common/
│       ├── Layout.jsx
│       ├── Navigation.jsx
│       ├── Loading.jsx
│       └── ErrorBoundary.jsx
├── pages/
│   ├── Dashboard.jsx
│   ├── ClientDetail.jsx
│   ├── GraphGenerator.jsx
│   └── Settings.jsx
├── hooks/
│   ├── useAuth.js
│   ├── useKnowledgeGraph.js
│   └── useApiClient.js
└── services/
    ├── api.js
    ├── auth.js
    └── graphData.js
```

#### **Dashboard & Client Hub Development**
**Features to Implement:**

**Agency Dashboard:**
- Client overview with recent activity
- Usage statistics and billing information
- Quick access to create new knowledge graphs
- Recent reports and graph history
- White-label branding preview

**Client Management Hub:**
- Add/edit/delete clients
- Client-specific settings and industry data
- Knowledge graph history per client
- Client performance metrics
- Report sharing and access controls

---

### **3. Multi-Tenancy & White-Labeling**

#### **White-Label Branding System**
**Features:**
```javascript
// Agency branding configuration
const brandingSettings = {
  logo: {
    primary: "https://agency.com/logo.png",
    favicon: "https://agency.com/favicon.ico",
    darkMode: "https://agency.com/logo-dark.png"
  },
  colors: {
    primary: "#2496ed",
    secondary: "#0db7ed", 
    accent: "#1e88e5",
    background: "linear-gradient(135deg, #2496ed 0%, #0db7ed 100%)"
  },
  typography: {
    fontFamily: "Inter, sans-serif",
    headingFont: "Poppins, sans-serif"
  },
  reportBranding: {
    companyName: "Agency Name",
    footer: "© 2025 Agency Name - Strategic Intelligence Report",
    contactInfo: "contact@agency.com"
  }
}
```

#### **Multi-Tenant Architecture**
- Agency-scoped data isolation
- Resource usage tracking per tenant
- Subscription tier enforcement
- Custom domain support (subdomain.intentflow.com)

---

### **4. Testing Infrastructure**

#### **Test Suite Implementation**
```
tests/
├── unit/
│   ├── components/
│   ├── services/
│   └── utils/
├── integration/
│   ├── api/
│   ├── database/
│   └── auth/
├── e2e/
│   ├── user-flows/
│   ├── dashboard/
│   └── graph-generation/
└── fixtures/
    ├── sample-graphs.json
    ├── mock-agencies.json
    └── test-data.sql
```

**Testing Technologies:**
- **Unit Tests:** Jest + React Testing Library
- **Integration Tests:** Supertest + Test containers
- **E2E Tests:** Playwright
- **API Testing:** Postman/Newman
- **Database Testing:** Jest + Test database

---

## 🚀 **Implementation Priority Order**

### **Week 1-2: Foundation**
1. ✅ PostgreSQL schema setup and migrations
2. ✅ Enhanced API endpoint structure
3. ✅ Basic authentication system

### **Week 3-4: Data Layer**
4. ✅ Neo4j integration and graph persistence
5. ✅ Multi-tenant data isolation
6. ✅ Enhanced knowledge graph generation

### **Week 5-6: Frontend Architecture**
7. ✅ Component restructuring
8. ✅ Dashboard development
9. ✅ Client management interface

### **Week 7-8: Features & Polish**
10. ✅ White-label branding system
11. ✅ Advanced reporting features
12. ✅ Testing infrastructure

### **Week 9-10: Production Readiness**
13. ✅ Performance optimization
14. ✅ Security hardening
15. ✅ Deployment preparation

---

## 📊 **Success Metrics for Phase 2**

**Technical Metrics:**
- [ ] API response time < 2 seconds for graph generation
- [ ] Support for 100+ concurrent users
- [ ] 99.9% uptime reliability
- [ ] < 500ms dashboard load time

**Business Metrics:**
- [ ] Multi-tenant agency onboarding flow
- [ ] White-label report generation
- [ ] Client management workflows
- [ ] Subscription tier enforcement

**Quality Metrics:**
- [ ] 90%+ test coverage
- [ ] Zero critical security vulnerabilities
- [ ] Performance benchmarks met
- [ ] Accessibility compliance (WCAG 2.1)

---

## 💼 **Phase 2 Deliverables**

**By End of Phase 2:**
1. ✅ **Production-ready multi-tenant SaaS platform**
2. ✅ **Graph database persistence and querying**
3. ✅ **Agency dashboard and client management**
4. ✅ **White-label branding system**
5. ✅ **Comprehensive test suite**
6. ✅ **Enhanced API with full specification compliance**
7. ✅ **Scalable architecture for growth**
8. ✅ **Security and performance optimization**

This positions IntentFlow as a complete, enterprise-ready SaaS platform ready for agency customers and scalable growth.