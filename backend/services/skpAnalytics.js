/**
 * SKP (Strategic Knowledge Presence) Analytics Service
 * 
 * Transforms traditional SEO metrics into Google's SKP framework:
 * - Authority across knowledge domains
 * - Topic coverage and gap analysis
 * - E-E-A-T signal assessment
 * - Strategic Knowledge Presence scoring
 */

const { GoogleGenerativeAI } = require('@google/generative-ai');

class SKPAnalyticsService {
    constructor() {
        this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    }

    /**
     * Calculate comprehensive SKP Score for a knowledge graph
     */
    async calculateSKPScore(graphData, clientData = {}) {
        try {
            const {
                nodes = [],
                links = [],
            } = graphData;

            const {
                industry = 'General',
                targetAudience = 'Business professionals',
                competitorUrls = [],
                websiteUrl = null
            } = clientData;

            // Core SKP Metrics
            const topicCoverage = this.calculateTopicCoverage(nodes);
            const authoritySignals = this.calculateAuthoritySignals(nodes, links);
            const knowledgeDepth = this.calculateKnowledgeDepth(nodes, links);
            const competitivePosition = await this.calculateCompetitivePosition(nodes, industry);
            const eeatScore = await this.calculateEEATScore(nodes, clientData);

            // Weighted SKP Score (0-100)
            const skpScore = Math.round(
                (topicCoverage.score * 0.25) +
                (authoritySignals.score * 0.25) +
                (knowledgeDepth.score * 0.20) +
                (competitivePosition.score * 0.15) +
                (eeatScore.score * 0.15)
            );

            // Identify critical gaps and opportunities
            const gaps = await this.identifyKnowledgeGaps(nodes, industry, targetAudience);
            const opportunities = await this.identifyGrowthOpportunities(nodes, links, industry);

            return {
                overallScore: skpScore,
                tier: this.getSKPTier(skpScore),
                metrics: {
                    topicCoverage,
                    authoritySignals,
                    knowledgeDepth,
                    competitivePosition,
                    eeatScore
                },
                gaps,
                opportunities,
                benchmarks: {
                    industryAverage: this.getIndustryBenchmark(industry),
                    topPerformer: this.getTopPerformerBenchmark(industry)
                },
                nextActions: this.generateNextActions(gaps, opportunities),
                generatedAt: new Date().toISOString()
            };

        } catch (error) {
            console.error('❌ Error calculating SKP score:', error);
            throw error;
        }
    }

    /**
     * Calculate topic coverage breadth and depth
     */
    calculateTopicCoverage(nodes) {
        const coreTopics = nodes.filter(n => n.group === 'core').length;
        const subtopics = nodes.filter(n => n.group === 'subtopic').length;
        const questions = nodes.filter(n => n.group === 'question').length;
        const tools = nodes.filter(n => n.group === 'tool').length;
        const content = nodes.filter(n => n.group === 'content').length;

        // Topic diversity score (0-100)
        const diversityScore = Math.min(100, 
            (coreTopics * 15) + 
            (subtopics * 8) + 
            (questions * 5) + 
            (tools * 4) + 
            (content * 3)
        );

        // Coverage completeness (ideal ratios)
        const idealRatios = {
            core: 0.15,      // 15% core topics
            subtopic: 0.40,  // 40% subtopics  
            question: 0.25,  // 25% questions
            tool: 0.10,      // 10% tools
            content: 0.10    // 10% content
        };

        const actualRatios = {
            core: coreTopics / nodes.length,
            subtopic: subtopics / nodes.length,
            question: questions / nodes.length,
            tool: tools / nodes.length,
            content: content / nodes.length
        };

        const balanceScore = Object.keys(idealRatios).reduce((score, type) => {
            const deviation = Math.abs(idealRatios[type] - actualRatios[type]);
            return score - (deviation * 100);
        }, 100);

        const finalScore = Math.max(0, (diversityScore * 0.6) + (balanceScore * 0.4));

        return {
            score: Math.round(finalScore),
            breakdown: {
                diversity: Math.round(diversityScore),
                balance: Math.round(Math.max(0, balanceScore)),
                coverage: {
                    core: coreTopics,
                    subtopic: subtopics,
                    question: questions,
                    tool: tools,
                    content: content,
                    total: nodes.length
                }
            },
            recommendation: this.getTopicCoverageRecommendation(finalScore, actualRatios)
        };
    }

