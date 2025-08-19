const databaseService = require('./database');
const { v4: uuidv4 } = require('uuid');

/**
 * Knowledge Graph Service
 * Handles knowledge graph persistence, querying, and analytics using Neo4j
 */
class KnowledgeGraphService {
    constructor() {
        this.databaseService = databaseService;
    }

    /**
     * Save a knowledge graph to both PostgreSQL and Neo4j
     */
    async saveKnowledgeGraph(graphData, metadata) {
        const {
            agencyId,
            clientId,
            userId,
            topic,
            inputData,
            generationTimeMs,
            version = 1
        } = metadata;

        const graphId = uuidv4();
        const neo4jGraphId = `graph_${graphId.replace(/-/g, '_')}`;

        try {
            // Start transaction in PostgreSQL
            const pgResult = await this.databaseService.transaction(async (client) => {
                // Insert knowledge graph record
                const insertResult = await client.query(`
                    INSERT INTO knowledge_graphs (
                        id, client_id, agency_id, user_id, topic, version,
                        input_data, graph_data, neo4j_graph_id,
                        generation_time_ms, node_count, link_count, connectivity_score
                    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
                    RETURNING id, created_at
                `, [
                    graphId,
                    clientId,
                    agencyId,
                    userId,
                    topic,
                    version,
                    JSON.stringify(inputData),
                    JSON.stringify(graphData),
                    neo4jGraphId,
                    generationTimeMs,
                    graphData.nodes?.length || 0,
                    graphData.links?.length || 0,
                    graphData.links ? (graphData.links.length * 2) / graphData.nodes.length : 0
                ]);

                // Log usage
                await client.query(`
                    INSERT INTO usage_logs (agency_id, user_id, client_id, action, resource_type, resource_id, metadata, response_time_ms)
                    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
                `, [
                    agencyId,
                    userId,
                    clientId,
                    'graph_generated',
                    'knowledge_graph',
                    graphId,
                    JSON.stringify({
                        topic,
                        nodeCount: graphData.nodes?.length || 0,
                        linkCount: graphData.links?.length || 0
                    }),
                    generationTimeMs
                ]);

                return insertResult.rows[0];
            });

            // Save to Neo4j
            await this.saveToNeo4j(graphId, graphData, {
                agencyId,
                clientId,
                userId,
                topic,
                neo4jGraphId,
                createdAt: pgResult.created_at
            });

            console.log(`✅ Knowledge graph saved: ${graphId}`);
            return {
                id: graphId,
                neo4jGraphId,
                createdAt: pgResult.created_at
            };

        } catch (error) {
            console.error('❌ Error saving knowledge graph:', error);
            throw error;
        }
    }

