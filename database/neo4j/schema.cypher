// IntentFlow Neo4j Schema
// Knowledge Graph Database Structure

// Create constraints for uniqueness and performance
CREATE CONSTRAINT agency_id_unique IF NOT EXISTS FOR (a:Agency) REQUIRE a.id IS UNIQUE;
CREATE CONSTRAINT client_id_unique IF NOT EXISTS FOR (c:Client) REQUIRE c.id IS UNIQUE;
CREATE CONSTRAINT graph_id_unique IF NOT EXISTS FOR (g:Graph) REQUIRE g.id IS UNIQUE;
CREATE CONSTRAINT topic_id_unique IF NOT EXISTS FOR (t:Topic) REQUIRE t.id IS UNIQUE;
CREATE CONSTRAINT question_id_unique IF NOT EXISTS FOR (q:Question) REQUIRE q.id IS UNIQUE;
CREATE CONSTRAINT tool_id_unique IF NOT EXISTS FOR (tool:Tool) REQUIRE tool.id IS UNIQUE;
CREATE CONSTRAINT metric_id_unique IF NOT EXISTS FOR (m:Metric) REQUIRE m.id IS UNIQUE;
CREATE CONSTRAINT content_id_unique IF NOT EXISTS FOR (con:Content) REQUIRE con.id IS UNIQUE;

// Create indexes for performance
CREATE INDEX agency_name_index IF NOT EXISTS FOR (a:Agency) ON (a.name);
CREATE INDEX client_industry_index IF NOT EXISTS FOR (c:Client) ON (c.industry);
CREATE INDEX topic_group_index IF NOT EXISTS FOR (t:Topic) ON (t.group);
CREATE INDEX topic_size_index IF NOT EXISTS FOR (t:Topic) ON (t.size);
CREATE INDEX graph_created_index IF NOT EXISTS FOR (g:Graph) ON (g.createdAt);
CREATE INDEX graph_topic_index IF NOT EXISTS FOR (g:Graph) ON (g.topic);

// Sample data structure for development
// This will be populated by the application, but here's the schema:

// Agency nodes represent the SaaS tenants
// (:Agency {
//   id: "uuid",
//   name: "Agency Name",
//   subscriptionTier: "starter|professional|enterprise",
//   createdAt: datetime(),
//   settings: {}
// })

// Client nodes represent agency customers
// (:Client {
//   id: "uuid", 
//   name: "Client Name",
//   industry: "B2B SaaS",
//   agencyId: "uuid",
//   targetAudience: "description",
//   createdAt: datetime(),
//   settings: {}
// })

// Graph nodes represent knowledge graph sessions
// (:Graph {
//   id: "uuid",
//   topic: "B2B SaaS Marketing",
//   clientId: "uuid",
//   agencyId: "uuid",
//   userId: "uuid",
//   version: 1,
//   nodeCount: 28,
//   linkCount: 42,
//   connectivityScore: 3.0,
//   createdAt: datetime(),
//   inputData: {},
//   metadata: {}
// })

// Topic nodes represent individual knowledge graph nodes
// (:Topic {
//   id: "node-id",
//   graphId: "uuid",
//   group: "core|subtopic|question|tool|metric|content",
//   size: 15,
//   description: "detailed description",
//   industry: "B2B SaaS",
//   createdAt: datetime()
// })

// Question nodes represent user intent queries
// (:Question {
//   id: "question-id",
//   text: "What are the best project management tools?",
//   intent: "research|comparison|solution",
//   searchVolume: 5400,
//   difficulty: 0.6,
//   graphId: "uuid",
//   createdAt: datetime()
// })

// Tool nodes represent platforms and software
// (:Tool {
//   id: "tool-id",
//   name: "Slack",
//   category: "communication|project-management|analytics",
//   popularity: 0.8,
//   integrations: ["zapier", "google-workspace"],
//   graphId: "uuid",
//   createdAt: datetime()
// })

// Metric nodes represent KPIs and measurements
// (:Metric {
//   id: "metric-id",
//   name: "Customer Acquisition Cost",
//   type: "financial|performance|engagement",
//   importance: 0.9,
//   industry: "B2B SaaS",
//   graphId: "uuid",
//   createdAt: datetime()
// })

// Content nodes represent content types and formats
// (:Content {
//   id: "content-id",
//   type: "blog-post|whitepaper|webinar|case-study",
//   format: "text|video|audio|interactive",
//   difficulty: "beginner|intermediate|advanced",
//   estimatedEffort: "1-2 hours",
//   graphId: "uuid",
//   createdAt: datetime()
// })

// Relationship types and their properties:

// Agency relationships
// (:Agency)-[:HAS_CLIENT]->(:Client)
// (:Agency)-[:OWNS_GRAPH]->(:Graph)

// Client relationships  
// (:Client)-[:HAS_GRAPH]->(:Graph)

// Graph relationships
// (:Graph)-[:CONTAINS_TOPIC]->(:Topic)
// (:Graph)-[:CONTAINS_QUESTION]->(:Question)
// (:Graph)-[:CONTAINS_TOOL]->(:Tool)
// (:Graph)-[:CONTAINS_METRIC]->(:Metric)
// (:Graph)-[:CONTAINS_CONTENT]->(:Content)

// Knowledge graph internal relationships
// (:Topic)-[:RELATES_TO {strength: 0.8, type: "primary|strategic|tactical|metric|question"}]->(:Topic)
// (:Topic)-[:ANSWERS {relevance: 0.9}]->(:Question)
// (:Topic)-[:USES {integration: "native|api|webhook"}]->(:Tool)
// (:Topic)-[:MEASURES {frequency: "daily|weekly|monthly"}]->(:Metric)
// (:Topic)-[:GENERATES {priority: "high|medium|low"}]->(:Content)

// Cross-graph relationships for insights
// (:Question)-[:SIMILAR_TO {similarity: 0.7}]->(:Question)
// (:Tool)-[:COMPETES_WITH {market_share: 0.3}]->(:Tool)
// (:Content)-[:BUILDS_ON {sequence: 1}]->(:Content)

// Performance optimization relationships
// (:Topic)-[:CLUSTERS_WITH {distance: 0.2}]->(:Topic)
// (:Graph)-[:SIMILAR_TO {jaccard_similarity: 0.4}]->(:Graph)

// Create sample agency for development
MERGE (demo:Agency {
  id: "550e8400-e29b-41d4-a716-446655440000",
  name: "Demo Marketing Agency",
  subscriptionTier: "professional",
  createdAt: datetime(),
  settings: {
    branding: {
      primaryColor: "#2496ed",
      secondaryColor: "#0db7ed"
    }
  }
});

// Create sample client
MERGE (techstart:Client {
  id: "550e8400-e29b-41d4-a716-446655440010",
  name: "TechStart SaaS",
  industry: "B2B SaaS",
  agencyId: "550e8400-e29b-41d4-a716-446655440000",
  targetAudience: "B2B project managers and team leads",
  createdAt: datetime(),
  settings: {
    seedKeywords: ["project management", "team collaboration", "SaaS"],
    contentGoals: ["thought leadership", "lead generation"]
  }
});

// Create relationship
MERGE (demo)-[:HAS_CLIENT]->(techstart);

// Create indexes for full-text search
CALL db.index.fulltext.createNodeIndex("topicSearch", ["Topic"], ["id", "description"]) YIELD name;
CALL db.index.fulltext.createNodeIndex("questionSearch", ["Question"], ["text", "intent"]) YIELD name;
CALL db.index.fulltext.createNodeIndex("toolSearch", ["Tool"], ["name", "category"]) YIELD name;