    /**
     * Calculate authority signals and trust indicators
     */
    calculateAuthoritySignals(nodes, links) {
        // Network density (connectivity)
        const maxPossibleLinks = (nodes.length * (nodes.length - 1)) / 2;
        const networkDensity = maxPossibleLinks > 0 ? (links.length / maxPossibleLinks) * 100 : 0;

        // Authority hub analysis (nodes with high connectivity)
        const nodeConnections = {};
        links.forEach(link => {
            nodeConnections[link.source] = (nodeConnections[link.source] || 0) + 1;
            nodeConnections[link.target] = (nodeConnections[link.target] || 0) + 1;
        });

        const authorityHubs = Object.entries(nodeConnections)
            .sort(([,a], [,b]) => b - a)
            .slice(0, 5)
            .map(([nodeId, connections]) => ({ nodeId, connections }));

        // Authority distribution
        const avgConnections = links.length * 2 / nodes.length;
        const connectionVariance = Object.values(nodeConnections).reduce((sum, conn) => {
            return sum + Math.pow(conn - avgConnections, 2);
        }, 0) / nodes.length;

        const authorityDistribution = Math.max(0, 100 - (connectionVariance * 10));

        // Link quality analysis
        const strongLinks = links.filter(l => (l.strength || 0.5) > 0.7).length;
        const linkQualityScore = links.length > 0 ? (strongLinks / links.length) * 100 : 0;

        const finalScore = (networkDensity * 0.4) + (authorityDistribution * 0.3) + (linkQualityScore * 0.3);

        return {
            score: Math.round(finalScore),
            breakdown: {
                networkDensity: Math.round(networkDensity),
                authorityDistribution: Math.round(authorityDistribution),
                linkQuality: Math.round(linkQualityScore),
                avgConnections: Math.round(avgConnections)
            },
            authorityHubs,
            recommendation: this.getAuthorityRecommendation(finalScore)
        };
    }

    /**
     * Calculate knowledge depth and specialization
     */
    calculateKnowledgeDepth(nodes, links) {
        // Specialization clusters
        const clusters = this.identifyTopicClusters(nodes, links);
        const specializationScore = clusters.length > 0 ? 
            Math.min(100, clusters.reduce((sum, cluster) => sum + cluster.coherence, 0) / clusters.length) : 0;

        // Information richness (description quality)
        const avgDescriptionLength = nodes.reduce((sum, node) => 
            sum + (node.description || '').length, 0) / nodes.length;
        const richnessScore = Math.min(100, avgDescriptionLength / 2); // Scale to 0-100

        // Conceptual sophistication
        const sophisticationKeywords = [
            'strategy', 'framework', 'methodology', 'optimization', 'analysis',
            'implementation', 'integration', 'advanced', 'comprehensive', 'systematic'
        ];
        
        const sophisticationCount = nodes.reduce((count, node) => {
            const text = ((node.id || '') + ' ' + (node.description || '')).toLowerCase();
            return count + sophisticationKeywords.filter(keyword => text.includes(keyword)).length;
        }, 0);

        const sophisticationScore = Math.min(100, (sophisticationCount / nodes.length) * 25);

        const finalScore = (specializationScore * 0.4) + (richnessScore * 0.35) + (sophisticationScore * 0.25);

        return {
            score: Math.round(finalScore),
            breakdown: {
                specialization: Math.round(specializationScore),
                richness: Math.round(richnessScore),
                sophistication: Math.round(sophisticationScore)
            },
            clusters: clusters.slice(0, 3), // Top 3 clusters
            recommendation: this.getDepthRecommendation(finalScore)
        };
    }