    /**
     * Save graph data to Neo4j
     */
    async saveToNeo4j(graphId, graphData, metadata) {
        const { agencyId, clientId, userId, topic, neo4jGraphId, createdAt } = metadata;

        try {
            await this.databaseService.neo4jWriteTransaction(async (tx) => {
                // Create Graph node
                await tx.run(`
                    MERGE (g:Graph {id: $graphId})
                    SET g.topic = $topic,
                        g.agencyId = $agencyId,
                        g.clientId = $clientId,
                        g.userId = $userId,
                        g.neo4jGraphId = $neo4jGraphId,
                        g.nodeCount = $nodeCount,
                        g.linkCount = $linkCount,
                        g.connectivityScore = $connectivityScore,
                        g.createdAt = datetime($createdAt)
                `, {
                    graphId,
                    topic,
                    agencyId,
                    clientId,
                    userId,
                    neo4jGraphId,
                    nodeCount: graphData.nodes?.length || 0,
                    linkCount: graphData.links?.length || 0,
                    connectivityScore: graphData.links ? (graphData.links.length * 2) / graphData.nodes.length : 0,
                    createdAt: createdAt.toISOString()
                });

                // Create Topic nodes
                if (graphData.nodes) {
                    for (const node of graphData.nodes) {
                        const nodeId = `${graphId}_${node.id.replace(/[^a-zA-Z0-9]/g, '_')}`;
                        
                        await tx.run(`
                            CREATE (t:Topic {
                                id: $nodeId,
                                originalId: $originalId,
                                graphId: $graphId,
                                group: $group,
                                size: $size,
                                description: $description,
                                createdAt: datetime($createdAt)
                            })
                        `, {
                            nodeId,
                            originalId: node.id,
                            graphId,
                            group: node.group || 'unknown',
                            size: node.size || 10,
                            description: node.description || '',
                            createdAt: createdAt.toISOString()
                        });

                        // Connect to Graph
                        await tx.run(`
                            MATCH (g:Graph {id: $graphId})
                            MATCH (t:Topic {id: $nodeId})
                            MERGE (g)-[:CONTAINS_TOPIC]->(t)
                        `, { graphId, nodeId });
                    }
                }

                // Create relationships between Topics
                if (graphData.links) {
                    for (const link of graphData.links) {
                        const sourceId = `${graphId}_${link.source.replace ? link.source.replace(/[^a-zA-Z0-9]/g, '_') : link.source}`;
                        const targetId = `${graphId}_${link.target.replace ? link.target.replace(/[^a-zA-Z0-9]/g, '_') : link.target}`;

                        await tx.run(`
                            MATCH (source:Topic {id: $sourceId})
                            MATCH (target:Topic {id: $targetId})
                            MERGE (source)-[r:RELATES_TO]->(target)
                            SET r.strength = $strength,
                                r.type = $type,
                                r.graphId = $graphId
                        `, {
                            sourceId,
                            targetId,
                            strength: link.strength || 0.5,
                            type: link.type || 'strategic',
                            graphId
                        });
                    }
                }

                // Connect Graph to Agency and Client
                await tx.run(`
                    MATCH (g:Graph {id: $graphId})
                    MERGE (a:Agency {id: $agencyId})
                    MERGE (c:Client {id: $clientId})
                    MERGE (a)-[:OWNS_GRAPH]->(g)
                    MERGE (c)-[:HAS_GRAPH]->(g)
                `, { graphId, agencyId, clientId });
            });

            console.log(`✅ Neo4j graph saved: ${neo4jGraphId}`);

        } catch (error) {
            console.error('❌ Error saving to Neo4j:', error);
            throw error;
        }
    }

    /**
     * Retrieve knowledge graph by ID
     */
    async getKnowledgeGraph(graphId, includeNeo4jData = false) {
        try {
            // Get from PostgreSQL
            const result = await this.databaseService.query(`
                SELECT kg.*, c.name as client_name, a.name as agency_name
                FROM knowledge_graphs kg
                LEFT JOIN clients c ON kg.client_id = c.id
                LEFT JOIN agencies a ON kg.agency_id = a.id
                WHERE kg.id = $1
            `, [graphId]);

            if (result.rows.length === 0) {
                return null;
            }

            const graph = result.rows[0];

            if (includeNeo4jData) {
                // Enrich with Neo4j analytics
                const neo4jData = await this.getGraphAnalytics(graphId);
                graph.analytics = neo4jData;
            }

            return {
                ...graph,
                input_data: typeof graph.input_data === 'string' ? JSON.parse(graph.input_data) : graph.input_data,
                graph_data: typeof graph.graph_data === 'string' ? JSON.parse(graph.graph_data) : graph.graph_data
            };

        } catch (error) {
            console.error('❌ Error retrieving knowledge graph:', error);
            throw error;
        }
    }

    /**
     * Get analytics for a knowledge graph from Neo4j
     */
    async getGraphAnalytics(graphId) {
        try {
            const analytics = {};

            // Get centrality metrics
            const centralityResult = await this.databaseService.neo4jQuery(`
                MATCH (g:Graph {id: $graphId})-[:CONTAINS_TOPIC]->(t:Topic)
                OPTIONAL MATCH (t)-[r:RELATES_TO]-()
                WITH t, count(r) as degree
                RETURN t.originalId as nodeId, t.group as nodeGroup, degree
                ORDER BY degree DESC
                LIMIT 10
            `, { graphId });

            analytics.topNodes = centralityResult.map(record => ({
                id: record.get('nodeId'),
                group: record.get('nodeGroup'),
                connections: record.get('degree')
            }));

            // Get group distribution
            const groupResult = await this.databaseService.neo4jQuery(`
                MATCH (g:Graph {id: $graphId})-[:CONTAINS_TOPIC]->(t:Topic)
                RETURN t.group as group, count(t) as count
                ORDER BY count DESC
            `, { graphId });

            analytics.groupDistribution = groupResult.map(record => ({
                group: record.get('group'),
                count: record.get('count')
            }));

            // Get connectivity score
            const connectivityResult = await this.databaseService.neo4jQuery(`
                MATCH (g:Graph {id: $graphId})
                RETURN g.connectivityScore as score, g.nodeCount as nodes, g.linkCount as links
            `, { graphId });

            if (connectivityResult.length > 0) {
                const record = connectivityResult[0];
                analytics.connectivity = {
                    score: record.get('score'),
                    nodes: record.get('nodes'),
                    links: record.get('links'),
                    density: record.get('links') / (record.get('nodes') * (record.get('nodes') - 1) / 2)
                };
            }

            return analytics;

        } catch (error) {
            console.error('❌ Error getting graph analytics:', error);
            return {};
        }
    }

