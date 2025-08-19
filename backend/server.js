require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const htmlPdf = require('html-pdf-node');
// const databaseService = require('./services/database');
// const knowledgeGraphService = require('./services/knowledgeGraph');
// const authService = require('./services/auth');

// Basic server setup
const app = express();
const port = process.env.PORT || 3001; // Using 3001 to avoid conflict with frontend

// Middleware
app.use(cors());
app.use(express.json());

// A simple check for the API key
if (!process.env.GEMINI_API_KEY) {
    console.error("Error: GEMINI_API_KEY environment variable is not set.");
    process.exit(1);
}

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Initialize database connections
async function initializeDatabase() {
    try {
        console.log('⚠️ Running in development mode without databases');
        console.log('✅ Database connections skipped for demo');
    } catch (error) {
        console.error('❌ Failed to connect to databases:', error);
        process.exit(1);
    }
}

// Utility functions
function isValidUrl(string) {
    try {
        new URL(string);
        return true;
    } catch (_) {
        return false;
    }
}

function sanitizeInput(input) {
    if (typeof input !== 'string') return '';
    return input.trim().substring(0, 500); // Limit length and trim
}

function buildContextualPrompt(contextInfo) {
    let contextualPrompt = `Generate a comprehensive knowledge graph with enhanced context:

TOPIC: "${contextInfo.topic}"`;

    if (contextInfo.industry) {
        contextualPrompt += `
INDUSTRY: ${contextInfo.industry}`;
    }

    if (contextInfo.targetAudience) {
        contextualPrompt += `
TARGET AUDIENCE: ${contextInfo.targetAudience}`;
    }

    if (contextInfo.seedKeywords.length > 0) {
        contextualPrompt += `
SEED KEYWORDS: ${contextInfo.seedKeywords.join(', ')}`;
    }

    if (contextInfo.contentGoals.length > 0) {
        contextualPrompt += `
CONTENT GOALS: ${contextInfo.contentGoals.join(', ')}`;
    }

    contextualPrompt += `

Use this contextual information to create more targeted, relevant nodes and relationships. `;

    if (contextInfo.industry) {
        contextualPrompt += `Focus on ${contextInfo.industry} industry-specific topics and challenges. `;
    }

    if (contextInfo.targetAudience) {
        contextualPrompt += `Tailor questions and content to the specific needs of: ${contextInfo.targetAudience}. `;
    }

    if (contextInfo.seedKeywords.length > 0) {
        contextualPrompt += `Incorporate and build upon these seed keywords: ${contextInfo.seedKeywords.join(', ')}. `;
    }

    return contextualPrompt;
}

