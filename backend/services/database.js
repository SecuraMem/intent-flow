require('dotenv').config();
const { Pool } = require('pg');
const neo4j = require('neo4j-driver');

/**
 * Database Service
 * Handles connections to both PostgreSQL (multi-tenant data) and Neo4j (knowledge graphs)
 */
class DatabaseService {
    constructor() {
        this.pgPool = null;
        this.neo4jDriver = null;
        this.isConnected = false;
    }

    /**
     * Initialize database connections
     */
    async connect() {
        try {
            // PostgreSQL connection
            this.pgPool = new Pool({
                host: process.env.POSTGRES_HOST || 'localhost',
                port: process.env.POSTGRES_PORT || 5432,
                database: process.env.POSTGRES_DB || 'intentflow',
                user: process.env.POSTGRES_USER || 'intentflow_admin',
                password: process.env.POSTGRES_PASSWORD || 'intentflow_secure_pass',
                max: 20, // Maximum number of connections
                idleTimeoutMillis: 30000,
                connectionTimeoutMillis: 2000,
            });

            // Test PostgreSQL connection
            const pgClient = await this.pgPool.connect();
            await pgClient.query('SELECT NOW()');
            pgClient.release();
            console.log('✅ PostgreSQL connected successfully');

            // Neo4j connection
            const neo4jUri = process.env.NEO4J_URI || 'bolt://localhost:7687';
            const neo4jUser = process.env.NEO4J_USER || 'neo4j';
            const neo4jPassword = process.env.NEO4J_PASSWORD || 'intentflow_admin';

            this.neo4jDriver = neo4j.driver(
                neo4jUri,
                neo4j.auth.basic(neo4jUser, neo4jPassword),
                {
                    disableLosslessIntegers: true,
                    maxConnectionPoolSize: 50,
                    connectionAcquisitionTimeout: 2000
                }
            );

            // Test Neo4j connection
            const neo4jSession = this.neo4jDriver.session();
            await neo4jSession.run('CALL db.ping()');
            await neo4jSession.close();
            console.log('✅ Neo4j connected successfully');

            this.isConnected = true;
            return true;

        } catch (error) {
            console.error('❌ Database connection failed:', error);
            throw error;
        }
    }

    /**
     * Close database connections
     */
    async disconnect() {
        try {
            if (this.pgPool) {
                await this.pgPool.end();
                console.log('📦 PostgreSQL disconnected');
            }

            if (this.neo4jDriver) {
                await this.neo4jDriver.close();
                console.log('📦 Neo4j disconnected');
            }

            this.isConnected = false;
        } catch (error) {
            console.error('❌ Error disconnecting databases:', error);
        }
    }

    /**
     * PostgreSQL query execution
     */
    async query(text, params = []) {
        if (!this.pgPool) {
            throw new Error('PostgreSQL not connected');
        }

        const start = Date.now();
        try {
            const result = await this.pgPool.query(text, params);
            const duration = Date.now() - start;
            
            console.log('🔍 PostgreSQL Query:', {
                query: text.substring(0, 100) + (text.length > 100 ? '...' : ''),
                duration: `${duration}ms`,
                rows: result.rowCount
            });

            return result;
        } catch (error) {
            console.error('❌ PostgreSQL Query Error:', {
                query: text.substring(0, 100),
                error: error.message
            });
            throw error;
        }
    }

    /**
     * Neo4j query execution
     */
    async neo4jQuery(cypher, params = {}, database = 'neo4j') {
        if (!this.neo4jDriver) {
            throw new Error('Neo4j not connected');
        }

        const session = this.neo4jDriver.session({ database });
        const start = Date.now();

        try {
            const result = await session.run(cypher, params);
            const duration = Date.now() - start;

            console.log('🕸️ Neo4j Query:', {
                query: cypher.substring(0, 100) + (cypher.length > 100 ? '...' : ''),
                duration: `${duration}ms`,
                records: result.records.length
            });

            return result.records;
        } catch (error) {
            console.error('❌ Neo4j Query Error:', {
                query: cypher.substring(0, 100),
                error: error.message
            });
            throw error;
        } finally {
            await session.close();
        }
    }

    /**
     * Transaction wrapper for PostgreSQL
     */
    async transaction(callback) {
        const client = await this.pgPool.connect();
        
        try {
            await client.query('BEGIN');
            const result = await callback(client);
            await client.query('COMMIT');
            return result;
        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }
    }

    /**
     * Neo4j write transaction
     */
    async neo4jWriteTransaction(callback, database = 'neo4j') {
        const session = this.neo4jDriver.session({ database });
        
        try {
            return await session.executeWrite(callback);
        } catch (error) {
            console.error('❌ Neo4j Write Transaction Error:', error);
            throw error;
        } finally {
            await session.close();
        }
    }

