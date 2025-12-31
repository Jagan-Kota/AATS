const express = require('express');
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');
const { authenticateToken, authorizeRoles, tenantMiddleware } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// Generate employee ID
const generateEmployeeId = (tenantId) => {
  return `EMP${tenantId.substr(3, 6)}${Date.now().toString().substr(-4)}`;
};

// Register new employee (Employer and Super Admin)
router.post('/', authenticateToken, authorizeRoles('EMPLOYER', 'SUPER_ADMIN'), tenantMiddleware, async (req, res) => {
  try {
    const {
      employeeId,
      fullName,
      email,
      password,
      phone,
      address,
      pincode,
      loginTime,
      logoutTime,
      faceImage
    } = req.body;

    if (!employeeId || !fullName || !email || !password || !phone || !address || !pincode) {
      return res.status(400).json({
        success: false,
        message: 'All required fields must be provided'
      });
    }

    // Check if employee ID already exists
    const existingEmployeeId = await prisma.employee.findUnique({
      where: { employeeId }
    });

    if (existingEmployeeId) {
      return res.status(400).json({
        success: false,
        message: 'Employee with this ID already exists'
      });
    }

    // Check if employee already exists
    const existingEmployee = await prisma.employee.findFirst({
      where: {
        OR: [
          { email },
          { phone }
        ]
      }
    });

    if (existingEmployee) {
      return res.status(400).json({
        success: false,
        message: 'Employee with this email or phone already exists'
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    // Create employee
    const employee = await prisma.employee.create({
      data: {
        employeeId,
        fullName,
        email,
        password: hashedPassword,
        phone,
        address,
        pincode,
        loginTime,
        logoutTime,
        organizationId: req.user.organizationId,
        status: 'ACTIVE',
        faceData: faceImage // Store base64 face image directly
      }
    });

    // Create employee user account
    const employeeUser = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        role: 'EMPLOYEE',
        organizationId: req.user.organizationId,
        isActive: true
      }
    });

    res.status(201).json({
      success: true,
      message: 'Employee registered successfully',
      data: {
        id: employee.id,
        employeeId: employee.employeeId,
        fullName: employee.fullName,
        email: employee.email,
        phone: employee.phone,
        address: employee.address,
        pincode: employee.pincode,
        loginTime: employee.loginTime,
        logoutTime: employee.logoutTime,
        joinDate: employee.joinDate,
        status: employee.status
      }
    });
  } catch (error) {
    console.error('Employee registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to register employee'
    });
  }
});

