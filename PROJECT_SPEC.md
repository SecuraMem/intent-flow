# IntentFlow Knowledge Graph MVP

## Objective
Transform the current basic knowledge graph generator into a professional, demo-quality application that matches Claude Sonnet's visualization demo. Build a working knowledge graph that takes topic input and produces an interactive D3.js visualization with the sophistication shown in the reference demo.

## Current State
- ✅ Working Node.js/Express backend with Gemini AI integration
- ✅ React frontend with basic D3.js force-directed graph
- ✅ Basic `/api/generate-graph` endpoint
- ✅ Simple input form and graph rendering

## Target State (Demo Quality)
- 🎯 Professional UI with header, sidebar, and main graph area
- 🎯 Rich node categorization (core, subtopic, question, tool, metric, content)
- 🎯 Interactive features: zoom, pan, tooltips, info panels, path highlighting  
- 🎯 Legend, statistics, and exploration controls
- 🎯 Professional styling with gradients and animations

## Tech Stack
- **Backend:** Node.js + Express + Google Generative AI (Gemini)
- **Frontend:** React + D3.js
- **Styling:** Professional CSS with gradients and animations
- **Data:** Enhanced AI-generated graph structures

## Core Enhancement Areas

### 1. AI Processor Enhancement
**Current:** Basic Gemini prompt returning simple nodes/links
**Target:** Structured prompt engineering producing rich categorized data

**Enhanced Data Model:**
```javascript
{
  nodes: [
    {
      id: "B2B SaaS Marketing",
      group: "core|subtopic|question|tool|metric|content", 
      size: 25,
      description: "Detailed description for tooltips and info panels"
    }
  ],
  links: [
    {
      source: "nodeA",
      target: "nodeB", 
      strength: 0.9,
      type: "primary|strategic|tactical|metric|question"
    }
  ]
}
```

### 2. Frontend Visualization
**Target Features:**
- Professional layout (header + sidebar + graph container)
- Interactive tooltips with descriptions
- Click-to-expand info panels showing connections
- Path highlighting for exploration
- Zoom/pan/drag functionality  
- Legend with color-coded node types
- Statistics panel with live graph metrics
- Preset exploration paths
- Professional styling matching demo quality

### 3. Enhanced API Layer
**Improvements:**
- Structured prompt engineering for consistent AI results
- Progress tracking for long operations
- Error handling and validation
- Caching layer for identical requests

## Development Sequence

### Phase 1: AI Processor Enhancement
1. ✅ Create PROJECT_SPEC.md
2. 🔄 Enhance Gemini prompt with structured data model
3. 🔄 Test enhanced data generation

### Phase 2: Frontend Transformation  
4. 🔄 Implement professional layout structure
5. 🔄 Add advanced D3.js features (zoom, tooltips, info panels)
6. 🔄 Create legend and statistics sidebar
7. 🔄 Add path highlighting and exploration controls
8. 🔄 Apply professional styling and animations

### Phase 3: Polish & Optimization
9. 🔄 Add caching and performance optimization
10. 🔄 Enhance error handling and validation
11. 🔄 Create comprehensive test suite

## Success Criteria
- Visual quality matches Claude Sonnet's demo
- Interactive features work smoothly
- Professional agency-ready presentation
- Fast, reliable graph generation
- Responsive design across devices

## File Structure
```
intent-flow-mvp/
├── backend/
│   ├── server.js (enhanced)
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── App.js (redesigned)
│   │   ├── KnowledgeGraph.js (enhanced)
│   │   └── components/ (new)
│   └── package.json
├── reference-docs/
│   ├── intentflow-knowledge-graph-demo.html (target)
│   └── *.md
└── PROJECT_SPEC.md (this file)
```