    /**
     * Neo4j read transaction
     */
    async neo4jReadTransaction(callback, database = 'neo4j') {
        const session = this.neo4jDriver.session({ database });
        
        try {
            return await session.executeRead(callback);
        } catch (error) {
            console.error('❌ Neo4j Read Transaction Error:', error);
            throw error;
        } finally {
            await session.close();
        }
    }

    /**
     * Health check for both databases
     */
    async healthCheck() {
        const health = {
            postgresql: false,
            neo4j: false,
            timestamp: new Date().toISOString()
        };

        try {
            // Check PostgreSQL
            const pgResult = await this.query('SELECT 1 as healthy');
            health.postgresql = pgResult.rows[0]?.healthy === 1;
        } catch (error) {
            console.error('PostgreSQL health check failed:', error.message);
        }

        try {
            // Check Neo4j
            const neo4jResult = await this.neo4jQuery('RETURN 1 as healthy');
            health.neo4j = neo4jResult[0]?.get('healthy') === 1;
        } catch (error) {
            console.error('Neo4j health check failed:', error.message);
        }

        return health;
    }

    /**
     * Get database statistics
     */
    async getStats() {
        const stats = {
            postgresql: {},
            neo4j: {},
            timestamp: new Date().toISOString()
        };

        try {
            // PostgreSQL stats
            const pgStats = await this.query(`
                SELECT 
                    schemaname,
                    tablename,
                    n_tup_ins as inserts,
                    n_tup_upd as updates,
                    n_tup_del as deletes,
                    n_live_tup as live_tuples
                FROM pg_stat_user_tables 
                ORDER BY schemaname, tablename
            `);
            
            stats.postgresql.tables = pgStats.rows;

            // Get connection info
            const pgConnections = await this.query(`
                SELECT count(*) as active_connections 
                FROM pg_stat_activity 
                WHERE state = 'active'
            `);
            stats.postgresql.activeConnections = parseInt(pgConnections.rows[0].active_connections);

        } catch (error) {
            console.error('Error fetching PostgreSQL stats:', error.message);
            stats.postgresql.error = error.message;
        }

        try {
            // Neo4j stats
            const neo4jStats = await this.neo4jQuery(`
                CALL apoc.meta.stats() YIELD labels, relTypesCount, nodeCount, relCount
                RETURN labels, relTypesCount, nodeCount, relCount
            `);

            if (neo4jStats.length > 0) {
                const record = neo4jStats[0];
                stats.neo4j = {
                    nodeCount: record.get('nodeCount'),
                    relationshipCount: record.get('relCount'),
                    labels: record.get('labels'),
                    relationshipTypes: record.get('relTypesCount')
                };
            }

        } catch (error) {
            console.error('Error fetching Neo4j stats:', error.message);
            stats.neo4j.error = error.message;
        }

        return stats;
    }

    /**
     * Clean up old data (maintenance function)
     */
    async cleanup(options = {}) {
        const {
            deleteOldUsageLogs = true,
            deleteArchivedGraphs = false,
            daysToKeep = 90
        } = options;

        const results = {
            usageLogsDeleted: 0,
            archivedGraphsDeleted: 0,
            neo4jOrphanedNodesDeleted: 0
        };

        try {
            if (deleteOldUsageLogs) {
                const result = await this.query(`
                    DELETE FROM usage_logs 
                    WHERE created_at < NOW() - INTERVAL '${daysToKeep} days'
                `);
                results.usageLogsDeleted = result.rowCount;
            }

            if (deleteArchivedGraphs) {
                const result = await this.query(`
                    DELETE FROM knowledge_graphs 
                    WHERE status = 'archived' 
                    AND created_at < NOW() - INTERVAL '${daysToKeep} days'
                `);
                results.archivedGraphsDeleted = result.rowCount;
            }

            // Clean up orphaned Neo4j nodes
            const neo4jCleanup = await this.neo4jQuery(`
                MATCH (n) 
                WHERE NOT EXISTS((n)-[]-()) 
                AND n.createdAt < datetime() - duration({days: ${daysToKeep}})
                DELETE n
                RETURN count(n) as deleted
            `);

            if (neo4jCleanup.length > 0) {
                results.neo4jOrphanedNodesDeleted = neo4jCleanup[0].get('deleted');
            }

        } catch (error) {
            console.error('Error during database cleanup:', error);
            throw error;
        }

        return results;
    }
}

// Export singleton instance
const databaseService = new DatabaseService();

module.exports = databaseService;