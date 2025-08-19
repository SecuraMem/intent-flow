-- Seed Data for IntentFlow Development
-- Creates sample agencies, users, and clients for testing

-- Insert sample agency
INSERT INTO agencies (
    id,
    name,
    email,
    subscription_tier,
    subdomain,
    white_label_settings,
    billing_info
) VALUES (
    '550e8400-e29b-41d4-a716-446655440000',
    'Demo Marketing Agency',
    'demo@intentflow.com',
    'professional',
    'demo',
    '{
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
            "companyName": "Demo Marketing Agency",
            "footer": "© 2025 Demo Marketing Agency - Strategic Intelligence Report",
            "contactInfo": "demo@intentflow.com"
        }
    }',
    '{
        "stripeCustomerId": null,
        "subscriptionId": null,
        "planId": "professional",
        "billingCycle": "monthly",
        "nextBillingDate": null,
        "usage": {
            "graphsGenerated": 15,
            "reportsCreated": 8,
            "usersCount": 3,
            "clientsCount": 2
        },
        "limits": {
            "maxGraphsPerMonth": 200,
            "maxReportsPerMonth": 100,
            "maxUsers": 15,
            "maxClients": 50
        }
    }'
);

-- Insert sample users
INSERT INTO users (
    id,
    agency_id,
    email,
    password_hash,
    first_name,
    last_name,
    role,
    email_verified,
    permissions
) VALUES 
(
    '550e8400-e29b-41d4-a716-446655440001',
    '550e8400-e29b-41d4-a716-446655440000',
    'admin@demo.intentflow.com',
    '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LeL/x/jKsv/x4.kA6', -- password: demo123
    'John',
    'Smith',
    'owner',
    true,
    '{
        "canGenerateGraphs": true,
        "canCreateReports": true,
        "canManageClients": true,
        "canManageUsers": true,
        "canAccessBilling": true,
        "canCustomizeBranding": true
    }'
),
(
    '550e8400-e29b-41d4-a716-446655440002',
    '550e8400-e29b-41d4-a716-446655440000',
    'strategist@demo.intentflow.com',
    '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LeL/x/jKsv/x4.kA6', -- password: demo123
    'Sarah',
    'Johnson',
    'admin',
    true,
    '{
        "canGenerateGraphs": true,
        "canCreateReports": true,
        "canManageClients": true,
        "canManageUsers": false,
        "canAccessBilling": false,
        "canCustomizeBranding": false
    }'
),
(
    '550e8400-e29b-41d4-a716-446655440003',
    '550e8400-e29b-41d4-a716-446655440000',
    'analyst@demo.intentflow.com',
    '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LeL/x/jKsv/x4.kA6', -- password: demo123
    'Mike',
    'Chen',
    'user',
    true,
    '{
        "canGenerateGraphs": true,
        "canCreateReports": true,
        "canManageClients": false,
        "canManageUsers": false,
        "canAccessBilling": false,
        "canCustomizeBranding": false
    }'
);

-- Insert sample clients
INSERT INTO clients (
    id,
    agency_id,
    name,
    industry,
    website_url,
    description,
    settings,
    contact_info,
    onboarded_at
) VALUES 
(
    '550e8400-e29b-41d4-a716-446655440010',
    '550e8400-e29b-41d4-a716-446655440000',
    'TechStart SaaS',
    'B2B SaaS',
    'https://techstart.example.com',
    'Early-stage B2B SaaS platform for project management and team collaboration.',
    '{
        "targetAudience": "B2B project managers and team leads in mid-size companies",
        "seedKeywords": ["project management", "team collaboration", "SaaS", "productivity"],
        "industry": "B2B SaaS",
        "competitorUrls": ["asana.com", "monday.com", "notion.so"],
        "contentGoals": ["thought leadership", "lead generation", "customer education"],
        "brandVoice": "Professional, helpful, innovative",
        "preferredContentTypes": ["blog posts", "whitepapers", "webinars", "case studies"]
    }',
    '{
        "primaryContact": {
            "name": "Emily Rodriguez",
            "email": "emily@techstart.example.com",
            "phone": "+1-555-0123",
            "role": "Marketing Director"
        },
        "billingContact": {
            "name": "David Kim",
            "email": "david@techstart.example.com",
            "phone": "+1-555-0124"
        }
    }',
    NOW() - INTERVAL '30 days'
),
(
    '550e8400-e29b-41d4-a716-446655440011',
    '550e8400-e29b-41d4-a716-446655440000',
    'GrowthCorp',
    'E-commerce',
    'https://growthcorp.example.com',
    'Fast-growing e-commerce platform specializing in sustainable products.',
    '{
        "targetAudience": "Environmentally conscious consumers aged 25-45",
        "seedKeywords": ["sustainable products", "eco-friendly", "online shopping", "green living"],
        "industry": "E-commerce",
        "competitorUrls": ["grove.co", "thehonestcompany.com", "seventhgeneration.com"],
        "contentGoals": ["brand awareness", "customer acquisition", "sustainability education"],
        "brandVoice": "Authentic, passionate, educational",
        "preferredContentTypes": ["social media content", "video content", "blog posts", "email campaigns"]
    }',
    '{
        "primaryContact": {
            "name": "Lisa Thompson",
            "email": "lisa@growthcorp.example.com",
            "phone": "+1-555-0125",
            "role": "Head of Marketing"
        },
        "billingContact": {
            "name": "Mark Davis",
            "email": "mark@growthcorp.example.com",
            "phone": "+1-555-0126"
        }
    }',
    NOW() - INTERVAL '15 days'
);

