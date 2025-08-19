require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const skpAnalytics = require('./services/skpAnalytics');

// Basic server setup
const app = express();
const port = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Check for API key
if (!process.env.GEMINI_API_KEY) {
    console.error("Error: GEMINI_API_KEY environment variable is not set.");
    process.exit(1);
}

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Helper function to clean JSON response
function cleanAndParseJSON(text) {
    try {
        // Remove markdown code blocks
        let cleaned = text.replace(/```json\s*/g, '').replace(/```\s*$/g, '').trim();
        
        // Try to find valid JSON if there's extra text
        const jsonStart = cleaned.indexOf('{');
        const jsonEnd = cleaned.lastIndexOf('}');
        
        if (jsonStart !== -1 && jsonEnd !== -1 && jsonEnd > jsonStart) {
            cleaned = cleaned.substring(jsonStart, jsonEnd + 1);
        }
        
        return JSON.parse(cleaned);
    } catch (error) {
        console.error('JSON Parse Error:', error.message);
        console.error('Raw text:', text.substring(0, 500) + '...');
        
        // Return a fallback structure
        return {
            nodes: [
                { id: "Marketing Strategy", group: "core", size: 20, description: "Core marketing strategic approach" },
                { id: "Content Creation", group: "subtopic", size: 15, description: "Creating valuable content" },
                { id: "Lead Generation", group: "subtopic", size: 15, description: "Generating qualified leads" },
                { id: "Customer Acquisition", group: "question", size: 12, description: "How to acquire new customers" }
            ],
            links: [
                { source: "Marketing Strategy", target: "Content Creation", strength: 0.8, type: "strategic" },
                { source: "Marketing Strategy", target: "Lead Generation", strength: 0.9, type: "strategic" },
                { source: "Content Creation", target: "Lead Generation", strength: 0.7, type: "tactical" }
            ]
        };
    }
}

// Transform API response to frontend format
function transformGraphData(data) {
    // Handle edges -> links transformation
    if (data.edges && !data.links) {
        data.links = data.edges;
        delete data.edges;
    }
    
    // Ensure proper node structure
    if (data.nodes) {
        data.nodes = data.nodes.map(node => ({
            id: node.id || node.label,
            group: node.category || node.group || 'subtopic', 
            size: node.size || 10,
            description: node.description || 'No description available'
        }));
    }
    
    // Ensure proper link structure
    if (data.links) {
        data.links = data.links.map(link => ({
            source: link.source,
            target: link.target,
            strength: link.strength || 0.5,
            type: link.type || 'strategic'
        }));
    }
    
    return data;
}