// Get all employees (Employer and Super Admin)
router.get('/', authenticateToken, authorizeRoles('EMPLOYER', 'SUPER_ADMIN'), tenantMiddleware, async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const skip = (page - 1) * limit;

    const where = {
      organizationId: req.user.organizationId,
      ...(status && { status: status.toUpperCase() })
    };

    const [employees, total] = await Promise.all([
      prisma.employee.findMany({
        where,
        skip: parseInt(skip),
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
        include: {
          _count: {
            select: {
              attendance: true
            }
          }
        }
      }),
      prisma.employee.count({ where })
    ]);

    res.json({
      success: true,
      data: {
        employees: employees.map(emp => ({
          id: emp.id,
          employeeId: emp.employeeId,
          fullName: emp.fullName,
          email: emp.email,
          phone: emp.phone,
          address: emp.address,
          pincode: emp.pincode,
          loginTime: emp.loginTime,
          logoutTime: emp.logoutTime,
          joinDate: emp.joinDate,
          status: emp.status,
          hasFaceData: !!emp.faceData,
          faceImage: emp.faceData,
          attendanceCount: emp._count.attendance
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
    console.error('Get employees error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch employees'
    });
  }
});

// Get all employees for Super Admin (across all organizations)
router.get('/all', authenticateToken, authorizeRoles('SUPER_ADMIN'), async (req, res) => {
  try {
    const { page = 1, limit = 10, organizationId } = req.query;
    const skip = (page - 1) * limit;

    const where = organizationId ? { organizationId } : {};

    const [employees, total] = await Promise.all([
      prisma.employee.findMany({
        where,
        skip: parseInt(skip),
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
        include: {
          organization: {
            select: {
              name: true,
              tenantId: true
            }
          },
          _count: {
            select: {
              attendance: true
            }
          }
        }
      }),
      prisma.employee.count({ where })
    ]);

    res.json({
      success: true,
      data: {
        employees: employees.map(emp => ({
          id: emp.id,
          employeeId: emp.employeeId,
          fullName: emp.fullName,
          email: emp.email,
          phone: emp.phone,
          organization: emp.organization,
          joinDate: emp.joinDate,
          status: emp.status,
          attendanceCount: emp._count.attendance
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
    console.error('Get all employees error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch employees'
    });
  }
});

// Get employee stats for Super Admin (global)
router.get('/global-stats', authenticateToken, authorizeRoles('SUPER_ADMIN'), async (req, res) => {
  try {
    const [total, active, inactive, pending] = await Promise.all([
      prisma.employee.count(),
      prisma.employee.count({ where: { status: 'ACTIVE' } }),
      prisma.employee.count({ where: { status: 'INACTIVE' } }),
      prisma.employee.count({ where: { status: 'PENDING' } })
    ]);

    res.json({
      success: true,
      data: {
        total,
        active,
        inactive,
        pending
      }
    });
  } catch (error) {
    console.error('Get global stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch global employee stats'
    });
  }
});

// Update employee
router.put('/:id', authenticateToken, authorizeRoles('EMPLOYER', 'SUPER_ADMIN'), tenantMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const {
      fullName,
      email,
      phone,
      address,
      pincode,
      loginTime,
      logoutTime,
      status
    } = req.body;

    // Check if employee exists and belongs to the organization
    const existingEmployee = await prisma.employee.findFirst({
      where: {
        id,
        organizationId: req.user.organizationId
      }
    });

    if (!existingEmployee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found'
      });
    }

    const updateData = {};
    if (fullName) updateData.fullName = fullName;
    // Email and EmployeeId are immutable once registered as per requirements
    if (phone) updateData.phone = phone;
    if (address) updateData.address = address;
    if (pincode) updateData.pincode = pincode;
    if (loginTime) updateData.loginTime = loginTime;
    if (logoutTime) updateData.logoutTime = logoutTime;
    if (status) updateData.status = status.toUpperCase();

    const employee = await prisma.employee.update({
      where: { id },
      data: updateData
    });

    res.json({
      success: true,
      message: 'Employee updated successfully',
      data: employee
    });
  } catch (error) {
    console.error('Update employee error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update employee'
    });
  }
});

// Update employee face data
router.put('/:id/face', authenticateToken, authorizeRoles('EMPLOYER', 'SUPER_ADMIN'), tenantMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { faceData } = req.body;

    if (!faceData) {
      return res.status(400).json({
        success: false,
        message: 'Face data is required'
      });
    }

    const employee = await prisma.employee.update({
      where: {
        id,
        organizationId: req.user.organizationId
      },
      data: { faceData }
    });

    res.json({
      success: true,
      message: 'Face data updated successfully',
      data: {
        id: employee.id,
        hasFaceData: !!employee.faceData
      }
    });
  } catch (error) {
    console.error('Update face data error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update face data'
    });
  }
});

// Delete employee
router.delete('/:id', authenticateToken, authorizeRoles('EMPLOYER', 'SUPER_ADMIN'), tenantMiddleware, async (req, res) => {
  try {
    const { id } = req.params;

    // Check if employee exists and belongs to the organization
    const employee = await prisma.employee.findFirst({
      where: {
        id,
        organizationId: req.user.organizationId
      }
    });

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found'
      });
    }

    // Delete associated user account
    await prisma.user.deleteMany({
      where: {
        email: employee.email,
        organizationId: req.user.organizationId,
        role: 'EMPLOYEE'
      }
    });

    // Delete employee
    await prisma.employee.delete({
      where: { id }
    });

    res.json({
      success: true,
      message: 'Employee deleted successfully'
    });
  } catch (error) {
    console.error('Delete employee error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete employee'
    });
  }
});

// Get employee attendance records
router.get('/:id/attendance', authenticateToken, authorizeRoles('EMPLOYER', 'SUPER_ADMIN', 'EMPLOYEE'), tenantMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { page = 1, limit = 10, startDate, endDate } = req.query;
    const skip = (page - 1) * limit;

    // Check permissions
    if (req.user.role === 'EMPLOYEE' && req.user.id !== id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const where = {
      employeeId: id,
      organizationId: req.user.organizationId,
      ...(startDate && endDate && {
        date: {
          gte: new Date(startDate),
          lte: new Date(endDate)
        }
      })
    };

    const [attendance, total] = await Promise.all([
      prisma.attendance.findMany({
        where,
        skip: parseInt(skip),
        take: parseInt(limit),
        orderBy: { date: 'desc' },
        include: {
          employee: {
            select: {
              employeeId: true,
              fullName: true
            }
          }
        }
      }),
      prisma.attendance.count({ where })
    ]);

    res.json({
      success: true,
      data: {
        attendance: attendance.map(record => ({
          id: record.id,
          date: record.date,
          checkInTime: record.checkInTime,
          checkOutTime: record.checkOutTime,
          status: record.status,
          isLate: record.isLate,
          location: record.location,
          faceMatched: record.faceMatched,
          employee: record.employee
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
    console.error('Get employee attendance error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch employee attendance'
    });
  }
});

module.exports = router;