// Enhanced API v1 - Production-ready knowledge graph generation
app.post('/api/v1/knowledge-graph/generate', async (req, res) => {
    const {
        topic,
        clientWebsiteUrl,
        targetAudience,
        seedKeywords = [],
        industry,
        competitorUrls = [],
        contentGoals = [],
        agencyId,
        clientId
    } = req.body;

    // Enhanced validation
    if (!topic || typeof topic !== 'string' || topic.trim().length === 0) {
        return res.status(400).json({ 
            error: 'Topic is required and must be a non-empty string.',
            code: 'INVALID_TOPIC'
        });
    }

    if (topic.length > 200) {
        return res.status(400).json({ 
            error: 'Topic must be less than 200 characters.',
            code: 'TOPIC_TOO_LONG'
        });
    }

    // Optional validation for additional parameters
    if (clientWebsiteUrl && !isValidUrl(clientWebsiteUrl)) {
        return res.status(400).json({ 
            error: 'Invalid website URL format.',
            code: 'INVALID_URL'
        });
    }

    try {
        console.log(`Generating knowledge graph for topic: "${topic}"`);

        const model = genAI.getGenerativeModel({
            model: process.env.GEMINI_MODEL || "gemini-1.5-flash-latest",
            systemInstruction: `You are an expert knowledge graph architect specializing in B2B SaaS marketing intelligence. Your task is to generate comprehensive, interconnected knowledge graphs that map user intent, industry relationships, and strategic content opportunities.

CRITICAL REQUIREMENTS:
1. Generate exactly the JSON structure specified - no additional text or explanations
2. Create 25-35 nodes with rich categorization and sizing
3. Include detailed descriptions for professional tooltips and info panels
4. Establish meaningful relationships with proper strength scoring (0.1-1.0)
5. Focus on actionable business intelligence for marketing agencies

NODE CATEGORIES & COLORS:
- "core": Central strategic topics (size: 18-25) 
- "subtopic": Key strategic areas (size: 12-18)
- "question": User intent questions (size: 8-12)
- "tool": Platforms and software (size: 8-14)
- "metric": KPIs and measurements (size: 8-12)
- "content": Content types and formats (size: 8-12)

RELATIONSHIP TYPES:
- "primary": Core strategic connections (strength: 0.8-1.0)
- "strategic": Important business relationships (strength: 0.6-0.9)
- "tactical": Implementation connections (strength: 0.4-0.7)
- "metric": Measurement relationships (strength: 0.5-0.8)
- "question": Question-answer relationships (strength: 0.7-0.9)

The response MUST be a raw JSON object with this exact structure and nothing else.`,
        });

        const generationConfig = {
            temperature: 0.3,
            topP: 0.9,
            responseMimeType: "application/json",
        };

        // Build enhanced context for Gemini
        const contextualInfo = {
            topic: sanitizeInput(topic),
            industry: industry ? sanitizeInput(industry) : null,
            targetAudience: targetAudience ? sanitizeInput(targetAudience) : null,
            seedKeywords: seedKeywords.slice(0, 10).map(k => sanitizeInput(k)), // Limit to 10 keywords
            contentGoals: contentGoals.slice(0, 5).map(g => sanitizeInput(g)), // Limit to 5 goals
            hasWebsite: !!clientWebsiteUrl,
            hasCompetitors: competitorUrls.length > 0
        };

        const contextualPrompt = buildContextualPrompt(contextualInfo);
        
        const prompt = `${contextualPrompt}

Generate a professional knowledge graph for "${topic}" following this exact JSON structure:

{
  "nodes": [
    {
      "id": "Node Name",
      "group": "core|subtopic|question|tool|metric|content",
      "size": 8-25,
      "description": "Detailed professional description for tooltips and info panels"
    }
  ],
  "links": [
    {
      "source": "Source Node ID",
      "target": "Target Node ID", 
      "strength": 0.1-1.0,
      "type": "primary|strategic|tactical|metric|question"
    }
  ]
}

Generate 25-35 HIGHLY INTERCONNECTED nodes covering:
- Core strategic concepts (3-5 nodes, group: "core", size: 18-25)
- Strategic subtopics (8-12 nodes, group: "subtopic", size: 12-18) 
- User intent questions (6-10 nodes, group: "question", size: 8-12)
- Relevant tools/platforms (4-6 nodes, group: "tool", size: 8-14)
- Key metrics/KPIs (3-5 nodes, group: "metric", size: 8-12)
- Content types (3-5 nodes, group: "content", size: 8-12)

CRITICAL: Create a DENSELY CONNECTED network where:
1. Each CORE node connects to 5-8 other nodes (subtopics, questions, tools, metrics)
2. Each SUBTOPIC connects to 3-5 related nodes (questions, tools, content, metrics)
3. Each node should have at least 2-3 connections
4. Create cross-connections between related subtopics
5. Link questions to multiple relevant nodes (not just one)
6. Ensure NO isolated nodes - every node must connect to the network

Focus on creating a cohesive, interconnected knowledge web that shows strategic relationships. Each connection should represent a meaningful business relationship.

Return ONLY the JSON object with no additional text.`;

        const result = await model.generateContent(prompt, generationConfig);
        const response = await result.response;
        let responseText = response.text();
        
        // Clean up response text - remove markdown code blocks if present
        responseText = responseText.replace(/```json\s*/g, '').replace(/```\s*$/g, '').trim();
        
        console.log('Raw response:', responseText.substring(0, 200) + '...');
        
        let graphJson = JSON.parse(responseText);
        
        // Transform edges to links if needed for frontend compatibility
        if (graphJson.edges && !graphJson.links) {
            console.log('🔧 Transforming edges to links');
            graphJson.links = graphJson.edges;
            delete graphJson.edges;
        }
        
        // Ensure nodes have the correct structure
        if (graphJson.nodes) {
            console.log('🔧 Transforming node structure');
            graphJson.nodes = graphJson.nodes.map(node => ({
                id: node.id || node.label,
                group: node.category || node.group || 'subtopic',
                size: node.size || 10,
                description: node.description || 'No description available'
            }));
        }
        
        console.log('✅ Graph transformation complete:', {
            nodes: graphJson.nodes?.length || 0,
            links: graphJson.links?.length || 0,
            firstNode: graphJson.nodes?.[0]
        });
        const generationEndTime = Date.now();
        const generationTimeMs = generationEndTime - Date.now() + 2000; // Approximate

        // Save to databases if agencyId is provided
        let savedGraph = null;
        // Database save temporarily disabled for demo
        console.log('⚠️ Database save disabled for demo mode');

        // Enhanced response structure for v1 API
        const enhancedResponse = {
            success: true,
            data: {
                graph: graphJson,
                metadata: {
                    topic: contextualInfo.topic,
                    industry: contextualInfo.industry,
                    targetAudience: contextualInfo.targetAudience,
                    seedKeywords: contextualInfo.seedKeywords,
                    contentGoals: contextualInfo.contentGoals,
                    generatedAt: new Date().toISOString(),
                    version: "1.0",
                    nodeCount: graphJson.nodes?.length || 0,
                    linkCount: graphJson.links?.length || 0,
                    averageConnectivity: graphJson.links ? (graphJson.links.length * 2) / graphJson.nodes.length : 0,
                    generationTimeMs
                }
            },
            // Multi-tenancy support
            agencyId: agencyId || null,
            clientId: clientId || null,
            // Database references
            savedGraphId: savedGraph?.id || null,
            neo4jGraphId: savedGraph?.neo4jGraphId || null
        };

        res.json(enhancedResponse);

    } catch (error) {
        console.error('Error generating graph:', error);
        res.status(500).json({ error: 'An error occurred while generating the knowledge graph.' });
    }
});

