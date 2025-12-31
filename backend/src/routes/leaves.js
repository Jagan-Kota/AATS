const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticateToken, authorizeRoles, tenantMiddleware } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// Apply for leave (Employee)
router.post('/', authenticateToken, authorizeRoles('EMPLOYEE'), tenantMiddleware, async (req, res) => {
  try {
    const { date, reason } = req.body;
    const employeeId = req.user.id;

    if (!date || !reason) {
      return res.status(400).json({
        success: false,
        message: 'Date and reason are required'
      });
    }

    const leaveDate = new Date(date);
    leaveDate.setHours(0, 0, 0, 0);

    // Check if leave already exists for this date
    const existingLeave = await prisma.leave.findUnique({
      where: {
        employeeId_date: {
          employeeId,
          date: leaveDate
        }
      }
    });

    if (existingLeave) {
      return res.status(400).json({
        success: false,
        message: 'Leave already applied for this date'
      });
    }

    // Check if attendance already exists for this date
    const existingAttendance = await prisma.attendance.findUnique({
      where: {
        employeeId_date: {
          employeeId,
          date: leaveDate
        }
      }
    });

    if (existingAttendance) {
      return res.status(400).json({
        success: false,
        message: 'Attendance already marked for this date'
      });
    }

    // Create leave request
    const leave = await prisma.leave.create({
      data: {
        employeeId,
        date: leaveDate,
        reason,
        status: 'PENDING'
      }
    });

    res.status(201).json({
      success: true,
      message: 'Leave application submitted successfully',
      data: leave
    });
  } catch (error) {
    console.error('Apply leave error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to apply for leave'
    });
  }
});

