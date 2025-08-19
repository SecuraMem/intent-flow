import React, { useState, useEffect } from 'react';
import './RevenueOpportunities.css';

const RevenueOpportunities = ({ clientData = {} }) => {
    const [opportunities, setOpportunities] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);

    useEffect(() => {
        fetchOpportunities();
    }, [clientData]);

    const fetchOpportunities = async () => {
        setIsLoading(true);
        setError(null);
        
        try {
            const response = await fetch('http://localhost:3001/api/opportunity-alerts', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    clientData,
                    thresholds: {
                        highValue: 10000,
                        mediumValue: 5000
                    }
                })
            });

            if (!response.ok) {
                throw new Error('Failed to fetch opportunities');
            }

            const results = await response.json();
            setOpportunities(results);
        } catch (err) {
            setError(err.message);
            console.error('Revenue Opportunities Error:', err);
        } finally {
            setIsLoading(false);
        }
    };

    const getSeverityColor = (severity) => {
        const colors = {
            'High': '#dc3545',
            'Medium': '#ffc107',
            'Low': '#28a745'
        };
        return colors[severity] || '#6c757d';
    };

    const getSeverityIcon = (severity) => {
        const icons = {
            'High': '🚨',
            'Medium': '⚡',
            'Low': '💡'
        };
        return icons[severity] || '📊';
    };

    const formatCurrency = (value) => {
        if (typeof value === 'string' && value.includes('$')) {
            return value;
        }
        return `$${value?.toLocaleString() || '0'}`;
    };

    if (isLoading) {
        return (
            <div className="revenue-opportunities loading">
                <div className="loading-spinner"></div>
                <p>Scanning for revenue opportunities...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="revenue-opportunities error">
                <h3>⚠️ Opportunity Scanner Error</h3>
                <p>{error}</p>
                <button onClick={fetchOpportunities} className="retry-btn">Retry Scan</button>
            </div>
        );
    }

    if (!opportunities) {
        return (
            <div className="revenue-opportunities no-data">
                <p>No opportunity data available.</p>
            </div>
        );
    }

    return (
        <div className="revenue-opportunities">
            <div className="opportunities-header">
                <h2>💰 Revenue Opportunities Dashboard</h2>
                <div className="summary-stats">
                    <div className="stat-card total-value">
                        <div className="stat-number">{opportunities.summary.estimatedTotalValue}</div>
                        <div className="stat-label">Total Opportunity Value</div>
                    </div>
                    <div className="stat-card opportunity-count">
                        <div className="stat-number">{opportunities.summary.totalOpportunities}</div>
                        <div className="stat-label">Active Opportunities</div>
                    </div>
                    <div className="stat-card high-priority">
                        <div className="stat-number">{opportunities.summary.highPriority}</div>
                        <div className="stat-label">High Priority</div>
                    </div>
                </div>
            </div>

            <div className="opportunities-grid">
                {opportunities.alerts.map((alert, index) => (
                    <div 
                        key={index} 
                        className={`opportunity-card severity-${alert.severity.toLowerCase()}`}
                    >
                        <div className="opportunity-header">
                            <div className="opportunity-icon">
                                {getSeverityIcon(alert.severity)}
                            </div>
                            <div className="opportunity-meta">
                                <span 
                                    className="severity-badge"
                                    style={{ backgroundColor: getSeverityColor(alert.severity) }}
                                >
                                    {alert.severity} Priority
                                </span>
                                <span className="opportunity-type">{alert.type}</span>
                            </div>
                        </div>

                        <div className="opportunity-content">
                            <h3>{alert.title}</h3>
                            <p className="opportunity-description">{alert.description}</p>
                            
                            <div className="opportunity-value-section">
                                <div className="value-display">
                                    <span className="value-label">Estimated Value:</span>
                                    <span className="value-amount">{alert.estimatedValue}</span>
                                </div>
                                <div className="time-display">
                                    <span className="time-label">Time to Capture:</span>
                                    <span className="time-amount">{alert.timeToCapture}</span>
                                </div>
                            </div>

                            <div className="recommended-actions">
                                <h4>Recommended Actions:</h4>
                                <ul>
                                    {alert.recommendedActions.map((action, actionIndex) => (
                                        <li key={actionIndex}>{action}</li>
                                    ))}
                                </ul>
                            </div>

                            <div className="opportunity-footer">
                                <span className="detected-time">
                                    Detected: {new Date(alert.detectedAt).toLocaleDateString()}
                                </span>
                                <button className="action-btn">Take Action</button>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            <div className="opportunities-summary">
                <div className="next-review">
                    <h3>📅 Next Opportunity Review</h3>
                    <p>
                        Scheduled for: <strong>
                            {new Date(opportunities.summary.nextReviewDate).toLocaleDateString()}
                        </strong>
                    </p>
                    <p>
                        Our AI continuously monitors market trends, competitor activities, and client performance 
                        to identify new revenue opportunities for your agency.
                    </p>
                </div>

                <div className="opportunity-pipeline">
                    <h3>💼 Opportunity Pipeline Value</h3>
                    <div className="pipeline-breakdown">
                        <div className="pipeline-item high">
                            <span className="pipeline-label">High Priority:</span>
                            <span className="pipeline-value">
                                {opportunities.alerts
                                    .filter(a => a.severity === 'High')
                                    .reduce((sum, a) => {
                                        const value = a.estimatedValue.match(/\$(\d{1,3}(?:,\d{3})*)/);
                                        return sum + (value ? parseInt(value[1].replace(',', '')) : 0);
                                    }, 0)
                                    .toLocaleString()}
                            </span>
                        </div>
                        <div className="pipeline-item medium">
                            <span className="pipeline-label">Medium Priority:</span>
                            <span className="pipeline-value">
                                {opportunities.alerts
                                    .filter(a => a.severity === 'Medium')
                                    .reduce((sum, a) => {
                                        const value = a.estimatedValue.match(/\$(\d{1,3}(?:,\d{3})*)/);
                                        return sum + (value ? parseInt(value[1].replace(',', '')) : 0);
                                    }, 0)
                                    .toLocaleString()}
                            </span>
                        </div>
                        <div className="pipeline-item low">
                            <span className="pipeline-label">Low Priority:</span>
                            <span className="pipeline-value">
                                {opportunities.alerts
                                    .filter(a => a.severity === 'Low')
                                    .reduce((sum, a) => {
                                        const value = a.estimatedValue.match(/\$(\d{1,3}(?:,\d{3})*)/);
                                        return sum + (value ? parseInt(value[1].replace(',', '')) : 0);
                                    }, 0)
                                    .toLocaleString()}
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            <div className="opportunities-cta">
                <div className="cta-content">
                    <h3>🚀 Ready to Capture These Opportunities?</h3>
                    <p>
                        Our SKP Analytics platform has identified <strong>{opportunities.summary.estimatedTotalValue}</strong> 
                        in potential revenue opportunities. Let's turn these insights into actual client results.
                    </p>
                    <div className="cta-buttons">
                        <button className="cta-primary">Schedule Strategy Call</button>
                        <button className="cta-secondary">Download Full Report</button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default RevenueOpportunities;