    /**
     * Find similar knowledge graphs
     */
    async findSimilarGraphs(graphId, limit = 5) {
        try {
            const result = await this.databaseService.neo4jQuery(`
                MATCH (g1:Graph {id: $graphId})-[:CONTAINS_TOPIC]->(t1:Topic)
                MATCH (g2:Graph)-[:CONTAINS_TOPIC]->(t2:Topic)
                WHERE g1 <> g2 AND t1.group = t2.group
                WITH g1, g2, count(*) as commonGroups
                MATCH (g1)-[:CONTAINS_TOPIC]->(all1:Topic)
                MATCH (g2)-[:CONTAINS_TOPIC]->(all2:Topic)
                WITH g1, g2, commonGroups, count(DISTINCT all1) as nodes1, count(DISTINCT all2) as nodes2
                WITH g1, g2, commonGroups, nodes1, nodes2, 
                     toFloat(commonGroups) / (nodes1 + nodes2 - commonGroups) as jaccardSimilarity
                WHERE jaccardSimilarity > 0.1
                RETURN g2.id as similarGraphId, g2.topic as topic, 
                       g2.agencyId as agencyId, g2.clientId as clientId,
                       jaccardSimilarity
                ORDER BY jaccardSimilarity DESC
                LIMIT $limit
            `, { graphId, limit });

            return result.map(record => ({
                id: record.get('similarGraphId'),
                topic: record.get('topic'),
                agencyId: record.get('agencyId'),
                clientId: record.get('clientId'),
                similarity: record.get('jaccardSimilarity')
            }));

        } catch (error) {
            console.error('❌ Error finding similar graphs:', error);
            return [];
        }
    }

    /**
     * Get graphs for an agency with optional filtering
     */
    async getAgencyGraphs(agencyId, options = {}) {
        const {
            clientId = null,
            topic = null,
            limit = 50,
            offset = 0,
            sortBy = 'created_at',
            sortOrder = 'DESC'
        } = options;

        try {
            let query = `
                SELECT kg.*, c.name as client_name
                FROM knowledge_graphs kg
                LEFT JOIN clients c ON kg.client_id = c.id
                WHERE kg.agency_id = $1
                AND kg.status != 'deleted'
            `;
            const params = [agencyId];
            let paramIndex = 2;

            if (clientId) {
                query += ` AND kg.client_id = $${paramIndex}`;
                params.push(clientId);
                paramIndex++;
            }

            if (topic) {
                query += ` AND kg.topic ILIKE $${paramIndex}`;
                params.push(`%${topic}%`);
                paramIndex++;
            }

            query += ` ORDER BY kg.${sortBy} ${sortOrder}`;
            query += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
            params.push(limit, offset);

            const result = await this.databaseService.query(query, params);

            return result.rows.map(row => ({
                ...row,
                input_data: typeof row.input_data === 'string' ? JSON.parse(row.input_data) : row.input_data,
                graph_data: typeof row.graph_data === 'string' ? JSON.parse(row.graph_data) : row.graph_data
            }));

        } catch (error) {
            console.error('❌ Error getting agency graphs:', error);
            throw error;
        }
    }

    /**
     * Archive a knowledge graph
     */
    async archiveGraph(graphId, userId) {
        try {
            const result = await this.databaseService.query(`
                UPDATE knowledge_graphs 
                SET status = 'archived', updated_at = NOW()
                WHERE id = $1
                RETURNING id, agency_id
            `, [graphId]);

            if (result.rows.length === 0) {
                throw new Error('Graph not found');
            }

            const { agency_id } = result.rows[0];

            // Log the action
            await this.databaseService.query(`
                INSERT INTO usage_logs (agency_id, user_id, action, resource_type, resource_id, metadata)
                VALUES ($1, $2, $3, $4, $5, $6)
            `, [
                agency_id,
                userId,
                'graph_archived',
                'knowledge_graph',
                graphId,
                JSON.stringify({ archivedAt: new Date().toISOString() })
            ]);

            console.log(`✅ Graph archived: ${graphId}`);
            return true;

        } catch (error) {
            console.error('❌ Error archiving graph:', error);
            throw error;
        }
    }