// Get all leaves for organization (Employer and Super Admin)
router.get('/', authenticateToken, authorizeRoles('EMPLOYER', 'SUPER_ADMIN'), tenantMiddleware, async (req, res) => {
  try {
    const { page = 1, limit = 10, status, startDate, endDate } = req.query;
    const skip = (page - 1) * limit;

    let where = {
      employee: {
        organizationId: req.user.organizationId
      }
    };

    if (status) {
      where.status = status.toUpperCase();
    }

    if (startDate && endDate) {
      where.date = {
        gte: new Date(startDate),
        lte: new Date(endDate)
      };
    }

    const [leaves, total] = await Promise.all([
      prisma.leave.findMany({
        where,
        skip: parseInt(skip),
        take: parseInt(limit),
        orderBy: { date: 'desc' },
        include: {
          employee: {
            select: {
              employeeId: true,
              fullName: true,
              email: true,
              phone: true
            }
          }
        }
      }),
      prisma.leave.count({ where })
    ]);

    res.json({
      success: true,
      data: {
        leaves: leaves.map(leave => ({
          id: leave.id,
          date: leave.date,
          reason: leave.reason,
          status: leave.status,
          approvedBy: leave.approvedBy,
          approvedAt: leave.approvedAt,
          createdAt: leave.createdAt,
          employee: leave.employee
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
    console.error('Get leaves error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch leaves'
    });
  }
});

// Get my leaves (Employee)
router.get('/my-leaves', authenticateToken, authorizeRoles('EMPLOYEE'), tenantMiddleware, async (req, res) => {
  try {
    const { page = 1, limit = 10, status, startDate, endDate } = req.query;
    const skip = (page - 1) * limit;
    const employeeId = req.user.id;

    let where = { employeeId };

    if (status) {
      where.status = status.toUpperCase();
    }

    if (startDate && endDate) {
      where.date = {
        gte: new Date(startDate),
        lte: new Date(endDate)
      };
    }

    const [leaves, total] = await Promise.all([
      prisma.leave.findMany({
        where,
        skip: parseInt(skip),
        take: parseInt(limit),
        orderBy: { date: 'desc' }
      }),
      prisma.leave.count({ where })
    ]);

    res.json({
      success: true,
      data: {
        leaves: leaves.map(leave => ({
          id: leave.id,
          date: leave.date,
          reason: leave.reason,
          status: leave.status,
          approvedBy: leave.approvedBy,
          approvedAt: leave.approvedAt,
          createdAt: leave.createdAt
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
    console.error('Get my leaves error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch leaves'
    });
  }
});

// Approve/Reject leave (Employer and Super Admin)
router.put('/:id/status', authenticateToken, authorizeRoles('EMPLOYER', 'SUPER_ADMIN'), tenantMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['APPROVED', 'REJECTED'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status'
      });
    }

    // Get leave with employee details
    const leave = await prisma.leave.findFirst({
      where: {
        id,
        employee: {
          organizationId: req.user.organizationId
        }
      },
      include: {
        employee: true
      }
    });

    if (!leave) {
      return res.status(404).json({
        success: false,
        message: 'Leave not found'
      });
    }

    if (leave.status !== 'PENDING') {
      return res.status(400).json({
        success: false,
        message: 'Leave already processed'
      });
    }

    // Update leave status
    const updatedLeave = await prisma.leave.update({
      where: { id },
      data: {
        status,
        approvedBy: req.user.email,
        approvedAt: new Date()
      }
    });

    // If approved, create attendance record
    if (status === 'APPROVED') {
      await prisma.attendance.create({
        data: {
          employeeId: leave.employeeId,
          organizationId: req.user.organizationId,
          date: leave.date,
          status: 'LEAVE',
          isLate: false,
          faceMatched: false
        }
      });
    }

    res.json({
      success: true,
      message: `Leave ${status.toLowerCase()} successfully`,
      data: updatedLeave
    });
  } catch (error) {
    console.error('Update leave status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update leave status'
    });
  }
});

// Delete leave (Employee only if pending, Employer/Super Admin any)
router.delete('/:id', authenticateToken, tenantMiddleware, async (req, res) => {
  try {
    const { id } = req.params;

    let whereClause = { id };

    // If employee, only allow deletion of own pending leaves
    if (req.user.role === 'EMPLOYEE') {
      whereClause = {
        id,
        employeeId: req.user.id,
        status: 'PENDING'
      };
    } else {
      // For employer and super admin, ensure leave belongs to their organization
      whereClause = {
        id,
        employee: {
          organizationId: req.user.organizationId
        }
      };
    }

    const leave = await prisma.leave.findFirst({ where: whereClause });

    if (!leave) {
      return res.status(404).json({
        success: false,
        message: 'Leave not found or cannot be deleted'
      });
    }

    await prisma.leave.delete({ where: { id } });

    res.json({
      success: true,
      message: 'Leave deleted successfully'
    });
  } catch (error) {
    console.error('Delete leave error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete leave'
    });
  }
});

// Get leave calendar for a month
router.get('/calendar/:year/:month', authenticateToken, tenantMiddleware, async (req, res) => {
  try {
    const { year, month } = req.params;
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0); // Last day of month

    let where = {
      date: {
        gte: startDate,
        lte: endDate
      }
    };

    // Filter based on user role
    if (req.user.role === 'EMPLOYEE') {
      where.employeeId = req.user.id;
    } else {
      where.employee = {
        organizationId: req.user.organizationId
      };
    }

    const leaves = await prisma.leave.findMany({
      where,
      include: {
        employee: req.user.role !== 'EMPLOYEE' ? {
          select: {
            employeeId: true,
            fullName: true
          }
        } : false
      },
      orderBy: { date: 'asc' }
    });

    res.json({
      success: true,
      data: {
        year: parseInt(year),
        month: parseInt(month),
        leaves: leaves.map(leave => ({
          id: leave.id,
          date: leave.date,
          reason: leave.reason,
          status: leave.status,
          ...(req.user.role !== 'EMPLOYEE' && { employee: leave.employee })
        }))
      }
    });
  } catch (error) {
    console.error('Get leave calendar error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch leave calendar'
    });
  }
});

module.exports = router;
