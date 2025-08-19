const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const databaseService = require('./database');

/**
 * Authentication Service
 * Handles user authentication, authorization, and session management
 */
class AuthService {
    constructor() {
        this.jwtSecret = process.env.JWT_SECRET || 'your_jwt_secret_here';
        this.jwtExpiresIn = process.env.JWT_EXPIRES_IN || '7d';
        this.saltRounds = 12;
    }

    /**
     * Hash password using bcrypt
     */
    async hashPassword(password) {
        return await bcrypt.hash(password, this.saltRounds);
    }

    /**
     * Verify password against hash
     */
    async verifyPassword(password, hash) {
        return await bcrypt.compare(password, hash);
    }

    /**
     * Generate JWT token
     */
    generateToken(payload) {
        return jwt.sign(payload, this.jwtSecret, {
            expiresIn: this.jwtExpiresIn,
            issuer: 'intentflow',
            audience: 'intentflow-users'
        });
    }

    /**
     * Verify JWT token
     */
    verifyToken(token) {
        try {
            return jwt.verify(token, this.jwtSecret, {
                issuer: 'intentflow',
                audience: 'intentflow-users'
            });
        } catch (error) {
            throw new Error('Invalid or expired token');
        }
    }

    /**
     * Register a new user
     */
    async registerUser(userData) {
        const {
            email,
            password,
            firstName,
            lastName,
            agencyId,
            role = 'user'
        } = userData;

        try {
            // Check if user already exists
            const existingUser = await databaseService.query(
                'SELECT id FROM users WHERE email = $1',
                [email.toLowerCase()]
            );

            if (existingUser.rows.length > 0) {
                throw new Error('User with this email already exists');
            }

            // Validate agency exists
            const agency = await databaseService.query(
                'SELECT id, name FROM agencies WHERE id = $1 AND is_active = true',
                [agencyId]
            );

            if (agency.rows.length === 0) {
                throw new Error('Invalid agency ID');
            }

            // Hash password
            const passwordHash = await this.hashPassword(password);

            // Create user
            const userId = uuidv4();
            const result = await databaseService.query(`
                INSERT INTO users (
                    id, agency_id, email, password_hash, 
                    first_name, last_name, role, email_verified
                ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
                RETURNING id, email, first_name, last_name, role, created_at
            `, [
                userId,
                agencyId,
                email.toLowerCase(),
                passwordHash,
                firstName,
                lastName,
                role,
                false // Email verification required
            ]);

            const user = result.rows[0];

            // Log registration
            await databaseService.query(`
                INSERT INTO usage_logs (agency_id, user_id, action, resource_type, resource_id, metadata)
                VALUES ($1, $2, $3, $4, $5, $6)
            `, [
                agencyId,
                userId,
                'user_registered',
                'user',
                userId,
                JSON.stringify({ registrationMethod: 'email' })
            ]);

            console.log(`✅ User registered: ${email}`);
            return {
                user: {
                    ...user,
                    agencyName: agency.rows[0].name
                },
                token: this.generateToken({
                    userId: user.id,
                    email: user.email,
                    agencyId,
                    role: user.role
                })
            };

        } catch (error) {
            console.error('❌ User registration failed:', error);
            throw error;
        }
    }

    /**
     * Authenticate user login
     */
    async loginUser(email, password, userAgent = null, ipAddress = null) {
        try {
            // Get user with agency info
            const result = await databaseService.query(`
                SELECT 
                    u.id, u.email, u.password_hash, u.first_name, u.last_name, 
                    u.role, u.permissions, u.is_active, u.login_count,
                    a.id as agency_id, a.name as agency_name, a.subscription_tier
                FROM users u
                JOIN agencies a ON u.agency_id = a.id
                WHERE u.email = $1 AND u.is_active = true AND a.is_active = true
            `, [email.toLowerCase()]);

            if (result.rows.length === 0) {
                throw new Error('Invalid email or password');
            }

            const user = result.rows[0];

            // Verify password
            const passwordValid = await this.verifyPassword(password, user.password_hash);
            if (!passwordValid) {
                throw new Error('Invalid email or password');
            }

            // Update login statistics
            await databaseService.query(`
                UPDATE users 
                SET last_login = NOW(), login_count = login_count + 1
                WHERE id = $1
            `, [user.id]);

            // Log successful login
            await databaseService.query(`
                INSERT INTO usage_logs (
                    agency_id, user_id, action, resource_type, resource_id, 
                    metadata, user_agent, ip_address, success
                ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
            `, [
                user.agency_id,
                user.id,
                'user_login',
                'user',
                user.id,
                JSON.stringify({ loginMethod: 'email' }),
                userAgent,
                ipAddress,
                true
            ]);

            // Generate token
            const token = this.generateToken({
                userId: user.id,
                email: user.email,
                agencyId: user.agency_id,
                role: user.role
            });

            console.log(`✅ User logged in: ${email}`);
            return {
                user: {
                    id: user.id,
                    email: user.email,
                    firstName: user.first_name,
                    lastName: user.last_name,
                    role: user.role,
                    permissions: typeof user.permissions === 'string' 
                        ? JSON.parse(user.permissions) 
                        : user.permissions,
                    agencyId: user.agency_id,
                    agencyName: user.agency_name,
                    subscriptionTier: user.subscription_tier,
                    loginCount: user.login_count + 1
                },
                token
            };

        } catch (error) {
            console.error('❌ User login failed:', error);
            
            // Log failed attempt if we have email
            if (email) {
                try {
                    await databaseService.query(`
                        INSERT INTO usage_logs (
                            action, metadata, user_agent, ip_address, success, error_message
                        ) VALUES ($1, $2, $3, $4, $5, $6)
                    `, [
                        'user_login_failed',
                        JSON.stringify({ email: email.toLowerCase() }),
                        userAgent,
                        ipAddress,
                        false,
                        error.message
                    ]);
                } catch (logError) {
                    console.error('Failed to log login attempt:', logError);
                }
            }
            
            throw error;
        }
    }