    /**
     * Calculate E-E-A-T (Experience, Expertise, Authoritativeness, Trustworthiness) Score
     */
    async calculateEEATScore(nodes, clientData) {
        try {
            const model = this.genAI.getGenerativeModel({
                model: "gemini-1.5-flash-latest",
                systemInstruction: `You are an E-E-A-T analysis expert. Analyze knowledge graph nodes for Experience, Expertise, Authoritativeness, and Trustworthiness signals according to Google's guidelines.

Return a JSON object with scores 0-100 for each E-E-A-T dimension and specific recommendations.`
            });

            const nodeData = nodes.map(node => ({
                id: node.id,
                group: node.group,
                description: node.description || ''
            }));

            const prompt = `Analyze these knowledge graph nodes for E-E-A-T signals:

${JSON.stringify(nodeData, null, 2)}

Client Context:
- Industry: ${clientData.industry || 'General'}
- Target Audience: ${clientData.targetAudience || 'Business professionals'}
- Website: ${clientData.websiteUrl || 'Not provided'}

Return JSON with this structure:
{
  "experience": {"score": 0-100, "signals": ["signal1", "signal2"], "gaps": ["gap1", "gap2"]},
  "expertise": {"score": 0-100, "signals": ["signal1", "signal2"], "gaps": ["gap1", "gap2"]},
  "authoritativeness": {"score": 0-100, "signals": ["signal1", "signal2"], "gaps": ["gap1", "gap2"]},
  "trustworthiness": {"score": 0-100, "signals": ["signal1", "signal2"], "gaps": ["gap1", "gap2"]},
  "recommendations": ["rec1", "rec2", "rec3"]
}`;

            const result = await model.generateContent(prompt, {
                temperature: 0.3,
                topP: 0.9,
                responseMimeType: "application/json"
            });

            const responseText = result.response.text().replace(/```json\s*/g, '').replace(/```\s*$/g, '').trim();
            const eeatAnalysis = JSON.parse(responseText);

            // Calculate overall E-E-A-T score
            const overallScore = Math.round(
                (eeatAnalysis.experience.score * 0.25) +
                (eeatAnalysis.expertise.score * 0.30) +
                (eeatAnalysis.authoritativeness.score * 0.25) +
                (eeatAnalysis.trustworthiness.score * 0.20)
            );

            return {
                score: overallScore,
                breakdown: eeatAnalysis,
                recommendation: this.getEEATRecommendation(overallScore)
            };

        } catch (error) {
            console.error('❌ Error calculating E-E-A-T score:', error);
            // Fallback scoring
            return {
                score: 65,
                breakdown: {
                    experience: { score: 65, signals: [], gaps: ['Analysis unavailable'] },
                    expertise: { score: 65, signals: [], gaps: ['Analysis unavailable'] },
                    authoritativeness: { score: 65, signals: [], gaps: ['Analysis unavailable'] },
                    trustworthiness: { score: 65, signals: [], gaps: ['Analysis unavailable'] }
                },
                recommendation: 'Complete E-E-A-T analysis by providing more detailed content and author information.'
            };
        }
    }

    /**
     * Calculate competitive position in knowledge space
     */
    async calculateCompetitivePosition(nodes, industry) {
        // Simplified competitive analysis based on topic sophistication
        const industryComplexity = {
            'B2B SaaS': 85,
            'E-commerce': 75,
            'Healthcare': 90,
            'Finance': 88,
            'Technology': 82,
            'Marketing': 78,
            'Consulting': 80,
            'Education': 75
        };

        const baseComplexity = industryComplexity[industry] || 70;
        const nodeComplexity = this.calculateTopicComplexity(nodes);
        
        // Competitive positioning score
        const competitiveScore = Math.min(100, (nodeComplexity / baseComplexity) * 100);

        return {
            score: Math.round(competitiveScore),
            breakdown: {
                industryComplexity: baseComplexity,
                currentComplexity: Math.round(nodeComplexity),
                gap: Math.round(baseComplexity - nodeComplexity)
            },
            recommendation: this.getCompetitiveRecommendation(competitiveScore, industry)
        };
    }