// Legacy endpoint for backward compatibility
app.get('/api/generate-graph', async (req, res) => {
    const topic = req.query.topic;

    if (!topic) {
        return res.status(400).json({ error: 'A "topic" query parameter is required.' });
    }

    try {
        console.log(`🔄 Generating knowledge graph for: "${topic}"`);

        const model = genAI.getGenerativeModel({
            model: "gemini-1.5-flash-latest",
            systemInstruction: `You are an expert knowledge graph architect specializing in B2B SaaS marketing intelligence. 

CRITICAL: You must return ONLY a raw JSON object with this exact structure:

{
  "nodes": [
    {
      "id": "Node Name",
      "group": "core|subtopic|question|tool|metric|content",
      "size": 8-25,
      "description": "Detailed professional description"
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

Do not include any text, explanations, or markdown formatting - only the JSON object.`,
        });

        const prompt = `Generate a comprehensive knowledge graph for "${topic}" with 25-35 highly interconnected nodes:

- Core strategic concepts (3-5 nodes, group: "core", size: 18-25)
- Strategic subtopics (8-12 nodes, group: "subtopic", size: 12-18) 
- User intent questions (6-10 nodes, group: "question", size: 8-12)
- Tools/platforms (4-6 nodes, group: "tool", size: 8-14)
- Key metrics/KPIs (3-5 nodes, group: "metric", size: 8-12)
- Content types (3-5 nodes, group: "content", size: 8-12)

CRITICAL: Create a DENSELY CONNECTED network where:
1. Each CORE node connects to 5-8 other nodes
2. Each SUBTOPIC connects to 3-5 related nodes  
3. Every node has at least 2-3 connections
4. NO isolated nodes

Return ONLY the JSON object.`;

        const result = await model.generateContent(prompt, {
            temperature: 0.3,
            topP: 0.9,
            responseMimeType: "application/json",
        });

        const response = await result.response;
        const responseText = response.text();
        
        console.log('✅ Raw response received, parsing...');
        
        let graphJson = cleanAndParseJSON(responseText);
        graphJson = transformGraphData(graphJson);
        
        console.log(`✅ Graph generated: ${graphJson.nodes?.length || 0} nodes, ${graphJson.links?.length || 0} links`);
        
        res.json(graphJson);

    } catch (error) {
        console.error('❌ Error generating graph:', error);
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
        console.log(`📊 Generating strategic report for topic: "${topic}"`);

        const model = genAI.getGenerativeModel({
            model: "gemini-1.5-flash-latest",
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

        console.log('✅ Strategic report generated successfully');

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
        console.error('❌ Error generating strategic report:', error);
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
        console.log(`📄 Exporting PDF for topic: "${reportData.topic}"`);

        // Convert markdown-style report to HTML
        const htmlContent = convertReportToHTML(reportData);

        const htmlPdf = require('html-pdf-node');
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
        console.error('❌ Error generating PDF:', error);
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

// SKP Analytics Endpoint - The Revenue Magnet Feature
app.post('/api/skp-analysis', async (req, res) => {
    const { graphData, clientData = {} } = req.body;

    if (!graphData || !graphData.nodes) {
        return res.status(400).json({ 
            error: 'Knowledge graph data with nodes is required for SKP analysis' 
        });
    }

    try {
        console.log(`🎯 Generating SKP analysis for: ${clientData.industry || 'Unknown'} industry`);

        const skpResults = await skpAnalytics.calculateSKPScore(graphData, clientData);

        console.log(`✅ SKP Score calculated: ${skpResults.overallScore}/100 (${skpResults.tier.level})`);

        // Add agency-specific insights
        const agencyInsights = {
            revenueOpportunities: [
                {
                    type: "Content Upsell Package",
                    description: `Address ${skpResults.gaps.length} critical knowledge gaps`,
                    estimatedValue: "$15,000 - $30,000",
                    timeframe: "3-6 months",
                    priority: "High"
                },
                {
                    type: "SKP Optimization Retainer", 
                    description: `Improve SKP score from ${skpResults.overallScore} to ${Math.min(95, skpResults.overallScore + 20)}`,
                    estimatedValue: "$8,000 - $15,000/month",
                    timeframe: "Ongoing",
                    priority: "High"
                },
                {
                    type: "Authority Building Campaign",
                    description: `Execute ${skpResults.nextActions.length} strategic actions`,
                    estimatedValue: "$12,000 - $25,000",
                    timeframe: "4-8 weeks",
                    priority: "Medium"
                }
            ],
            clientHealthIndicators: {
                skpTrend: skpResults.overallScore >= 75 ? "Improving" : "Needs Attention",
                competitiveRisk: skpResults.overallScore < skpResults.benchmarks.industryAverage ? "High" : "Low",
                renewalLikelihood: skpResults.overallScore >= 70 ? "High" : "Medium",
                upsellReadiness: skpResults.gaps.length > 3 ? "Ready" : "Monitor"
            },
            agencyTalkingPoints: [
                `Your SKP score of ${skpResults.overallScore} ${skpResults.overallScore >= skpResults.benchmarks.industryAverage ? 'exceeds' : 'is below'} the ${clientData.industry || 'industry'} average of ${skpResults.benchmarks.industryAverage}`,
                `We've identified ${skpResults.gaps.filter(g => g.priority === 'High').length} high-priority knowledge gaps that competitors are likely exploiting`,
                `Our strategic recommendations could improve your SKP position by ${Math.min(25, 95 - skpResults.overallScore)} points within 6 months`,
                `${skpResults.opportunities.filter(o => o.expectedROI === 'High' || o.expectedROI === 'Very High').length} high-ROI opportunities are ready for immediate execution`
            ]
        };

        const response = {
            ...skpResults,
            agencyInsights,
            reportType: "SKP Strategic Analysis",
            generatedFor: clientData.clientName || "Client",
            agencyBranding: {
                powered_by: "IntentFlow SKP Analytics",
                report_id: `SKP-${Date.now()}`,
                analysis_depth: "Enterprise"
            }
        };

        res.json(response);

    } catch (error) {
        console.error('❌ Error generating SKP analysis:', error);
        res.status(500).json({ 
            error: 'An error occurred while generating SKP analysis.',
            message: error.message 
        });
    }
});

// Agency Opportunity Alerts Endpoint  
app.post('/api/opportunity-alerts', async (req, res) => {
    const { clientData, thresholds = {} } = req.body;

    try {
        // Simulate opportunity detection for demo
        const alerts = [
            {
                type: "Trending Topic Opportunity",
                severity: "High",
                title: "AI Content Strategy trending +340% in your industry",
                description: "Competitors are rapidly publishing AI-related content. Immediate action recommended.",
                estimatedValue: "$8,000 - $15,000",
                timeToCapture: "2-3 weeks",
                recommendedActions: [
                    "Create AI strategy whitepaper",
                    "Develop AI implementation case studies", 
                    "Launch AI webinar series"
                ],
                detectedAt: new Date().toISOString()
            },
            {
                type: "Competitor Gap Alert",
                severity: "Medium", 
                title: "Knowledge gap identified in market automation",
                description: "Top 3 competitors lack comprehensive marketing automation coverage.",
                estimatedValue: "$12,000 - $20,000",
                timeToCapture: "4-6 weeks",
                recommendedActions: [
                    "Develop automation strategy guide",
                    "Create automation ROI calculator",
                    "Build automation implementation framework"
                ],
                detectedAt: new Date().toISOString()
            },
            {
                type: "Client Health Warning",
                severity: "High",
                title: "SKP score declining - renewal risk detected",
                description: "Client's strategic knowledge presence has dropped 12 points vs competitors.",
                estimatedValue: "Retention risk: $24,000/year",
                timeToCapture: "Immediate",
                recommendedActions: [
                    "Schedule strategic review meeting",
                    "Present SKP improvement plan",
                    "Propose authority building campaign"
                ],
                detectedAt: new Date().toISOString()
            }
        ];

        res.json({
            alerts,
            summary: {
                totalOpportunities: alerts.length,
                highPriority: alerts.filter(a => a.severity === 'High').length,
                estimatedTotalValue: "$44,000 - $55,000",
                nextReviewDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
            }
        });

    } catch (error) {
        console.error('❌ Error generating opportunity alerts:', error);
        res.status(500).json({ error: 'Failed to generate opportunity alerts' });
    }
});

// White-Label Lead Gen Portal Endpoint
app.post('/api/generate-lead-magnet', async (req, res) => {
    const { industry, targetAudience, agencyBranding = {} } = req.body;

    try {
        const leadMagnet = {
            title: `Free ${industry || 'Business'} SKP Audit`,
            subtitle: "Discover Your Strategic Knowledge Presence Score & Growth Opportunities",
            description: `Get a comprehensive analysis of your brand's authority position in ${industry || 'your industry'} and receive a strategic roadmap for dominating your knowledge space.`,
            
            formFields: [
                { name: "companyName", label: "Company Name", type: "text", required: true },
                { name: "website", label: "Website URL", type: "url", required: true },
                { name: "industry", label: "Industry", type: "select", options: ["B2B SaaS", "E-commerce", "Healthcare", "Finance", "Technology", "Marketing", "Consulting"], required: true },
                { name: "contactName", label: "Full Name", type: "text", required: true },
                { name: "email", label: "Business Email", type: "email", required: true },
                { name: "phone", label: "Phone Number", type: "tel", required: false },
                { name: "challenges", label: "Primary Marketing Challenge", type: "textarea", required: false }
            ],

            deliverables: [
                "Strategic Knowledge Presence (SKP) Score (0-100)",
                "Competitive Authority Position Analysis", 
                "Critical Knowledge Gap Identification",
                "Content Strategy Roadmap",
                "ROI-Focused Action Plan",
                "Industry Benchmark Comparison"
            ],

            landingPageContent: {
                headline: `Claim Your Authority: ${industry || 'Industry'} SKP Dominance Audit`,
                subheadline: "The same analysis we use to help industry leaders achieve 90+ SKP scores",
                
                painPoints: [
                    "Competitors ranking higher despite inferior expertise?",
                    "Struggling to establish thought leadership position?", 
                    "Content strategy not driving qualified leads?",
                    "Unclear which topics build real authority?"
                ],

                benefits: [
                    "Identify the exact knowledge gaps costing you market share",
                    "Discover your competitive authority advantages",
                    "Get a strategic roadmap to SKP dominance",
                    "Receive actionable recommendations from industry experts"
                ],

                socialProof: [
                    "Trusted by 500+ agencies worldwide",
                    "Average SKP improvement: +23 points in 6 months",
                    "94% of clients see increased qualified leads within 90 days"
                ],

                urgency: "Limited spots available - we only accept 10 new audits per month to ensure quality."
            },

            agencyCustomization: {
                agencyName: agencyBranding.name || "[Agency Name]",
                logo: agencyBranding.logo || null,
                primaryColor: agencyBranding.primaryColor || "#667eea",
                contactEmail: agencyBranding.email || "hello@agency.com",
                phoneNumber: agencyBranding.phone || "(555) 123-4567"
            },

            automationTriggers: [
                {
                    trigger: "Form submission",
                    action: "Send welcome email with audit timeline",
                    delay: "Immediate"
                },
                {
                    trigger: "24 hours after submission",
                    action: "Send preliminary insights email",
                    delay: "1 day"
                },
                {
                    trigger: "72 hours after submission",
                    action: "Deliver complete SKP audit report",
                    delay: "3 days"
                },
                {
                    trigger: "1 week after audit delivery",
                    action: "Schedule strategy consultation call",
                    delay: "7 days"
                }
            ]
        };

        res.json(leadMagnet);

    } catch (error) {
        console.error('❌ Error generating lead magnet:', error);
        res.status(500).json({ error: 'Failed to generate lead magnet content' });
    }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'ok', 
        timestamp: new Date().toISOString(),
        mode: 'skp-revenue-magnet',
        features: [
            'Knowledge Graph Generation',
            'Strategic Report Creation', 
            'SKP Analytics & Scoring',
            'Agency Revenue Opportunities',
            'White-Label Lead Generation',
            'Competitive Intelligence'
        ]
    });
});

// Start server
app.listen(port, () => {
    console.log(`🚀 IntentFlow Simple Server running at http://localhost:${port}`);
    console.log(`📊 Health check: http://localhost:${port}/api/health`);
    console.log(`🎯 Generate graph: http://localhost:${port}/api/generate-graph?topic=YourTopic`);
});