-- IntentFlow PostgreSQL Schema
-- Production Multi-Tenant Database Structure

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create custom types
CREATE TYPE subscription_tier AS ENUM ('starter', 'professional', 'enterprise');
CREATE TYPE user_role AS ENUM ('owner', 'admin', 'user', 'viewer');
CREATE TYPE action_type AS ENUM ('graph_generated', 'report_created', 'pdf_exported', 'user_login', 'client_added');

-- Agency Management Table
CREATE TABLE agencies (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    subscription_tier subscription_tier DEFAULT 'starter',
    
    -- White-label branding settings
    white_label_settings JSONB DEFAULT '{
        "logo": {
            "primary": null,
            "favicon": null,
            "darkMode": null
        },
        "colors": {
            "primary": "#2496ed",
            "secondary": "#0db7ed",
            "accent": "#1e88e5",
            "background": "linear-gradient(135deg, #2496ed 0%, #0db7ed 100%)"
        },
        "typography": {
            "fontFamily": "Inter, sans-serif",
            "headingFont": "Poppins, sans-serif"
        },
        "reportBranding": {
            "companyName": null,
            "footer": null,
            "contactInfo": null
        }
    }',
    
    -- Billing and subscription info
    billing_info JSONB DEFAULT '{
        "stripeCustomerId": null,
        "subscriptionId": null,
        "planId": null,
        "billingCycle": "monthly",
        "nextBillingDate": null,
        "usage": {
            "graphsGenerated": 0,
            "reportsCreated": 0,
            "usersCount": 0,
            "clientsCount": 0
        },
        "limits": {
            "maxGraphsPerMonth": 50,
            "maxReportsPerMonth": 25,
            "maxUsers": 5,
            "maxClients": 10
        }
    }',
    
    -- Domain and customization
    custom_domain VARCHAR(255),
    subdomain VARCHAR(100) UNIQUE,
    
    -- Status and metadata
    is_active BOOLEAN DEFAULT true,
    trial_ends_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- User Management Table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    agency_id UUID REFERENCES agencies(id) ON DELETE CASCADE,
    
    -- Authentication
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    email_verified BOOLEAN DEFAULT false,
    email_verification_token VARCHAR(255),
    
    -- Profile information
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    avatar_url VARCHAR(500),
    
    -- Role and permissions
    role user_role DEFAULT 'user',
    permissions JSONB DEFAULT '{
        "canGenerateGraphs": true,
        "canCreateReports": true,
        "canManageClients": false,
        "canManageUsers": false,
        "canAccessBilling": false,
        "canCustomizeBranding": false
    }',
    
    -- Session and security
    last_login TIMESTAMP,
    login_count INTEGER DEFAULT 0,
    password_reset_token VARCHAR(255),
    password_reset_expires TIMESTAMP,
    two_factor_secret VARCHAR(32),
    two_factor_enabled BOOLEAN DEFAULT false,
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Client Management Table
CREATE TABLE clients (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    agency_id UUID REFERENCES agencies(id) ON DELETE CASCADE,
    
    -- Client information
    name VARCHAR(255) NOT NULL,
    industry VARCHAR(100),
    website_url VARCHAR(500),
    description TEXT,
    
    -- Client-specific settings
    settings JSONB DEFAULT '{
        "targetAudience": null,
        "seedKeywords": [],
        "industry": null,
        "competitorUrls": [],
        "contentGoals": [],
        "brandVoice": null,
        "preferredContentTypes": []
    }',
    
    -- Contact information
    contact_info JSONB DEFAULT '{
        "primaryContact": {
            "name": null,
            "email": null,
            "phone": null,
            "role": null
        },
        "billingContact": {
            "name": null,
            "email": null,
            "phone": null
        }
    }',
    
    -- Status and metadata
    is_active BOOLEAN DEFAULT true,
    onboarded_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Knowledge Graph Sessions Table