    /**
     * Identify knowledge gaps and missing authority areas
     */
    async identifyKnowledgeGaps(nodes, industry, targetAudience) {
        try {
            const model = this.genAI.getGenerativeModel({
                model: "gemini-1.5-flash-latest",
                systemInstruction: `You are a strategic knowledge gap analyst. Identify missing knowledge areas that are critical for establishing Strategic Knowledge Presence in a given industry.`
            });

            const currentTopics = nodes.map(n => n.id).join(', ');

            const prompt = `Analyze knowledge gaps for SKP in ${industry} targeting ${targetAudience}.

Current topics covered: ${currentTopics}

Identify 5-8 critical knowledge gaps that must be filled to achieve SKP dominance. Focus on:
1. High-authority topics competitors likely cover
2. Emerging trends in the industry
3. Deep expertise areas that establish thought leadership
4. User intent questions not addressed

Return JSON array of gaps:
[
  {
    "topic": "Gap Topic Name",
    "priority": "High|Medium|Low",
    "reasoning": "Why this gap is critical for SKP",
    "contentTypes": ["Blog post", "Whitepaper", "Video series"],
    "expectedImpact": "Description of SKP impact"
  }
]`;

            const result = await model.generateContent(prompt, {
                temperature: 0.4,
                topP: 0.9,
                responseMimeType: "application/json"
            });

            const responseText = result.response.text().replace(/```json\s*/g, '').replace(/```\s*$/g, '').trim();
            return JSON.parse(responseText);

        } catch (error) {
            console.error('❌ Error identifying knowledge gaps:', error);
            return [
                {
                    topic: "Industry Trends Analysis",
                    priority: "High",
                    reasoning: "Essential for demonstrating current market awareness",
                    contentTypes: ["Blog post", "Industry report"],
                    expectedImpact: "Establishes thought leadership position"
                }
            ];
        }
    }

    /**
     * Identify growth opportunities for expanding SKP
     */
    async identifyGrowthOpportunities(nodes, links, industry) {
        const strongNodes = nodes.filter(n => (n.size || 10) > 15);
        const weakConnections = links.filter(l => (l.strength || 0.5) < 0.6);

        return [
            {
                type: "Authority Expansion",
                description: `Expand authority around ${strongNodes.length} high-value topics`,
                priority: "High",
                effort: "Medium",
                expectedROI: "High",
                actions: [
                    "Create pillar content for top-performing topics",
                    "Develop topic clusters around authority nodes",
                    "Build internal linking between related concepts"
                ]
            },
            {
                type: "Connection Strengthening", 
                description: `Strengthen ${weakConnections.length} weak topic relationships`,
                priority: "Medium",
                effort: "Low",
                expectedROI: "Medium",
                actions: [
                    "Create bridging content between related topics",
                    "Develop cross-topic case studies",
                    "Build topic-spanning content series"
                ]
            },
            {
                type: "Competitive Differentiation",
                description: `Develop unique angles in ${industry} knowledge space`,
                priority: "High", 
                effort: "High",
                expectedROI: "Very High",
                actions: [
                    "Research competitor content gaps",
                    "Develop proprietary frameworks and methodologies",
                    "Create industry-specific tools and resources"
                ]
            }
        ];
    }

    // Helper methods for scoring and recommendations
    getSKPTier(score) {
        if (score >= 90) return { level: "SKP Leader", description: "Dominant authority position" };
        if (score >= 80) return { level: "SKP Contender", description: "Strong competitive position" };
        if (score >= 70) return { level: "SKP Emerging", description: "Building authority presence" };
        if (score >= 60) return { level: "SKP Developing", description: "Foundational authority" };
        return { level: "SKP Opportunity", description: "Significant growth potential" };
    }

    getIndustryBenchmark(industry) {
        const benchmarks = {
            'B2B SaaS': 78,
            'E-commerce': 72,
            'Healthcare': 82,
            'Finance': 80,
            'Technology': 76,
            'Marketing': 74,
            'Consulting': 75,
            'Education': 70
        };
        return benchmarks[industry] || 70;
    }

    getTopPerformerBenchmark(industry) {
        return this.getIndustryBenchmark(industry) + 15;
    }

