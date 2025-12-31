const express = require('express');
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');
const { authenticateToken, authorizeRoles, tenantMiddleware } = require('../middleware/auth');

const { generateInvoicePDF, generateBillingHistoryPDF } = require('../utils/pdfGenerator');

const router = express.Router();
const prisma = new PrismaClient();



// Generate tenant ID
const generateTenantId = () => {
  return 'TEN' + Date.now() + Math.random().toString(36).substr(2, 5).toUpperCase();
};

// Register new organization (Super Admin only)
router.post('/', authenticateToken, authorizeRoles('SUPER_ADMIN'), async (req, res) => {
  try {
    const {
      name,
      email,
      phone,
      password,
      location,
      pincode,
      organizationId,
      organizationType
    } = req.body;

    if (!name || !email || !phone || !password || !location || !pincode) {
      return res.status(400).json({
        success: false,
        message: 'All fields are required'
      });
    }

    // Check if organization already exists
    const existingOrg = await prisma.organization.findUnique({
      where: { email }
    });

    if (existingOrg) {
      return res.status(400).json({
        success: false,
        message: 'Organization with this email already exists'
      });
    }

    // Check if tenantId (organizationId) already exists if provided
    if (organizationId) {
      const existingTenant = await prisma.organization.findUnique({
        where: { tenantId: organizationId }
      });

      if (existingTenant) {
        return res.status(400).json({
          success: false,
          message: 'Organization ID already exists. Please choose a different one.'
        });
      }
    }

    const tenantId = organizationId || generateTenantId();
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create organization
    const organization = await prisma.organization.create({
      data: {
        name,
        email,
        phone,
        password: hashedPassword,
        location,
        pincode,
        tenantId,
        organizationType,
        status: 'ACTIVE'
      }
    });

    // Create employer user for this organization
    const employerUser = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        role: 'EMPLOYER',
        organizationId: organization.id,
        isActive: true
      }
    });

    res.status(201).json({
      success: true,
      message: 'Organization registered successfully',
      data: {
        organization: {
          id: organization.id,
          name: organization.name,
          email: organization.email,
          phone: organization.phone,
          location: organization.location,
          pincode: organization.pincode,
          tenantId: organization.tenantId,
          status: organization.status,
          createdAt: organization.createdAt
        },
        employer: {
          id: employerUser.id,
          email: employerUser.email,
          role: employerUser.role
        }
      }
    });
  } catch (error) {
    console.error('Organization registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to register organization'
    });
  }
});

// Get all organizations (Super Admin only)
router.get('/', authenticateToken, authorizeRoles('SUPER_ADMIN'), async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const skip = (page - 1) * limit;

    const where = status ? { status: status.toUpperCase() } : {};

    const [organizations, total] = await Promise.all([
      prisma.organization.findMany({
        where,
        skip: parseInt(skip),
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
        include: {
          _count: {
            select: {
              employees: true,
              users: true
            }
          }
        }
      }),
      prisma.organization.count({ where })
    ]);

    res.json({
      success: true,
      data: {
        organizations: organizations.map(org => ({
          id: org.id,
          name: org.name,
          email: org.email,
          phone: org.phone,
          location: org.location,
          pincode: org.pincode,
          tenantId: org.tenantId,
          status: org.status,
          billingAmount: org.billingAmount,
          nextBillingDate: org.nextBillingDate,
          createdAt: org.createdAt,
          deactivedAt: org.deactivedAt,
          employeeCount: org._count.employees,
          userCount: org._count.users
        })),
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get organizations error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch organizations'
    });
  }
});

// Update organization status (Super Admin only)
router.put('/:id/status', authenticateToken, authorizeRoles('SUPER_ADMIN'), async (req, res) => {
  try {
    const { status } = req.body;
    const { id } = req.params;

    if (!['ACTIVE', 'INACTIVE', 'PENDING'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status'
      });
    }

    const updateData = { status };
    if (status === 'INACTIVE') {
      updateData.deactivedAt = new Date();
    } else {
      updateData.deactivedAt = null;
    }

    const organization = await prisma.organization.update({
      where: { id },
      data: updateData
    });

    res.json({
      success: true,
      message: 'Organization status updated successfully',
      data: {
        id: organization.id,
        name: organization.name,
        status: organization.status,
        deactivedAt: organization.deactivedAt
      }
    });
  } catch (error) {
    console.error('Update organization status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update organization status'
    });
  }
});