    /**
     * Delete a knowledge graph and its Neo4j data
     */
    async deleteGraph(graphId, userId) {
        try {
            await this.databaseService.transaction(async (client) => {
                // Get graph info before deletion
                const graphResult = await client.query(`
                    SELECT agency_id, neo4j_graph_id 
                    FROM knowledge_graphs 
                    WHERE id = $1
                `, [graphId]);

                if (graphResult.rows.length === 0) {
                    throw new Error('Graph not found');
                }

                const { agency_id, neo4j_graph_id } = graphResult.rows[0];

                // Delete from PostgreSQL
                await client.query('DELETE FROM knowledge_graphs WHERE id = $1', [graphId]);

                // Log the action
                await client.query(`
                    INSERT INTO usage_logs (agency_id, user_id, action, resource_type, resource_id, metadata)
                    VALUES ($1, $2, $3, $4, $5, $6)
                `, [
                    agency_id,
                    userId,
                    'graph_deleted',
                    'knowledge_graph',
                    graphId,
                    JSON.stringify({ deletedAt: new Date().toISOString() })
                ]);

                // Delete from Neo4j
                await this.databaseService.neo4jQuery(`
                    MATCH (g:Graph {id: $graphId})-[:CONTAINS_TOPIC]->(t:Topic)
                    DETACH DELETE t, g
                `, { graphId });

                console.log(`✅ Graph deleted: ${graphId}`);
            });

            return true;

        } catch (error) {
            console.error('❌ Error deleting graph:', error);
            throw error;
        }
    }

    /**
     * Get comprehensive graph statistics for an agency
     */
    async getAgencyGraphStats(agencyId) {
        try {
            const stats = {};

            // Basic counts from PostgreSQL
            const basicStats = await this.databaseService.query(`
                SELECT 
                    COUNT(*) as total_graphs,
                    COUNT(CASE WHEN status = 'active' THEN 1 END) as active_graphs,
                    COUNT(CASE WHEN status = 'archived' THEN 1 END) as archived_graphs,
                    AVG(node_count) as avg_nodes,
                    AVG(link_count) as avg_links,
                    AVG(connectivity_score) as avg_connectivity,
                    AVG(generation_time_ms) as avg_generation_time
                FROM knowledge_graphs 
                WHERE agency_id = $1
            `, [agencyId]);

            if (basicStats.rows.length > 0) {
                const row = basicStats.rows[0];
                stats.basic = {
                    totalGraphs: parseInt(row.total_graphs),
                    activeGraphs: parseInt(row.active_graphs),
                    archivedGraphs: parseInt(row.archived_graphs),
                    avgNodes: parseFloat(row.avg_nodes) || 0,
                    avgLinks: parseFloat(row.avg_links) || 0,
                    avgConnectivity: parseFloat(row.avg_connectivity) || 0,
                    avgGenerationTime: parseFloat(row.avg_generation_time) || 0
                };
            }

            // Top topics
            const topTopics = await this.databaseService.query(`
                SELECT topic, COUNT(*) as count
                FROM knowledge_graphs 
                WHERE agency_id = $1 AND status = 'active'
                GROUP BY topic
                ORDER BY count DESC
                LIMIT 10
            `, [agencyId]);

            stats.topTopics = topTopics.rows;

            // Monthly activity
            const monthlyActivity = await this.databaseService.query(`
                SELECT 
                    DATE_TRUNC('month', created_at) as month,
                    COUNT(*) as graphs_created
                FROM knowledge_graphs 
                WHERE agency_id = $1 
                AND created_at > NOW() - INTERVAL '12 months'
                GROUP BY DATE_TRUNC('month', created_at)
                ORDER BY month DESC
            `, [agencyId]);

            stats.monthlyActivity = monthlyActivity.rows;

            return stats;

        } catch (error) {
            console.error('❌ Error getting agency graph stats:', error);
            throw error;
        }
    }
}

module.exports = new KnowledgeGraphService();