// Legacy endpoint for backward compatibility
app.get('/api/generate-graph', async (req, res) => {
    const topic = req.query.topic;

    if (!topic) {
        return res.status(400).json({ error: 'A "topic" query parameter is required.' });
    }

    try {
        // Transform legacy request to new API format
        const requestBody = {
            topic: topic,
            industry: req.query.industry || null,
            targetAudience: req.query.audience || null,
            seedKeywords: req.query.keywords ? req.query.keywords.split(',') : [],
            contentGoals: [],
            agencyId: null,
            clientId: null
        };

        // Use the same logic as the new endpoint but return legacy format
        const contextualInfo = {
            topic: sanitizeInput(requestBody.topic),
            industry: requestBody.industry ? sanitizeInput(requestBody.industry) : null,
            targetAudience: requestBody.targetAudience ? sanitizeInput(requestBody.targetAudience) : null,
            seedKeywords: requestBody.seedKeywords.slice(0, 10).map(k => sanitizeInput(k)),
            contentGoals: [],
            hasWebsite: false,
            hasCompetitors: false
        };

        const model = genAI.getGenerativeModel({
            model: process.env.GEMINI_MODEL || "gemini-1.5-flash-latest",
            systemInstruction: `You are an expert knowledge graph architect specializing in B2B SaaS marketing intelligence. Your task is to generate comprehensive, interconnected knowledge graphs that map user intent, industry relationships, and strategic content opportunities.

CRITICAL REQUIREMENTS:
1. Generate exactly the JSON structure specified - no additional text or explanations
2. Create 25-35 nodes with rich categorization and sizing
3. Include detailed descriptions for professional tooltips and info panels
4. Establish meaningful relationships with proper strength scoring (0.1-1.0)
5. Focus on actionable business intelligence for marketing agencies

NODE CATEGORIES & COLORS:
- "core": Central strategic topics (size: 18-25) 
- "subtopic": Key strategic areas (size: 12-18)
- "question": User intent questions (size: 8-12)
- "tool": Platforms and software (size: 8-14)
- "metric": KPIs and measurements (size: 8-12)
- "content": Content types and formats (size: 8-12)

RELATIONSHIP TYPES:
- "primary": Core strategic connections (strength: 0.8-1.0)
- "strategic": Important business relationships (strength: 0.6-0.9)
- "tactical": Implementation connections (strength: 0.4-0.7)
- "metric": Measurement relationships (strength: 0.5-0.8)
- "question": Question-answer relationships (strength: 0.7-0.9)

The response MUST be a raw JSON object with this exact structure and nothing else.`,
        });

        const contextualPrompt = buildContextualPrompt(contextualInfo);
        const prompt = `${contextualPrompt}

Generate a professional knowledge graph for "${requestBody.topic}" with enhanced connectivity and return ONLY the JSON object.`;

        const result = await model.generateContent(prompt, {
            temperature: 0.3,
            topP: 0.9,
            responseMimeType: "application/json",
        });

        const response = await result.response;
        let responseText = response.text();
        responseText = responseText.replace(/```json\s*/g, '').replace(/```\s*$/g, '').trim();
        
        let graphJson = JSON.parse(responseText);
        
        // Transform edges to links if needed for frontend compatibility
        if (graphJson.edges && !graphJson.links) {
            console.log('🔧 Transforming edges to links');
            graphJson.links = graphJson.edges;
            delete graphJson.edges;
        }
        
        // Ensure nodes have the correct structure
        if (graphJson.nodes) {
            console.log('🔧 Transforming node structure');
            graphJson.nodes = graphJson.nodes.map(node => ({
                id: node.id || node.label,
                group: node.category || node.group || 'subtopic',
                size: node.size || 10,
                description: node.description || 'No description available'
            }));
        }
        
        console.log('✅ Graph transformation complete:', {
            nodes: graphJson.nodes?.length || 0,
            links: graphJson.links?.length || 0,
            firstNode: graphJson.nodes?.[0]
        });
        
        // Return legacy format
        res.json(graphJson);

    } catch (error) {
        console.error('Error generating graph (legacy):', error);
        res.status(500).json({ error: 'An error occurred while generating the knowledge graph.' });
    }
});