    calculateTopicComplexity(nodes) {
        const complexityFactors = {
            'strategy': 3, 'framework': 3, 'methodology': 3, 'optimization': 2,
            'implementation': 2, 'analysis': 2, 'integration': 2, 'advanced': 2,
            'comprehensive': 2, 'systematic': 2, 'solution': 1, 'tool': 1
        };

        return nodes.reduce((complexity, node) => {
            const text = ((node.id || '') + ' ' + (node.description || '')).toLowerCase();
            const nodeComplexity = Object.entries(complexityFactors).reduce((score, [term, weight]) => {
                return score + (text.includes(term) ? weight : 0);
            }, 0);
            return complexity + nodeComplexity;
        }, 0) / nodes.length * 10; // Scale appropriately
    }

    identifyTopicClusters(nodes, links) {
        // Simplified clustering based on connection patterns
        const clusters = [];
        const processed = new Set();

        nodes.forEach(node => {
            if (processed.has(node.id)) return;

            const cluster = { nodes: [node.id], coherence: 0 };
            const connectedNodes = links
                .filter(l => l.source === node.id || l.target === node.id)
                .map(l => l.source === node.id ? l.target : l.source);

            cluster.nodes.push(...connectedNodes);
            cluster.coherence = connectedNodes.length > 0 ? 
                (connectedNodes.length / nodes.length) * 100 : 0;

            connectedNodes.forEach(nodeId => processed.add(nodeId));
            processed.add(node.id);

            if (cluster.nodes.length > 1) {
                clusters.push(cluster);
            }
        });

        return clusters.sort((a, b) => b.coherence - a.coherence);
    }

    generateNextActions(gaps, opportunities) {
        const actions = [];
        
        // High-priority gap actions
        gaps.filter(g => g.priority === 'High').slice(0, 3).forEach(gap => {
            actions.push({
                type: "Fill Knowledge Gap",
                title: `Develop ${gap.topic} Authority`,
                priority: "High",
                timeframe: "2-4 weeks",
                description: gap.reasoning,
                deliverables: gap.contentTypes
            });
        });

        // Top opportunity actions
        opportunities.slice(0, 2).forEach(opp => {
            actions.push({
                type: opp.type,
                title: opp.description,
                priority: opp.priority,
                timeframe: opp.effort === 'Low' ? '1-2 weeks' : '4-6 weeks',
                description: `Expected ROI: ${opp.expectedROI}`,
                deliverables: opp.actions.slice(0, 2)
            });
        });

        return actions;
    }

    // Recommendation generators
    getTopicCoverageRecommendation(score, ratios) {
        if (score < 60) return "Expand topic breadth - add more core topics and subtopics for comprehensive coverage";
        if (score < 80) return "Balance topic distribution - adjust ratios between core concepts, subtopics, and supporting content";
        return "Excellent topic coverage - focus on deepening expertise in established areas";
    }

    getAuthorityRecommendation(score) {
        if (score < 60) return "Strengthen topic connections and create more authoritative hub content";
        if (score < 80) return "Improve link quality and develop clearer authority hierarchies";
        return "Strong authority signals - maintain connection quality and hub prominence";
    }

    getDepthRecommendation(score) {
        if (score < 60) return "Increase content depth with detailed descriptions and sophisticated analysis";
        if (score < 80) return "Develop specialized topic clusters and advanced methodologies";
        return "Excellent knowledge depth - leverage expertise for thought leadership content";
    }

    getEEATRecommendation(score) {
        if (score < 60) return "Critical: Improve E-E-A-T signals through author credentials, citations, and trust indicators";
        if (score < 80) return "Enhance expertise demonstration and build more authoritative content";
        return "Strong E-E-A-T foundation - optimize for maximum trustworthiness signals";
    }

    getCompetitiveRecommendation(score, industry) {
        if (score < 60) return `Below ${industry} standards - focus on industry-specific expertise and advanced topics`;
        if (score < 80) return `Approaching ${industry} competitiveness - develop unique angles and proprietary insights`;
        return `Leading ${industry} position - maintain competitive advantage through innovation`;
    }
}

module.exports = new SKPAnalyticsService();