-- Insert sample knowledge graphs
INSERT INTO knowledge_graphs (
    id,
    client_id,
    agency_id,
    user_id,
    topic,
    input_data,
    graph_data,
    neo4j_graph_id,
    generation_time_ms,
    node_count,
    link_count,
    connectivity_score
) VALUES 
(
    '550e8400-e29b-41d4-a716-446655440020',
    '550e8400-e29b-41d4-a716-446655440010',
    '550e8400-e29b-41d4-a716-446655440000',
    '550e8400-e29b-41d4-a716-446655440002',
    'B2B SaaS Project Management Marketing',
    '{
        "topic": "B2B SaaS Project Management Marketing",
        "clientWebsiteUrl": "https://techstart.example.com",
        "targetAudience": "B2B project managers and team leads in mid-size companies",
        "seedKeywords": ["project management", "team collaboration", "SaaS", "productivity"],
        "industry": "B2B SaaS",
        "competitorUrls": ["asana.com", "monday.com", "notion.so"],
        "contentGoals": ["thought leadership", "lead generation", "customer education"]
    }',
    '{
        "nodes": [
            {"id": "Project Management", "group": "core", "size": 22, "description": "Central hub for project planning, execution, and delivery strategies"},
            {"id": "Team Collaboration", "group": "core", "size": 20, "description": "Essential workflows for cross-functional team communication and coordination"},
            {"id": "What project management tools integrate with Slack?", "group": "question", "size": 10, "description": "User intent for workflow integration solutions"}
        ],
        "links": [
            {"source": "Project Management", "target": "Team Collaboration", "strength": 0.9, "type": "primary"},
            {"source": "Team Collaboration", "target": "What project management tools integrate with Slack?", "strength": 0.8, "type": "question"}
        ]
    }',
    'graph_techstart_001',
    2847,
    28,
    42,
    3.000
);

-- Insert sample usage logs
INSERT INTO usage_logs (
    agency_id,
    user_id,
    client_id,
    action,
    resource_type,
    resource_id,
    metadata,
    response_time_ms,
    success
) VALUES 
(
    '550e8400-e29b-41d4-a716-446655440000',
    '550e8400-e29b-41d4-a716-446655440002',
    '550e8400-e29b-41d4-a716-446655440010',
    'graph_generated',
    'knowledge_graph',
    '550e8400-e29b-41d4-a716-446655440020',
    '{"topic": "B2B SaaS Project Management Marketing", "nodeCount": 28, "linkCount": 42}',
    2847,
    true
),
(
    '550e8400-e29b-41d4-a716-446655440000',
    '550e8400-e29b-41d4-a716-446655440001',
    null,
    'user_login',
    'user',
    '550e8400-e29b-41d4-a716-446655440001',
    '{"loginMethod": "email", "userAgent": "Mozilla/5.0 Chrome/91.0"}',
    145,
    true
);

-- Update user login counts and last login
UPDATE users SET 
    login_count = 25,
    last_login = NOW() - INTERVAL '2 hours'
WHERE id = '550e8400-e29b-41d4-a716-446655440001';

UPDATE users SET 
    login_count = 18,
    last_login = NOW() - INTERVAL '1 day'
WHERE id = '550e8400-e29b-41d4-a716-446655440002';

UPDATE users SET 
    login_count = 12,
    last_login = NOW() - INTERVAL '3 days'
WHERE id = '550e8400-e29b-41d4-a716-446655440003';