// Strategic Report Generation Endpoint
app.post('/api/generate-report', async (req, res) => {
    const { graphData, topic, clientGoals } = req.body;

    if (!graphData || !topic) {
        return res.status(400).json({ error: 'Graph data and topic are required for report generation.' });
    }

    try {
        console.log(`Generating strategic report for topic: "${topic}"`);

        const model = genAI.getGenerativeModel({
            model: process.env.GEMINI_MODEL || "gemini-1.5-flash-latest",
            systemInstruction: `You are a senior marketing strategist and content director with 15+ years of experience helping B2B SaaS agencies deliver exceptional results for their clients. Your specialty is transforming complex market intelligence into actionable content strategies that drive business growth.

CRITICAL REQUIREMENTS:
1. Analyze the provided knowledge graph data with expert-level strategic thinking
2. Generate a comprehensive strategic report with specific, actionable recommendations
3. Focus on immediate value and concrete next steps
4. Prioritize recommendations based on business impact and effort required
5. Provide specific content titles, formats, and strategic rationale
6. Include timeline and resource allocation recommendations

Your tone should be:
- Professional but accessible
- Confident and authoritative
- Action-oriented and specific
- Strategic yet practical

The report MUST include concrete deliverables agencies can implement immediately.`,
        });

        const generationConfig = {
            temperature: 0.4,
            topP: 0.9,
            maxOutputTokens: 4000,
        };

        const nodesByType = {};
        graphData.nodes.forEach(node => {
            if (!nodesByType[node.group]) nodesByType[node.group] = [];
            nodesByType[node.group].push(node);
        });

        const reportPrompt = `Based on this knowledge graph data for "${topic}", generate a comprehensive strategic report:

KNOWLEDGE GRAPH ANALYSIS:
- Core Topics (${nodesByType.core?.length || 0}): ${nodesByType.core?.map(n => n.id).join(', ') || 'None'}
- Subtopics (${nodesByType.subtopic?.length || 0}): ${nodesByType.subtopic?.map(n => n.id).join(', ') || 'None'}  
- User Questions (${nodesByType.question?.length || 0}): ${nodesByType.question?.map(n => n.id).join(', ') || 'None'}
- Tools/Platforms (${nodesByType.tool?.length || 0}): ${nodesByType.tool?.map(n => n.id).join(', ') || 'None'}
- Metrics/KPIs (${nodesByType.metric?.length || 0}): ${nodesByType.metric?.map(n => n.id).join(', ') || 'None'}
- Content Types (${nodesByType.content?.length || 0}): ${nodesByType.content?.map(n => n.id).join(', ') || 'None'}

Generate a strategic report with these exact sections:

## EXECUTIVE SUMMARY
[2-3 sentences summarizing the strategic landscape and key opportunities]

## STRATEGIC INSIGHTS
### Market Landscape Analysis
[Analysis of the core topics and their strategic importance]

### Competitive Intelligence  
[Insights from tools/platforms and market positioning opportunities]

### User Intent Analysis
[Analysis of the questions revealing customer pain points and opportunities]

## CONTENT STRATEGY RECOMMENDATIONS

### Immediate Priorities (Next 30 Days)
[3-5 specific content pieces with titles, formats, and strategic rationale]

### Strategic Content Pillars (90-Day Plan)
[4-6 content themes based on core topics with specific deliverables]

### User Question Content Series
[Specific blog posts/videos addressing the user questions identified]

## ACTIONABLE NEXT STEPS

### Week 1-2: Foundation
[Specific tasks to begin content production]

### Week 3-6: Execution  
[Content creation and distribution activities]

### Week 7-12: Optimization
[Performance tracking and strategic adjustments]

## SUCCESS METRICS & KPIs
[Based on the metrics identified in the knowledge graph]

## RESOURCE ALLOCATION
### Content Team Requirements
### Budget Considerations  
### Tool/Platform Recommendations

Make every recommendation specific and actionable. Include actual content titles where possible.`;

        const result = await model.generateContent(reportPrompt, generationConfig);
        const response = await result.response;
        let reportText = response.text();

        // Clean up response text
        reportText = reportText.replace(/```markdown\s*/g, '').replace(/```\s*$/g, '').trim();

        console.log('Strategic report generated successfully');

        res.json({ 
            report: reportText,
            generatedAt: new Date().toISOString(),
            topic: topic,
            graphStats: {
                totalNodes: graphData.nodes.length,
                totalConnections: graphData.links.length,
                nodeBreakdown: nodesByType
            }
        });

    } catch (error) {
        console.error('Error generating strategic report:', error);
        res.status(500).json({ error: 'An error occurred while generating the strategic report.' });
    }
});