// Update organization details
router.put('/:id', authenticateToken, authorizeRoles('SUPER_ADMIN'), async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name,
      email,
      phone,
      location,
      pincode
    } = req.body;

    const organization = await prisma.organization.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(email && { email }),
        ...(phone && { phone }),
        ...(location && { location }),
        ...(pincode && { pincode })
      }
    });

    res.json({
      success: true,
      message: 'Organization updated successfully',
      data: organization
    });
  } catch (error) {
    console.error('Update organization error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update organization'
    });
  }
});

// Delete organization (Super Admin only)
router.delete('/:id', authenticateToken, authorizeRoles('SUPER_ADMIN'), async (req, res) => {
  try {
    const { id } = req.params;

    // Check if organization exists and is INACTIVE
    const organization = await prisma.organization.findUnique({
      where: { id }
    });

    if (!organization) {
      return res.status(404).json({
        success: false,
        message: 'Organization not found'
      });
    }

    if (organization.status !== 'INACTIVE') {
      return res.status(400).json({
        success: false,
        message: 'Organization must be deactivated before it can be deleted'
      });
    }

    await prisma.organization.delete({
      where: { id }
    });

    res.json({
      success: true,
      message: 'Organization deleted successfully'
    });
  } catch (error) {
    console.error(`Delete organization error for ID ${req.params.id}:`, error);
    res.status(500).json({
      success: false,
      message: `Failed to delete organization: ${error.message}`
    });
  }
});

