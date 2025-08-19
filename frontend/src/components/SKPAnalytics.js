import React, { useState, useEffect } from 'react';
import './SKPAnalytics.css';

const SKPAnalytics = ({ graphData, clientData = {} }) => {
    const [skpResults, setSkpResults] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (graphData && graphData.nodes) {
            analyzeSKP();
        }
    }, [graphData, clientData]);

    const analyzeSKP = async () => {
        setIsLoading(true);
        setError(null);
        
        try {
            const response = await fetch('http://localhost:3001/api/skp-analysis', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    graphData,
                    clientData
                })
            });

            if (!response.ok) {
                throw new Error('Failed to analyze SKP');
            }

            const results = await response.json();
            setSkpResults(results);
        } catch (err) {
            setError(err.message);
            console.error('SKP Analysis Error:', err);
        } finally {
            setIsLoading(false);
        }
    };

    const getTierColor = (tier) => {
        const colors = {
            'SKP Leader': '#28a745',
            'SKP Contender': '#007bff', 
            'SKP Emerging': '#ffc107',
            'SKP Developing': '#fd7e14',
            'SKP Opportunity': '#dc3545'
        };
        return colors[tier] || '#6c757d';
    };

    const getHealthStatusColor = (status) => {
        const colors = {
            'Improving': '#28a745',
            'Needs Attention': '#dc3545',
            'High': '#28a745',
            'Medium': '#ffc107', 
            'Low': '#dc3545',
            'Ready': '#007bff',
            'Monitor': '#6c757d'
        };
        return colors[status] || '#6c757d';
    };

    if (isLoading) {
        return (
            <div className="skp-analytics loading">
                <div className="loading-spinner"></div>
                <p>Analyzing Strategic Knowledge Presence...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="skp-analytics error">
                <h3>Analysis Error</h3>
                <p>{error}</p>
                <button onClick={analyzeSKP} className="retry-btn">Retry Analysis</button>
            </div>
        );
    }

    if (!skpResults) {
        return (
            <div className="skp-analytics no-data">
                <p>No SKP analysis available. Generate a knowledge graph first.</p>
            </div>
        );
    }

    return (
        <div className="skp-analytics">
            <div className="skp-header">
                <h2>Strategic Knowledge Presence Analysis</h2>
                <div className="analysis-meta">
                    <span>Generated for: {skpResults.generatedFor}</span>
                    <span>Analysis ID: {skpResults.agencyBranding.report_id}</span>
                </div>
            </div>

            {/* Overall SKP Score */}
            <div className="skp-score-card">
                <div className="score-main">
                    <div className="score-circle" style={{ borderColor: getTierColor(skpResults.tier.level) }}>
                        <span className="score-number">{skpResults.overallScore}</span>
                        <span className="score-total">/100</span>
                    </div>
                    <div className="score-details">
                        <h3 style={{ color: getTierColor(skpResults.tier.level) }}>
                            {skpResults.tier.level}
                        </h3>
                        <p>{skpResults.tier.description}</p>
                        <div className="benchmark-comparison">
                            <span>Industry Average: {skpResults.benchmarks.industryAverage}</span>
                            <span>Top Performer: {skpResults.benchmarks.topPerformer}</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Core Metrics Breakdown */}
            <div className="metrics-grid">
                <div className="metric-card">
                    <h4>Topic Coverage</h4>
                    <div className="metric-score">{skpResults.metrics.topicCoverage.score}/100</div>
                    <div className="metric-breakdown">
                        <div className="breakdown-item">
                            <span>Diversity:</span>
                            <span>{skpResults.metrics.topicCoverage.breakdown.diversity}</span>
                        </div>
                        <div className="breakdown-item">
                            <span>Balance:</span>
                            <span>{skpResults.metrics.topicCoverage.breakdown.balance}</span>
                        </div>
                    </div>
                    <p className="metric-recommendation">{skpResults.metrics.topicCoverage.recommendation}</p>
                </div>

                <div className="metric-card">
                    <h4>Authority Signals</h4>
                    <div className="metric-score">{skpResults.metrics.authoritySignals.score}/100</div>
                    <div className="metric-breakdown">
                        <div className="breakdown-item">
                            <span>Network Density:</span>
                            <span>{skpResults.metrics.authoritySignals.breakdown.networkDensity}%</span>
                        </div>
                        <div className="breakdown-item">
                            <span>Link Quality:</span>
                            <span>{skpResults.metrics.authoritySignals.breakdown.linkQuality}%</span>
                        </div>
                    </div>
                    <p className="metric-recommendation">{skpResults.metrics.authoritySignals.recommendation}</p>
                </div>

                <div className="metric-card">
                    <h4>Knowledge Depth</h4>
                    <div className="metric-score">{skpResults.metrics.knowledgeDepth.score}/100</div>
                    <div className="metric-breakdown">
                        <div className="breakdown-item">
                            <span>Specialization:</span>
                            <span>{skpResults.metrics.knowledgeDepth.breakdown.specialization}</span>
                        </div>
                        <div className="breakdown-item">
                            <span>Sophistication:</span>
                            <span>{skpResults.metrics.knowledgeDepth.breakdown.sophistication}</span>
                        </div>
                    </div>
                    <p className="metric-recommendation">{skpResults.metrics.knowledgeDepth.recommendation}</p>
                </div>

                <div className="metric-card">
                    <h4>E-E-A-T Score</h4>
                    <div className="metric-score">{skpResults.metrics.eeatScore.score}/100</div>
                    <div className="eeat-breakdown">
                        <div className="eeat-item">
                            <span>Experience:</span>
                            <span>{skpResults.metrics.eeatScore.breakdown.experience?.score || 'N/A'}</span>
                        </div>
                        <div className="eeat-item">
                            <span>Expertise:</span>
                            <span>{skpResults.metrics.eeatScore.breakdown.expertise?.score || 'N/A'}</span>
                        </div>
                        <div className="eeat-item">
                            <span>Authoritativeness:</span>
                            <span>{skpResults.metrics.eeatScore.breakdown.authoritativeness?.score || 'N/A'}</span>
                        </div>
                        <div className="eeat-item">
                            <span>Trustworthiness:</span>
                            <span>{skpResults.metrics.eeatScore.breakdown.trustworthiness?.score || 'N/A'}</span>
                        </div>
                    </div>
                    <p className="metric-recommendation">{skpResults.metrics.eeatScore.recommendation}</p>
                </div>
            </div>

            {/* Agency Revenue Opportunities */}
            <div className="revenue-opportunities">
                <h3>Revenue Opportunities</h3>
                <div className="opportunities-grid">
                    {skpResults.agencyInsights.revenueOpportunities.map((opp, index) => (
                        <div key={index} className={`opportunity-card priority-${opp.priority.toLowerCase()}`}>
                            <div className="opportunity-header">
                                <h4>{opp.type}</h4>
                                <span className={`priority-badge priority-${opp.priority.toLowerCase()}`}>
                                    {opp.priority}
                                </span>
                            </div>
                            <p>{opp.description}</p>
                            <div className="opportunity-value">
                                <strong>{opp.estimatedValue}</strong>
                                <span>Timeframe: {opp.timeframe}</span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Client Health Indicators */}
            <div className="client-health">
                <h3>Client Health Indicators</h3>
                <div className="health-grid">
                    <div className="health-item">
                        <span>SKP Trend:</span>
                        <span 
                            className="health-status"
                            style={{ color: getHealthStatusColor(skpResults.agencyInsights.clientHealthIndicators.skpTrend) }}
                        >
                            {skpResults.agencyInsights.clientHealthIndicators.skpTrend}
                        </span>
                    </div>
                    <div className="health-item">
                        <span>Competitive Risk:</span>
                        <span 
                            className="health-status"
                            style={{ color: getHealthStatusColor(skpResults.agencyInsights.clientHealthIndicators.competitiveRisk) }}
                        >
                            {skpResults.agencyInsights.clientHealthIndicators.competitiveRisk}
                        </span>
                    </div>
                    <div className="health-item">
                        <span>Renewal Likelihood:</span>
                        <span 
                            className="health-status"
                            style={{ color: getHealthStatusColor(skpResults.agencyInsights.clientHealthIndicators.renewalLikelihood) }}
                        >
                            {skpResults.agencyInsights.clientHealthIndicators.renewalLikelihood}
                        </span>
                    </div>
                    <div className="health-item">
                        <span>Upsell Readiness:</span>
                        <span 
                            className="health-status"
                            style={{ color: getHealthStatusColor(skpResults.agencyInsights.clientHealthIndicators.upsellReadiness) }}
                        >
                            {skpResults.agencyInsights.clientHealthIndicators.upsellReadiness}
                        </span>
                    </div>
                </div>
            </div>

            {/* Agency Talking Points */}
            <div className="talking-points">
                <h3>Agency Talking Points</h3>
                <ul className="talking-points-list">
                    {skpResults.agencyInsights.agencyTalkingPoints.map((point, index) => (
                        <li key={index}>{point}</li>
                    ))}
                </ul>
            </div>

            {/* Knowledge Gaps */}
            <div className="knowledge-gaps">
                <h3>Critical Knowledge Gaps</h3>
                <div className="gaps-grid">
                    {skpResults.gaps.slice(0, 4).map((gap, index) => (
                        <div key={index} className={`gap-card priority-${gap.priority.toLowerCase()}`}>
                            <div className="gap-header">
                                <h4>{gap.topic}</h4>
                                <span className={`priority-badge priority-${gap.priority.toLowerCase()}`}>
                                    {gap.priority}
                                </span>
                            </div>
                            <p>{gap.reasoning}</p>
                            <div className="gap-content-types">
                                <strong>Recommended Content:</strong>
                                <ul>
                                    {gap.contentTypes.map((type, i) => (
                                        <li key={i}>{type}</li>
                                    ))}
                                </ul>
                            </div>
                            <p className="gap-impact"><strong>Expected Impact:</strong> {gap.expectedImpact}</p>
                        </div>
                    ))}
                </div>
            </div>

            {/* Next Actions */}
            <div className="next-actions">
                <h3>Strategic Next Actions</h3>
                <div className="actions-list">
                    {skpResults.nextActions.slice(0, 5).map((action, index) => (
                        <div key={index} className={`action-item priority-${action.priority.toLowerCase()}`}>
                            <div className="action-header">
                                <h4>{action.title}</h4>
                                <div className="action-meta">
                                    <span className={`priority-badge priority-${action.priority.toLowerCase()}`}>
                                        {action.priority}
                                    </span>
                                    <span className="timeframe">{action.timeframe}</span>
                                </div>
                            </div>
                            <p>{action.description}</p>
                            <div className="action-deliverables">
                                <strong>Deliverables:</strong>
                                <ul>
                                    {action.deliverables.map((deliverable, i) => (
                                        <li key={i}>{deliverable}</li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Footer */}
            <div className="skp-footer">
                <p>Powered by {skpResults.agencyBranding.powered_by}</p>
                <p>Analysis Depth: {skpResults.agencyBranding.analysis_depth}</p>
            </div>
        </div>
    );
};

export default SKPAnalytics;