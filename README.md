# 🧠 IntentFlow - SKP Analytics Platform

[![Build Status](https://img.shields.io/github/workflow/status/intentflow/intentflow-mvp/CI)](https://github.com/intentflow/intentflow-mvp/actions)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node Version](https://img.shields.io/badge/node-%3E%3D16.0.0-brightgreen)](package.json)

> Transform agencies into SKP (Strategic Knowledge Presence) authority creators with AI-powered knowledge graph analytics and revenue optimization.

## 🎯 Overview

IntentFlow is the definitive SKP platform that makes agencies essential to their clients' competitive success in Google's authority-driven landscape. We've transformed from a basic knowledge graph tool into a comprehensive revenue magnet for agencies.

### ⚡ Key Features

- **🧠 Knowledge Graph Generation**: AI-powered interactive visualizations mapping user intent and strategic relationships
- **📊 SKP Analytics Dashboard**: Comprehensive Strategic Knowledge Presence scoring with E-E-A-T analysis
- **💰 Revenue Opportunities Engine**: Automated detection of $15K-$30K upsell opportunities
- **🎨 White-Label Lead Generation**: Customizable SKP audit forms for agency business development
- **📈 Client Health Monitoring**: Renewal risk assessment and competitive position tracking
- **🤖 AI-Powered Insights**: Gemini AI integration for content gap analysis and strategy recommendations

## 🚀 Quick Start

### Prerequisites

- Node.js 16.0.0 or higher
- npm or yarn
- Docker (optional, for database services)

### Installation

```bash
# Clone the repository
git clone https://github.com/intentflow/intentflow-mvp.git
cd intentflow-mvp

# Install dependencies
npm run install:all

# Set up environment variables
cp .env.example .env
# Edit .env with your API keys

# Start development servers
npm run dev
```

### Environment Variables

```bash
# Required
GEMINI_API_KEY=your_gemini_api_key_here

# Optional (for production features)
DATABASE_URL=postgresql://user:password@localhost:5432/intentflow
NEO4J_URI=bolt://localhost:7687
NEO4J_USERNAME=neo4j
NEO4J_PASSWORD=your_password
REDIS_URL=redis://localhost:6379
```

## 🏗️ Architecture

```
├── backend/              # Node.js/Express API server
│   ├── server-simple.js  # Demo server (current)
│   ├── server.js         # Production server
│   └── services/         # Business logic
│       ├── skpAnalytics.js
│       ├── database.js
│       └── knowledgeGraph.js
├── frontend/             # React application
│   ├── src/
│   │   ├── components/   # SKP Analytics components
│   │   │   ├── SKPAnalytics.js
│   │   │   ├── RevenueOpportunities.js
│   │   │   └── LeadMagnet.js
│   │   └── KnowledgeGraph.js
├── database/            # Database schemas
└── .github/            # CI/CD workflows
```

## 🎪 Usage

### 1. Generate Knowledge Graphs

```bash
curl "http://localhost:3001/api/generate-graph?topic=B2B%20SaaS%20Marketing"
```

### 2. Analyze SKP Score

```javascript
const response = await fetch('/api/skp-analysis', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    graphData: knowledgeGraph,
    clientData: {
      industry: 'B2B SaaS',
      targetAudience: 'Marketing professionals'
    }
  })
});
```

### 3. Generate Revenue Opportunities

```bash
curl -X POST http://localhost:3001/api/opportunity-alerts \
  -H "Content-Type: application/json" \
  -d '{"clientData": {"industry": "B2B SaaS"}}'
```

## 📊 API Endpoints

| Endpoint | Method | Description |
|----------|---------|-------------|
| `/api/generate-graph` | GET | Generate knowledge graph for topic |
| `/api/generate-report` | POST | Create strategic intelligence report |
| `/api/skp-analysis` | POST | Calculate SKP score with agency insights |
| `/api/opportunity-alerts` | POST | Detect revenue opportunities |
| `/api/generate-lead-magnet` | POST | Create white-label lead generation content |
| `/api/export-report-pdf` | POST | Export reports as PDF |
| `/api/health` | GET | System health check |

## 💰 Business Model

### Agency Pricing Tiers

- **🥉 Starter Agency**: $297/month - 5 clients, 50 SKP analyses
- **🥈 Growth Agency**: $697/month - 25 clients, 200 SKP analyses  
- **🥇 Enterprise Agency**: $1,497/month - Unlimited clients and analyses

### Revenue Opportunities

- **Content Upsell Packages**: $15,000 - $30,000 per client
- **SKP Optimization Retainers**: $8,000 - $15,000/month recurring
- **Authority Building Campaigns**: $12,000 - $25,000 project value

## 🧪 Testing

```bash
# Run all tests
npm test

# Run frontend tests
npm run test:frontend

# Run backend tests
npm run test:backend

# Run E2E tests
npm run test:e2e

# Generate coverage report
npm run test:coverage
```

## 📝 Development

### Code Quality

```bash
# Lint code
npm run lint

# Format code
npm run format

# Type checking
npm run type-check
```

### Database Setup

```bash
# Start databases with Docker
docker-compose up -d

# Run migrations
npm run db:migrate

# Seed test data
npm run db:seed
```

## 🚀 Deployment

### Production Build

```bash
# Build frontend
npm run build:frontend

# Build backend
npm run build:backend

# Start production server
npm run start:prod
```

### Docker Deployment

```bash
docker-compose -f docker-compose.prod.yml up -d
```

## 📚 Documentation

- [📖 API Documentation](./docs/api.md)
- [🏗️ Architecture Guide](./docs/architecture.md)
- [👤 Agency User Guide](./AGENCY_USER_GUIDE.md)
- [🎯 Phase 2 Roadmap](./PHASE_2_ROADMAP.md)
- [💰 SKP Revenue Strategy](./SKP_REVENUE_MAGNET_STRATEGY.md)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit your changes: `git commit -m 'Add amazing feature'`
4. Push to the branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

### Development Workflow

- All PRs require passing CI/CD checks
- Code review required from at least one maintainer
- Branch protection rules enforced on `main`
- Automated testing and linting

## 📋 Changelog

### [1.0.0] - 2024-08-19

#### Added
- 🧠 Knowledge graph generation with D3.js visualization
- 📊 Comprehensive SKP analytics dashboard
- 💰 Revenue opportunities detection engine
- 🎨 White-label lead generation system
- 🤖 Gemini AI integration for E-E-A-T analysis
- 📈 Client health monitoring and alerts
- 📄 PDF report export functionality

#### Technical
- Node.js/Express backend with SQLite/PostgreSQL support
- React frontend with modern component architecture
- Professional CI/CD pipeline with GitHub Actions
- Comprehensive test suite and code quality tools
- Docker containerization for easy deployment

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Built with [Gemini AI](https://ai.google.dev/) for advanced content analysis
- Powered by [D3.js](https://d3js.org/) for interactive visualizations
- Strategic guidance from agency partners and SKP experts

## 📞 Support

- 📧 Email: support@intentflow.com
- 💬 Discord: [IntentFlow Community](https://discord.gg/intentflow)
- 📚 Docs: [docs.intentflow.com](https://docs.intentflow.com)
- 🐛 Issues: [GitHub Issues](https://github.com/intentflow/intentflow-mvp/issues)

---

<p align="center">
  <strong>🎯 IntentFlow: Where Authority Meets Revenue</strong><br>
  Transform your agency into an SKP authority creator
</p>