    /**
     * Get user by ID with agency info
     */
    async getUserById(userId) {
        try {
            const result = await databaseService.query(`
                SELECT 
                    u.id, u.email, u.first_name, u.last_name, u.role, 
                    u.permissions, u.last_login, u.login_count, u.created_at,
                    a.id as agency_id, a.name as agency_name, a.subscription_tier
                FROM users u
                JOIN agencies a ON u.agency_id = a.id
                WHERE u.id = $1 AND u.is_active = true
            `, [userId]);

            if (result.rows.length === 0) {
                return null;
            }

            const user = result.rows[0];
            return {
                id: user.id,
                email: user.email,
                firstName: user.first_name,
                lastName: user.last_name,
                role: user.role,
                permissions: typeof user.permissions === 'string' 
                    ? JSON.parse(user.permissions) 
                    : user.permissions,
                lastLogin: user.last_login,
                loginCount: user.login_count,
                createdAt: user.created_at,
                agencyId: user.agency_id,
                agencyName: user.agency_name,
                subscriptionTier: user.subscription_tier
            };

        } catch (error) {
            console.error('❌ Error getting user:', error);
            throw error;
        }
    }

    /**
     * Update user permissions
     */
    async updateUserPermissions(userId, permissions, updatedByUserId) {
        try {
            const result = await databaseService.query(`
                UPDATE users 
                SET permissions = $1, updated_at = NOW()
                WHERE id = $2
                RETURNING id, email, role, permissions, agency_id
            `, [JSON.stringify(permissions), userId]);

            if (result.rows.length === 0) {
                throw new Error('User not found');
            }

            const user = result.rows[0];

            // Log permission change
            await databaseService.query(`
                INSERT INTO usage_logs (
                    agency_id, user_id, action, resource_type, resource_id, metadata
                ) VALUES ($1, $2, $3, $4, $5, $6)
            `, [
                user.agency_id,
                updatedByUserId,
                'permissions_updated',
                'user',
                userId,
                JSON.stringify({ newPermissions: permissions })
            ]);

            return user;

        } catch (error) {
            console.error('❌ Error updating permissions:', error);
            throw error;
        }
    }

    /**
     * Check user permissions
     */
    checkPermission(user, permission) {
        if (!user.permissions) return false;
        return user.permissions[permission] === true;
    }

    /**
     * Middleware for JWT authentication
     */
    authenticateToken(req, res, next) {
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

        if (!token) {
            return res.status(401).json({ error: 'Access token required' });
        }

        try {
            const decoded = this.verifyToken(token);
            req.user = decoded;
            next();
        } catch (error) {
            return res.status(403).json({ error: 'Invalid or expired token' });
        }
    }

    /**
     * Middleware for role-based authorization
     */
    requireRole(roles) {
        return (req, res, next) => {
            if (!req.user) {
                return res.status(401).json({ error: 'Authentication required' });
            }

            const userRole = req.user.role;
            const allowedRoles = Array.isArray(roles) ? roles : [roles];

            if (!allowedRoles.includes(userRole)) {
                return res.status(403).json({ 
                    error: 'Insufficient permissions',
                    required: allowedRoles,
                    current: userRole
                });
            }

            next();
        };
    }

    /**
     * Middleware for permission-based authorization
     */
    requirePermission(permission) {
        return async (req, res, next) => {
            if (!req.user) {
                return res.status(401).json({ error: 'Authentication required' });
            }

            try {
                const user = await this.getUserById(req.user.userId);
                if (!user) {
                    return res.status(401).json({ error: 'User not found' });
                }

                if (!this.checkPermission(user, permission)) {
                    return res.status(403).json({ 
                        error: 'Permission denied',
                        required: permission
                    });
                }

                req.userData = user;
                next();

            } catch (error) {
                console.error('Permission check failed:', error);
                return res.status(500).json({ error: 'Authorization check failed' });
            }
        };
    }

    /**
     * Get agency users
     */
    async getAgencyUsers(agencyId, options = {}) {
        const {
            role = null,
            isActive = true,
            limit = 50,
            offset = 0
        } = options;

        try {
            let query = `
                SELECT 
                    id, email, first_name, last_name, role, 
                    last_login, login_count, created_at, is_active
                FROM users 
                WHERE agency_id = $1
            `;
            const params = [agencyId];
            let paramIndex = 2;

            if (role) {
                query += ` AND role = $${paramIndex}`;
                params.push(role);
                paramIndex++;
            }

            if (isActive !== null) {
                query += ` AND is_active = $${paramIndex}`;
                params.push(isActive);
                paramIndex++;
            }

            query += ` ORDER BY created_at DESC`;
            query += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
            params.push(limit, offset);

            const result = await databaseService.query(query, params);
            return result.rows;

        } catch (error) {
            console.error('❌ Error getting agency users:', error);
            throw error;
        }
    }
}

module.exports = new AuthService();