// Get organization employees (Super Admin only)
router.get('/:id/employees', authenticateToken, authorizeRoles('SUPER_ADMIN'), async (req, res) => {
  try {
    const { id } = req.params;

    const employees = await prisma.employee.findMany({
      where: { organizationId: id },
      select: {
        id: true,
        employeeId: true,
        fullName: true,
        email: true,
        phone: true,
        status: true,
        joinDate: true,
        createdAt: true
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({
      success: true,
      data: {
        employees,
        totalEmployees: employees.length,
        activeEmployees: employees.filter(emp => emp.status === 'ACTIVE').length,
        inactiveEmployees: employees.filter(emp => emp.status === 'INACTIVE').length
      }
    });
  } catch (error) {
    console.error('Get organization employees error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch organization employees'
    });
  }
});

// Update organization billing (Super Admin only)
router.put('/:id/billing', authenticateToken, authorizeRoles('SUPER_ADMIN'), async (req, res) => {
  try {
    const { id } = req.params;
    const { billingAmount, nextBillingDate } = req.body;

    console.log('Billing update request:', {
      id,
      billingAmount,
      nextBillingDate,
      body: req.body
    });

    // Validate billing amount if provided
    if (billingAmount !== undefined) {
      const amount = parseFloat(billingAmount);
      if (isNaN(amount) || amount < 0) {
        return res.status(400).json({
          success: false,
          message: 'Billing amount must be a valid positive number'
        });
      }
    }

    // Validate next billing date if provided
    if (nextBillingDate) {
      const date = new Date(nextBillingDate);
      if (isNaN(date.getTime())) {
        return res.status(400).json({
          success: false,
          message: 'Next billing date must be a valid date'
        });
      }

      // Check if date is in the future (allow same day)
      const today = new Date();
      today.setHours(0, 0, 0, 0); // Set to start of day for comparison
      date.setHours(0, 0, 0, 0); // Set to start of day for comparison

      if (date < today) {
        return res.status(400).json({
          success: false,
          message: 'Next billing date must be today or in the future'
        });
      }
    }

    // Check if organization exists
    const existingOrg = await prisma.organization.findUnique({
      where: { id }
    });

    if (!existingOrg) {
      return res.status(404).json({
        success: false,
        message: 'Organization not found'
      });
    }

    // Update organization and create billing history using transaction
    const [updatedOrg, newHistory] = await prisma.$transaction(async (prisma) => {
      // 1. Update Organization
      const org = await prisma.organization.update({
        where: { id },
        data: {
          ...(billingAmount !== undefined && { billingAmount: parseFloat(billingAmount) }),
          ...(nextBillingDate && { nextBillingDate: new Date(nextBillingDate) }),
          updatedAt: new Date()
        }
      });

      // 2. Create Billing History Record
      let history = null;
      if (billingAmount !== undefined) {
        history = await prisma.billingHistory.create({
          data: {
            organizationId: id,
            amount: parseFloat(billingAmount),
            nextBillingDate: nextBillingDate ? new Date(nextBillingDate) : org.nextBillingDate,
            status: 'PAID', // Default to PAID as per user flow implies manual entry of paid bills
            invoiceNumber: `INV-${Date.now()}`, // Generate simple invoice number
            billingDate: new Date()
          }
        });
      }

      return [org, history];
    });

    res.json({
      success: true,
      message: 'Organization billing updated successfully',
      data: {
        id: updatedOrg.id,
        billingAmount: updatedOrg.billingAmount,
        nextBillingDate: updatedOrg.nextBillingDate,
        historyId: newHistory ? newHistory.id : null
      }
    });
  } catch (error) {
    console.error('Update organization billing error:', error);
    res.status(500).json({
      success: false,
      message: `Failed to update billing: ${error.message}`
    });
  }
});

// Get billing history (Super Admin only)
router.get('/:id/billing-history', authenticateToken, authorizeRoles('SUPER_ADMIN'), async (req, res) => {
  try {
    const { id } = req.params;

    const history = await prisma.billingHistory.findMany({
      where: { organizationId: id },
      orderBy: { createdAt: 'desc' }
    });

    res.json({
      success: true,
      data: history
    });
  } catch (error) {
    console.error('Get billing history error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch billing history'
    });
  }
});

// Get organization statistics (Super Admin only)
router.get('/:id/stats', authenticateToken, authorizeRoles('SUPER_ADMIN'), async (req, res) => {
  try {
    const { id } = req.params;

    const [totalEmployees, activeEmployees, inactiveEmployees] = await Promise.all([
      prisma.employee.count({ where: { organizationId: id } }),
      prisma.employee.count({ where: { organizationId: id, status: 'ACTIVE' } }),
      prisma.employee.count({ where: { organizationId: id, status: 'INACTIVE' } })
    ]);

    res.json({
      success: true,
      data: {
        totalEmployees,
        activeEmployees,
        inactiveEmployees
      }
    });
  } catch (error) {
    console.error('Get organization stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch organization statistics'
    });
  }
});

// Download invoice PDF (Super Admin only)
router.get('/billing-history/:historyId/download', authenticateToken, authorizeRoles('SUPER_ADMIN'), async (req, res) => {
  try {
    const { historyId } = req.params;

    const billing = await prisma.billingHistory.findUnique({
      where: { id: historyId },
      include: { organization: true }
    });

    if (!billing) {
      return res.status(404).json({
        success: false,
        message: 'Billing record not found'
      });
    }

    const pdfBuffer = await generateInvoicePDF(billing.organization, billing);

    const filename = `Invoice-${billing.invoiceNumber || historyId}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition');
    res.send(pdfBuffer);
  } catch (error) {
    console.error('Download invoice error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate invoice PDF'
    });
  }
});

// Download all billing history PDF (Super Admin only)
router.get('/:id/billing-history/download-all', authenticateToken, authorizeRoles('SUPER_ADMIN'), async (req, res) => {
  try {
    const { id } = req.params;

    const organization = await prisma.organization.findUnique({
      where: { id }
    });

    if (!organization) {
      return res.status(404).json({
        success: false,
        message: 'Organization not found'
      });
    }

    const history = await prisma.billingHistory.findMany({
      where: { organizationId: id },
      orderBy: { createdAt: 'desc' }
    });

    if (history.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No billing history found'
      });
    }

    const pdfBuffer = await generateBillingHistoryPDF(organization, history);

    const filename = `BillingHistory-${organization.name.replace(/\s+/g, '_')}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition');
    res.send(pdfBuffer);
  } catch (error) {
    console.error('Download all billing history error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate billing history PDF'
    });
  }
});

module.exports = router;
