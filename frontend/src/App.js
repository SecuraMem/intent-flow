import React, { useState } from 'react';
import './App.css';
import KnowledgeGraph from './KnowledgeGraph';
import SKPAnalytics from './components/SKPAnalytics';
import RevenueOpportunities from './components/RevenueOpportunities';
import LeadMagnet from './components/LeadMagnet';

function App() {
  const [topic, setTopic] = useState('');
  const [graphData, setGraphData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedNode, setSelectedNode] = useState(null);
  const [highlightedPath, setHighlightedPath] = useState(null);
  const [strategicReport, setStrategicReport] = useState(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [activeView, setActiveView] = useState('graph'); // 'graph', 'skp', 'revenue', 'leadgen'
  const [clientData, setClientData] = useState({
    industry: 'B2B SaaS',
    clientName: 'Demo Client',
    targetAudience: 'Marketing professionals'
  });

  const handleGenerateGraph = async () => {
    if (!topic.trim()) return;
    
    setLoading(true);
    setError(null);
    setGraphData(null);
    setSelectedNode(null);
    setHighlightedPath(null);

    try {
      const response = await fetch(`http://localhost:3001/api/generate-graph?topic=${encodeURIComponent(topic)}`);
      if (!response.ok) {
        throw new Error('Failed to generate graph');
      }
      const data = await response.json();
      console.log('Generated graph data:', data);
      setGraphData(data);
    } catch (error) {
      console.error('Error generating graph:', error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleGenerateGraph();
    }
  };

  const handleNodeSelect = (nodeData) => {
    setSelectedNode(nodeData);
  };

  const handlePathHighlight = (pathType) => {
    setHighlightedPath(pathType);
  };

  const resetHighlights = () => {
    setHighlightedPath(null);
    setSelectedNode(null);
  };

  const handleGenerateReport = async () => {
    if (!graphData) return;
    
    setReportLoading(true);
    setError(null);
    
    try {
      const response = await fetch('http://localhost:3001/api/generate-report', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          graphData: graphData,
          topic: topic,
          clientGoals: null // Could be expanded later
        }),
      });
      
      if (!response.ok) {
        throw new Error('Failed to generate strategic report');
      }
      
      const reportData = await response.json();
      setStrategicReport(reportData);
      setShowReport(true);
      console.log('Strategic report generated:', reportData);
    } catch (error) {
      console.error('Error generating report:', error);
      setError('Failed to generate strategic report: ' + error.message);
    } finally {
      setReportLoading(false);
    }
  };

  const handleExportPDF = async () => {
    if (!strategicReport) return;
    
    try {
      const response = await fetch('http://localhost:3001/api/export-report-pdf', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          reportData: strategicReport
        }),
      });
      
      if (!response.ok) {
        throw new Error('Failed to generate PDF');
      }
      
      // Create blob from response
      const blob = await response.blob();
      
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Strategic-Report-${strategicReport.topic.replace(/[^a-z0-9]/gi, '-')}-${new Date().toISOString().split('T')[0]}.pdf`;
      
      // Trigger download
      document.body.appendChild(link);
      link.click();
      
      // Cleanup
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      console.log('PDF downloaded successfully');
    } catch (error) {
      console.error('Error exporting PDF:', error);
      setError('Failed to export PDF: ' + error.message);
    }
  };

  // Color scheme for node types
  const nodeTypeColors = {
    core: "#ff6b6b",
    subtopic: "#4ecdc4", 
    question: "#45b7d1",
    tool: "#f9ca24",
    metric: "#6c5ce7",
    content: "#a29bfe"
  };

  const getGraphStats = () => {
    if (!graphData) return { nodes: 0, links: 0, questions: 0, opportunities: 0 };
    
    const questionCount = graphData.nodes?.filter(n => n.group === 'question').length || 0;
    const contentCount = graphData.nodes?.filter(n => n.group === 'content').length || 0;
    
    return {
      nodes: graphData.nodes?.length || 0,
      links: graphData.links?.length || 0,
      questions: questionCount,
      opportunities: contentCount
    };
  };

  const stats = getGraphStats();

  return (
    <div className="app">
      <header className="header">
        <h1>IntentFlow Knowledge Graph</h1>
        <p>B2B SaaS Marketing Intent Mapping - Interactive Demo</p>
      </header>
      
      <div className="container">
        <div className="sidebar">
          <div className="input-section">
            <h3>Generate Graph</h3>
            <div className="input-container">
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Enter a topic (e.g., B2B SaaS Marketing)"
                disabled={loading}
              />
              <button 
                onClick={handleGenerateGraph} 
                disabled={loading || !topic.trim()}
                className="generate-button"
              >
                {loading ? 'Generating...' : 'Generate Graph'}
              </button>
            </div>
            {error && <div className="error">{error}</div>}
          </div>

          {graphData && (
            <>
              <div className="legend">
                <h3>Node Types</h3>
                {Object.entries(nodeTypeColors).map(([type, color]) => (
                  <div key={type} className="legend-item">
                    <div className="legend-color" style={{ backgroundColor: color }}></div>
                    <span>{type.charAt(0).toUpperCase() + type.slice(1)}</span>
                  </div>
                ))}
              </div>
              
              <div className="controls">
                <h3>Explore</h3>
                <button 
                  className="control-button" 
                  onClick={() => handlePathHighlight('content')}
                >
                  Content Marketing Path
                </button>
                <button 
                  className="control-button" 
                  onClick={() => handlePathHighlight('lead')}
                >
                  Lead Gen Journey
                </button>
                <button 
                  className="control-button" 
                  onClick={() => handlePathHighlight('customer')}
                >
                  Customer Success Flow
                </button>
                <button 
                  className="control-button" 
                  onClick={resetHighlights}
                >
                  Reset View
                </button>
              </div>

              <div className="view-controls">
                <h3>Analytics Dashboard</h3>
                <div className="view-tabs">
                  <button 
                    className={`tab-button ${activeView === 'graph' ? 'active' : ''}`}
                    onClick={() => setActiveView('graph')}
                  >
                    Knowledge Graph
                  </button>
                  <button 
                    className={`tab-button ${activeView === 'skp' ? 'active' : ''}`}
                    onClick={() => setActiveView('skp')}
                    disabled={!graphData}
                  >
                    SKP Analytics
                  </button>
                  <button 
                    className={`tab-button ${activeView === 'revenue' ? 'active' : ''}`}
                    onClick={() => setActiveView('revenue')}
                    disabled={!graphData}
                  >
                    Revenue Opportunities
                  </button>
                  <button 
                    className={`tab-button ${activeView === 'leadgen' ? 'active' : ''}`}
                    onClick={() => setActiveView('leadgen')}
                  >
                    Lead Generation
                  </button>
                </div>
              </div>

              <div className="strategic-report">
                <h3>Strategic Intelligence</h3>
                <button 
                  className="generate-report-button" 
                  onClick={handleGenerateReport}
                  disabled={reportLoading}
                >
                  {reportLoading ? 'Generating Report...' : 'Generate Strategic Report'}
                </button>
                {strategicReport && (
                  <button 
                    className="view-report-button" 
                    onClick={() => setShowReport(true)}
                  >
                    View Report ({new Date(strategicReport.generatedAt).toLocaleDateString()})
                  </button>
                )}
              </div>
              
              <div className="stats">
                <h3>Graph Statistics</h3>
                <p><strong>{stats.nodes}</strong> interconnected topics</p>
                <p><strong>{stats.links}</strong> relationship mappings</p>
                <p><strong>{stats.questions}</strong> user intent questions</p>
                <p><strong>{stats.opportunities}</strong> content opportunities identified</p>
              </div>
            </>
          )}
        </div>
        
        <div className="main-content">
          {!graphData ? (
            <div className="placeholder">
              <h2>Welcome to IntentFlow SKP Platform</h2>
              <p>Transform agencies into SKP authority creators with our Strategic Knowledge Presence analytics platform.</p>
              {!loading && (
                <div className="sample-topics">
                  <h4>Try these sample topics:</h4>
                  <button onClick={() => setTopic('B2B SaaS Marketing')} className="sample-button">
                    B2B SaaS Marketing
                  </button>
                  <button onClick={() => setTopic('Digital Marketing Strategy')} className="sample-button">
                    Digital Marketing Strategy
                  </button>
                  <button onClick={() => setTopic('Content Marketing')} className="sample-button">
                    Content Marketing
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              {activeView === 'graph' && (
                <div className="graph-container">
                  <KnowledgeGraph 
                    data={graphData} 
                    onNodeSelect={handleNodeSelect}
                    highlightedPath={highlightedPath}
                    selectedNode={selectedNode}
                  />
                  {selectedNode && (
                    <div className="info-panel visible">
                      <h4>{selectedNode.id}</h4>
                      <p>{selectedNode.description}</p>
                      <div className="panel-connections">
                        <h5>Node Details:</h5>
                        <div className="node-detail">
                          <strong>Type:</strong> {selectedNode.group}
                        </div>
                        <div className="node-detail">
                          <strong>Importance:</strong> {selectedNode.size}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
              
              {activeView === 'skp' && (
                <div className="skp-container">
                  <SKPAnalytics 
                    graphData={graphData}
                    clientData={clientData}
                  />
                </div>
              )}
              
              {activeView === 'revenue' && (
                <div className="revenue-container">
                  <RevenueOpportunities 
                    clientData={clientData}
                  />
                </div>
              )}
              
              {activeView === 'leadgen' && (
                <div className="leadgen-container">
                  <LeadMagnet 
                    industry={clientData.industry}
                    agencyBranding={{
                      name: 'IntentFlow Partner Agency',
                      primaryColor: '#667eea',
                      email: 'hello@partneragency.com',
                      phone: '(555) 123-4567'
                    }}
                  />
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Strategic Report Modal */}
      {showReport && strategicReport && (
        <div className="report-modal">
          <div className="report-content">
            <div className="report-header">
              <h2>Strategic Intelligence Report</h2>
              <div className="report-meta">
                <span>Topic: {strategicReport.topic}</span>
                <span>Generated: {new Date(strategicReport.generatedAt).toLocaleString()}</span>
                <span>Nodes Analyzed: {strategicReport.graphStats.totalNodes}</span>
              </div>
              <button 
                className="close-report" 
                onClick={() => setShowReport(false)}
              >
                ×
              </button>
            </div>
            <div className="report-body">
              <div className="report-text">
                {strategicReport.report.split('\n').map((line, index) => {
                  if (line.startsWith('## ')) {
                    return <h2 key={index} className="report-h2">{line.replace('## ', '')}</h2>;
                  } else if (line.startsWith('### ')) {
                    return <h3 key={index} className="report-h3">{line.replace('### ', '')}</h3>;
                  } else if (line.trim() === '') {
                    return <br key={index} />;
                  } else if (line.startsWith('- ')) {
                    return <li key={index} className="report-li">{line.replace('- ', '')}</li>;
                  } else {
                    return <p key={index} className="report-p">{line}</p>;
                  }
                })}
              </div>
            </div>
            <div className="report-actions">
              <button 
                className="export-report-button"
                onClick={handleExportPDF}
              >
                Export as PDF
              </button>
              <button className="share-report-button">
                Share Report
              </button>
              <button 
                className="close-report-button"
                onClick={() => setShowReport(false)}
              >
                Close Report
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;