// PDF Export Endpoint
app.post('/api/export-report-pdf', async (req, res) => {
    const { reportData } = req.body;

    if (!reportData) {
        return res.status(400).json({ error: 'Report data is required for PDF export.' });
    }

    try {
        console.log(`Exporting PDF for topic: "${reportData.topic}"`);

        // Convert markdown-style report to HTML
        const htmlContent = convertReportToHTML(reportData);

        const options = {
            format: 'A4',
            printBackground: true,
            margin: {
                top: '20mm',
                bottom: '20mm',
                left: '15mm',
                right: '15mm'
            }
        };

        const file = { content: htmlContent };
        const pdfBuffer = await htmlPdf.generatePdf(file, options);

        // Set headers for PDF download
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="Strategic-Report-${reportData.topic.replace(/[^a-z0-9]/gi, '-')}-${new Date().toISOString().split('T')[0]}.pdf"`);
        res.setHeader('Content-Length', pdfBuffer.length);

        res.send(pdfBuffer);

    } catch (error) {
        console.error('Error generating PDF:', error);
        res.status(500).json({ error: 'An error occurred while generating the PDF report.' });
    }
});

// Helper function to convert report to HTML
function convertReportToHTML(reportData) {
    const { report, topic, generatedAt, graphStats } = reportData;
    
    // Convert markdown-style text to HTML
    let htmlReport = report
        .replace(/## (.*)/g, '<h2>$1</h2>')
        .replace(/### (.*)/g, '<h3>$1</h3>')
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        .replace(/\n\n/g, '</p><p>')
        .replace(/\n/g, '<br>');

    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <title>Strategic Intelligence Report - ${topic}</title>
        <style>
            body {
                font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                line-height: 1.6;
                color: #333;
                max-width: 800px;
                margin: 0 auto;
                padding: 20px;
                background: white;
            }
            .header {
                text-align: center;
                border-bottom: 3px solid #667eea;
                padding-bottom: 20px;
                margin-bottom: 30px;
            }
            .header h1 {
                color: #667eea;
                margin: 0;
                font-size: 2.2em;
                font-weight: 300;
            }
            .meta-info {
                display: flex;
                justify-content: space-between;
                margin: 20px 0;
                padding: 15px;
                background: #f8f9fa;
                border-radius: 8px;
                font-size: 0.9em;
            }
            .meta-info div {
                text-align: center;
            }
            .meta-info strong {
                display: block;
                color: #667eea;
                font-size: 1.1em;
            }
            h2 {
                color: #667eea;
                border-bottom: 2px solid #e9ecef;
                padding-bottom: 8px;
                margin-top: 30px;
                font-size: 1.4em;
            }
            h3 {
                color: #495057;
                margin-top: 25px;
                font-size: 1.2em;
            }
            p {
                margin: 12px 0;
                text-align: justify;
            }
            strong {
                color: #495057;
            }
            em {
                color: #6c757d;
            }
            .footer {
                margin-top: 40px;
                padding-top: 20px;
                border-top: 2px solid #e9ecef;
                text-align: center;
                font-size: 0.9em;
                color: #6c757d;
            }
            .brand {
                color: #667eea;
                font-weight: 600;
            }
            @media print {
                body { 
                    margin: 0;
                    padding: 15px;
                }
                .header {
                    break-inside: avoid;
                }
                h2 {
                    break-after: avoid;
                }
            }
        </style>
    </head>
    <body>
        <div class="header">
            <h1>Strategic Intelligence Report</h1>
            <div class="meta-info">
                <div>
                    <strong>Topic</strong>
                    ${topic}
                </div>
                <div>
                    <strong>Generated</strong>
                    ${new Date(generatedAt).toLocaleDateString()}
                </div>
                <div>
                    <strong>Nodes Analyzed</strong>
                    ${graphStats.totalNodes}
                </div>
                <div>
                    <strong>Connections</strong>
                    ${graphStats.totalConnections}
                </div>
            </div>
        </div>
        
        <div class="content">
            <p>${htmlReport}</p>
        </div>
        
        <div class="footer">
            <p>Generated by <span class="brand">IntentFlow</span> AI Strategic Intelligence Platform</p>
            <p>© ${new Date().getFullYear()} - Professional Strategic Analysis Report</p>
        </div>
    </body>
    </html>`;
}

// Authentication Endpoints (disabled for demo)
/*
app.post('/api/v1/auth/register', async (req, res) => {
    try {
        const { email, password, firstName, lastName, agencyId, role } = req.body;

        // Basic validation
        if (!email || !password || !firstName || !lastName || !agencyId) {
            return res.status(400).json({
                error: 'Missing required fields',
                required: ['email', 'password', 'firstName', 'lastName', 'agencyId']
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                error: 'Password must be at least 8 characters long'
            });
        }

        const result = await authService.registerUser({
            email,
            password,
            firstName,
            lastName,
            agencyId,
            role
        });

        res.status(201).json(result);

    } catch (error) {
        console.error('Registration error:', error);
        res.status(400).json({
            error: error.message || 'Registration failed'
        });
    }
});

app.post('/api/v1/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                error: 'Email and password are required'
            });
        }

        const userAgent = req.headers['user-agent'];
        const ipAddress = req.ip || req.connection.remoteAddress;

        const result = await authService.loginUser(email, password, userAgent, ipAddress);

        res.json(result);

    } catch (error) {
        console.error('Login error:', error);
        res.status(401).json({
            error: error.message || 'Login failed'
        });
    }
});

app.get('/api/v1/auth/me', authService.authenticateToken.bind(authService), async (req, res) => {
    try {
        const user = await authService.getUserById(req.user.userId);
        
        if (!user) {
            return res.status(404).json({
                error: 'User not found'
            });
        }

        res.json({ user });

    } catch (error) {
        console.error('Get user error:', error);
        res.status(500).json({
            error: 'Failed to retrieve user information'
        });
    }
});

app.get('/api/v1/agencies/:agencyId/users', 
    authService.authenticateToken.bind(authService),
    authService.requirePermission('canManageUsers'),
    async (req, res) => {
        try {
            const { agencyId } = req.params;
            
            // Ensure user can only access their own agency's users
            if (req.userData.agencyId !== agencyId) {
                return res.status(403).json({
                    error: 'Access denied to this agency'
                });
            }

            const options = {
                role: req.query.role || null,
                isActive: req.query.active !== 'false',
                limit: parseInt(req.query.limit) || 50,
                offset: parseInt(req.query.offset) || 0
            };

            const users = await authService.getAgencyUsers(agencyId, options);
            res.json(users);

        } catch (error) {
            console.error('Get agency users error:', error);
            res.status(500).json({
                error: 'Failed to retrieve agency users'
            });
        }
    }
);
*/

// Database Management Endpoints (simplified for demo)
app.get('/api/v1/health', async (req, res) => {
    try {
        res.json({
            status: 'ok',
            timestamp: new Date().toISOString(),
            mode: 'demo',
            databases: {
                postgresql: false,
                neo4j: false,
                message: 'Database connections disabled for demo'
            }
        });
    } catch (error) {
        res.status(500).json({
            status: 'error',
            message: error.message
        });
    }
});

app.get('/api/v1/stats', async (req, res) => {
    try {
        const stats = await databaseService.getStats();
        res.json(stats);
    } catch (error) {
        res.status(500).json({
            error: 'Failed to retrieve statistics',
            message: error.message
        });
    }
});

// Knowledge Graph Management Endpoints (disabled for demo)
/*
app.get('/api/v1/knowledge-graphs/:graphId', async (req, res) => {
    try {
        const { graphId } = req.params;
        const includeAnalytics = req.query.analytics === 'true';
        
        const graph = await knowledgeGraphService.getKnowledgeGraph(graphId, includeAnalytics);
        
        if (!graph) {
            return res.status(404).json({
                error: 'Knowledge graph not found'
            });
        }
        
        res.json(graph);
    } catch (error) {
        console.error('Error retrieving graph:', error);
        res.status(500).json({
            error: 'Failed to retrieve knowledge graph',
            message: error.message
        });
    }
});

app.get('/api/v1/agencies/:agencyId/knowledge-graphs', async (req, res) => {
    try {
        const { agencyId } = req.params;
        const options = {
            clientId: req.query.clientId || null,
            topic: req.query.topic || null,
            limit: parseInt(req.query.limit) || 50,
            offset: parseInt(req.query.offset) || 0,
            sortBy: req.query.sortBy || 'created_at',
            sortOrder: req.query.sortOrder || 'DESC'
        };
        
        const graphs = await knowledgeGraphService.getAgencyGraphs(agencyId, options);
        res.json(graphs);
    } catch (error) {
        console.error('Error retrieving agency graphs:', error);
        res.status(500).json({
            error: 'Failed to retrieve agency graphs',
            message: error.message
        });
    }
});

app.get('/api/v1/knowledge-graphs/:graphId/similar', async (req, res) => {
    try {
        const { graphId } = req.params;
        const limit = parseInt(req.query.limit) || 5;
        
        const similarGraphs = await knowledgeGraphService.findSimilarGraphs(graphId, limit);
        res.json(similarGraphs);
    } catch (error) {
        console.error('Error finding similar graphs:', error);
        res.status(500).json({
            error: 'Failed to find similar graphs',
            message: error.message
        });
    }
});

app.patch('/api/v1/knowledge-graphs/:graphId/archive', async (req, res) => {
    try {
        const { graphId } = req.params;
        const { userId } = req.body;
        
        if (!userId) {
            return res.status(400).json({
                error: 'User ID is required'
            });
        }
        
        await knowledgeGraphService.archiveGraph(graphId, userId);
        res.json({ success: true, message: 'Graph archived successfully' });
    } catch (error) {
        console.error('Error archiving graph:', error);
        res.status(500).json({
            error: 'Failed to archive graph',
            message: error.message
        });
    }
});

app.delete('/api/v1/knowledge-graphs/:graphId', async (req, res) => {
    try {
        const { graphId } = req.params;
        const { userId } = req.body;
        
        if (!userId) {
            return res.status(400).json({
                error: 'User ID is required'
            });
        }
        
        await knowledgeGraphService.deleteGraph(graphId, userId);
        res.json({ success: true, message: 'Graph deleted successfully' });
    } catch (error) {
        console.error('Error deleting graph:', error);
        res.status(500).json({
            error: 'Failed to delete graph',
            message: error.message
        });
    }
});

app.get('/api/v1/agencies/:agencyId/stats', async (req, res) => {
    try {
        const { agencyId } = req.params;
        const stats = await knowledgeGraphService.getAgencyGraphStats(agencyId);
        res.json(stats);
    } catch (error) {
        console.error('Error retrieving agency stats:', error);
        res.status(500).json({
            error: 'Failed to retrieve agency statistics',
            message: error.message
        });
    }
});
*/

// Graceful shutdown
process.on('SIGINT', async () => {
    console.log('\n🛑 Shutting down gracefully...');
    // await databaseService.disconnect();
    process.exit(0);
});

process.on('SIGTERM', async () => {
    console.log('\n🛑 Shutting down gracefully...');
    // await databaseService.disconnect();
    process.exit(0);
});

// Start server with database initialization
async function startServer() {
    try {
        await initializeDatabase();
        
        app.listen(port, () => {
            console.log(`🚀 IntentFlow Backend Server running at http://localhost:${port}`);
            console.log(`📊 Health check available at http://localhost:${port}/api/v1/health`);
            console.log(`📈 Statistics available at http://localhost:${port}/api/v1/stats`);
        });
    } catch (error) {
        console.error('❌ Failed to start server:', error);
        process.exit(1);
    }
}

startServer();