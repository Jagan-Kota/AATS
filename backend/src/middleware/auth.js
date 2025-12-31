const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access token required'
      });
    }

    // Verify token with proper error handling
    const decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ['HS256'],
      issuer: 'attendance-system',
      audience: 'attendance-users'
    });

    // Check token type
    if (decoded.type !== 'access') {
      return res.status(401).json({
        success: false,
        message: 'Invalid token type'
      });
    }

    // Check token expiration (additional safety check)
    if (decoded.exp < Math.floor(Date.now() / 1000)) {
      return res.status(401).json({
        success: false,
        message: 'Token expired'
      });
    }
    
    // Get user from database
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      include: {
        organization: {
          select: {
            id: true,
            tenantId: true,
            status: true
          }
        }
      }
    });

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or inactive user'
      });
    }

    // Check organization status for non-super admins
    if (user.role !== 'SUPER_ADMIN' && user.organization.status !== 'ACTIVE') {
      return res.status(403).json({
        success: false,
        message: 'Organization is not active'
      });
    }

    req.user = {
      id: user.id,
      email: user.email,
      role: user.role,
      organizationId: user.organizationId,
      tenantId: user.organization.tenantId
    };

    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: 'Invalid token'
      });
    } else if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Token expired'
      });
    } else if (error.name === 'NotBeforeError') {
      return res.status(401).json({
        success: false,
        message: 'Token not active'
      });
    }
    
    console.error('Authentication error:', error);
    return res.status(401).json({
      success: false,
      message: 'Authentication failed'
    });
  }
};

const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Insufficient permissions'
      });
    }
    next();
  };
};

const tenantMiddleware = async (req, res, next) => {
  try {
    if (req.user.role === 'SUPER_ADMIN') {
      return next(); // Super admin can access all tenants
    }

    // For other roles, ensure they can only access their tenant data
    const organization = await prisma.organization.findUnique({
      where: { id: req.user.organizationId }
    });

    if (!organization || organization.tenantId !== req.user.tenantId) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized access to tenant data'
      });
    }

    req.tenantId = req.user.tenantId;
    next();
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Authorization error'
    });
  }
};

module.exports = {
  authenticateToken,
  authorizeRoles,
  tenantMiddleware
};