CREATE TABLE knowledge_graphs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    agency_id UUID REFERENCES agencies(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    
    -- Graph metadata
    topic VARCHAR(255) NOT NULL,
    version INTEGER DEFAULT 1,
    
    -- Input parameters
    input_data JSONB NOT NULL DEFAULT '{}',
    
    -- Generated graph data
    graph_data JSONB NOT NULL DEFAULT '{}',
    
    -- Strategic report data (if generated)
    report_data JSONB,
    
    -- Neo4j integration
    neo4j_graph_id VARCHAR(255),
    neo4j_session_id VARCHAR(255),
    
    -- Performance metrics
    generation_time_ms INTEGER,
    node_count INTEGER,
    link_count INTEGER,
    connectivity_score DECIMAL(4,3),
    
    -- Status and metadata
    status VARCHAR(50) DEFAULT 'active', -- active, archived, deleted
    is_template BOOLEAN DEFAULT false,
    tags TEXT[],
    notes TEXT,
    
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Usage Tracking and Analytics
CREATE TABLE usage_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    agency_id UUID REFERENCES agencies(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
    
    -- Action details
    action action_type NOT NULL,
    resource_type VARCHAR(100),
    resource_id UUID,
    
    -- Request metadata
    metadata JSONB DEFAULT '{}',
    user_agent TEXT,
    ip_address INET,
    
    -- Performance tracking
    response_time_ms INTEGER,
    success BOOLEAN DEFAULT true,
    error_message TEXT,
    
    created_at TIMESTAMP DEFAULT NOW()
);

-- API Keys and Tokens
CREATE TABLE api_keys (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    agency_id UUID REFERENCES agencies(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    
    -- Key information
    name VARCHAR(255) NOT NULL,
    key_hash VARCHAR(255) NOT NULL UNIQUE,
    key_prefix VARCHAR(20) NOT NULL,
    
    -- Permissions and limits
    permissions JSONB DEFAULT '{}',
    rate_limit_per_hour INTEGER DEFAULT 100,
    usage_count INTEGER DEFAULT 0,
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    expires_at TIMESTAMP,
    last_used_at TIMESTAMP,
    
    created_at TIMESTAMP DEFAULT NOW()
);

-- Webhooks Configuration
CREATE TABLE webhooks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    agency_id UUID REFERENCES agencies(id) ON DELETE CASCADE,
    
    -- Webhook details
    url VARCHAR(500) NOT NULL,
    events TEXT[] NOT NULL,
    secret VARCHAR(255),
    
    -- Status and metadata
    is_active BOOLEAN DEFAULT true,
    failure_count INTEGER DEFAULT 0,
    last_success_at TIMESTAMP,
    last_failure_at TIMESTAMP,
    
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Indexes for Performance
CREATE INDEX idx_agencies_email ON agencies(email);
CREATE INDEX idx_agencies_subdomain ON agencies(subdomain);
CREATE INDEX idx_agencies_subscription ON agencies(subscription_tier);

CREATE INDEX idx_users_agency_id ON users(agency_id);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);

CREATE INDEX idx_clients_agency_id ON clients(agency_id);
CREATE INDEX idx_clients_industry ON clients(industry);

CREATE INDEX idx_knowledge_graphs_agency_id ON knowledge_graphs(agency_id);
CREATE INDEX idx_knowledge_graphs_client_id ON knowledge_graphs(client_id);
CREATE INDEX idx_knowledge_graphs_topic ON knowledge_graphs(topic);
CREATE INDEX idx_knowledge_graphs_created_at ON knowledge_graphs(created_at);

CREATE INDEX idx_usage_logs_agency_id ON usage_logs(agency_id);
CREATE INDEX idx_usage_logs_action ON usage_logs(action);
CREATE INDEX idx_usage_logs_created_at ON usage_logs(created_at);

CREATE INDEX idx_api_keys_agency_id ON api_keys(agency_id);
CREATE INDEX idx_api_keys_hash ON api_keys(key_hash);

-- Functions for automatic timestamp updates
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers for automatic timestamp updates
CREATE TRIGGER update_agencies_updated_at BEFORE UPDATE ON agencies
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_clients_updated_at BEFORE UPDATE ON clients
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_knowledge_graphs_updated_at BEFORE UPDATE ON knowledge_graphs
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_webhooks_updated_at BEFORE UPDATE ON webhooks
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();