require('dotenv').config();
const neo4j = require('neo4j-driver');
const fs = require('fs');
const path = require('path');

/**
 * Neo4j Database Setup Script
 * Initializes schema, constraints, and sample data
 */
async function setupNeo4j() {
    const driver = neo4j.driver(
        process.env.NEO4J_URI || 'bolt://localhost:7687',
        neo4j.auth.basic(
            process.env.NEO4J_USER || 'neo4j',
            process.env.NEO4J_PASSWORD || 'intentflow_admin'
        )
    );

    const session = driver.session();

    try {
        console.log('🔧 Setting up Neo4j database...');

        // Read and execute schema file
        const schemaPath = path.join(__dirname, '..', 'database', 'neo4j', 'schema.cypher');
        
        if (fs.existsSync(schemaPath)) {
            const schemaQueries = fs.readFileSync(schemaPath, 'utf8')
                .split(';')
                .map(query => query.trim())
                .filter(query => query && !query.startsWith('//'));

            for (const query of schemaQueries) {
                if (query) {
                    try {
                        await session.run(query);
                        console.log('✅ Executed:', query.substring(0, 60) + '...');
                    } catch (error) {
                        if (error.message.includes('already exists')) {
                            console.log('⚠️ Already exists:', query.substring(0, 60) + '...');
                        } else {
                            console.error('❌ Error executing query:', query.substring(0, 60));
                            console.error('   Error:', error.message);
                        }
                    }
                }
            }
        }

        // Test connectivity and show status
        const result = await session.run('CALL db.labels()');
        const labels = result.records.map(record => record.get(0));
        
        console.log('\n✅ Neo4j setup completed successfully!');
        console.log('📊 Available node labels:', labels.join(', ') || 'None yet');

        const statsResult = await session.run(`
            MATCH (n) 
            RETURN count(n) as nodeCount, 
                   count{(n)-[]->()} as relationshipCount
        `);
        
        if (statsResult.records.length > 0) {
            const stats = statsResult.records[0];
            console.log(`📈 Current database stats:`);
            console.log(`   Nodes: ${stats.get('nodeCount')}`);
            console.log(`   Relationships: ${stats.get('relationshipCount')}`);
        }

        console.log('\n🌐 Neo4j Browser: http://localhost:7474');
        console.log('🔑 Login: neo4j / intentflow_admin');

    } catch (error) {
        console.error('❌ Neo4j setup failed:', error);
        throw error;
    } finally {
        await session.close();
        await driver.close();
    }
}

// Run setup if called directly
if (require.main === module) {
    setupNeo4j()
        .then(() => {
            console.log('\n🎉 Neo4j setup complete!');
            process.exit(0);
        })
        .catch((error) => {
            console.error('\n💥 Setup failed:', error);
            process.exit(1);
        });
}

module.exports = setupNeo4j;