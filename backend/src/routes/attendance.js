const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticateToken, authorizeRoles, tenantMiddleware } = require('../middleware/auth');
const { detectFace } = require('../utils/faceDetection');

const router = express.Router();
const prisma = new PrismaClient();

// Check in employee
router.post('/check-in', authenticateToken, authorizeRoles('EMPLOYEE'), tenantMiddleware, async (req, res) => {
  try {
    const { faceData, location } = req.body;
    const employeeId = req.user.id;

    // Get current date
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Check if already checked in today
    const existingAttendance = await prisma.attendance.findUnique({
      where: {
        employeeId_date: {
          employeeId,
          date: today
        }
      }
    });

    if (existingAttendance && existingAttendance.checkInTime) {
      return res.status(400).json({
        success: false,
        message: 'Already checked in today'
      });
    }

    // Get employee details
    const employee = await prisma.employee.findUnique({
      where: { id: employeeId }
    });

    if (!employee || employee.status !== 'ACTIVE') {
      return res.status(403).json({
        success: false,
        message: 'Employee account is not active'
      });
    }

    // Face detection verification
    let faceMatched = false;
    if (faceData && employee.faceData) {
      try {
        faceMatched = await detectFace(faceData, employee.faceData);
      } catch (error) {
        console.error('Face detection error:', error);
        // Continue without face verification if detection fails
      }
    }

    const checkInTime = new Date();

    // Check if late (assuming 9:30 AM as standard time)
    const standardTime = new Date();
    standardTime.setHours(9, 30, 0, 0);
    const isLate = checkInTime > standardTime;

    // Create or update attendance record
    const attendance = await prisma.attendance.upsert({
      where: {
        employeeId_date: {
          employeeId,
          date: today
        }
      },
      update: {
        checkInTime,
        status: isLate ? 'LATE' : 'PRESENT',
        isLate,
        location,
        faceMatched
      },
      create: {
        employeeId,
        organizationId: req.user.organizationId,
        date: today,
        checkInTime,
        status: isLate ? 'LATE' : 'PRESENT',
        isLate,
        location,
        faceMatched
      }
    });

    res.json({
      success: true,
      message: `Check-in successful${isLate ? ' (Late)' : ''}`,
      data: {
        id: attendance.id,
        checkInTime: attendance.checkInTime,
        status: attendance.status,
        isLate: attendance.isLate,
        faceMatched: attendance.faceMatched
      }
    });
  } catch (error) {
    console.error('Check-in error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to check in'
    });
  }
});

// Check out employee
router.post('/check-out', authenticateToken, authorizeRoles('EMPLOYEE'), tenantMiddleware, async (req, res) => {
  try {
    const { location } = req.body;
    const employeeId = req.user.id;

    // Get current date
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Find today's attendance record
    const attendance = await prisma.attendance.findUnique({
      where: {
        employeeId_date: {
          employeeId,
          date: today
        }
      }
    });

    if (!attendance || !attendance.checkInTime) {
      return res.status(400).json({
        success: false,
        message: 'No check-in record found for today'
      });
    }

    if (attendance.checkOutTime) {
      return res.status(400).json({
        success: false,
        message: 'Already checked out today'
      });
    }

    const checkOutTime = new Date();

    // Update attendance record
    const updatedAttendance = await prisma.attendance.update({
      where: { id: attendance.id },
      data: {
        checkOutTime,
        location
      }
    });

    res.json({
      success: true,
      message: 'Check-out successful',
      data: {
        id: updatedAttendance.id,
        checkInTime: updatedAttendance.checkInTime,
        checkOutTime: updatedAttendance.checkOutTime,
        status: updatedAttendance.status
      }
    });
  } catch (error) {
    console.error('Check-out error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to check out'
    });
  }
});

// Get attendance for current employee
router.get('/my-attendance', authenticateToken, authorizeRoles('EMPLOYEE'), tenantMiddleware, async (req, res) => {
  try {
    const { page = 1, limit = 10, startDate, endDate } = req.query;
    const skip = (page - 1) * limit;
    const employeeId = req.user.id;

    const where = {
      employeeId,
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
        orderBy: { date: 'desc' }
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
          faceMatched: record.faceMatched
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
    console.error('Get my attendance error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch attendance'
    });
  }
});

// Get all employees attendance (Employer and Super Admin)
router.get('/', authenticateToken, authorizeRoles('EMPLOYER', 'SUPER_ADMIN'), tenantMiddleware, async (req, res) => {
  try {
    const { page = 1, limit = 10, date, startDate, endDate, status } = req.query;
    const skip = (page - 1) * limit;

    let where = {
      organizationId: req.user.organizationId
    };

    if (date) {
      where.date = new Date(date);
    } else if (startDate && endDate) {
      where.date = {
        gte: new Date(startDate),
        lte: new Date(endDate)
      };
    }

    if (status) {
      where.status = status.toUpperCase();
    }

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
              fullName: true,
              phone: true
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
    console.error('Get attendance error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch attendance'
    });
  }
});

// Get attendance summary for a date
router.get('/summary/:date', authenticateToken, authorizeRoles('EMPLOYER', 'SUPER_ADMIN'), tenantMiddleware, async (req, res) => {
  try {
    const { date } = req.params;
    const targetDate = new Date(date);
    targetDate.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    // Check if it's a holiday
    const holiday = await prisma.holiday.findFirst({
      where: {
        organizationId: req.user.organizationId,
        startDate: { lte: endOfDay },
        endDate: { gte: targetDate }
      }
    });

    const [summary, totalEmployees] = await Promise.all([
      prisma.attendance.groupBy({
        by: ['status'],
        where: {
          organizationId: req.user.organizationId,
          date: targetDate
        },
        _count: {
          status: true
        }
      }),
      prisma.employee.count({
        where: {
          organizationId: req.user.organizationId,
          status: 'ACTIVE'
        }
      })
    ]);

    const statusCounts = {
      PRESENT: 0,
      ABSENT: 0,
      LATE: 0,
      LEAVE: 0,
      HOLIDAY: 0
    };

    summary.forEach(item => {
      statusCounts[item.status] = item._count.status;
    });

    const markedCount = summary.reduce((acc, item) => acc + item._count.status, 0);

    if (holiday) {
      // If it's a holiday, any active employee not marked as PRESENT/LATE/LEAVE is considered HOLIDAY
      statusCounts.HOLIDAY = totalEmployees - (statusCounts.PRESENT + statusCounts.LATE + statusCounts.LEAVE);
      statusCounts.ABSENT = 0;
    } else {
      statusCounts.ABSENT = Math.max(0, totalEmployees - markedCount);
    }

    res.json({
      success: true,
      data: {
        date: targetDate,
        isHoliday: !!holiday,
        holidayName: holiday ? holiday.name : null,
        totalEmployees,
        ...statusCounts
      }
    });
  } catch (error) {
    console.error('Get attendance summary error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch attendance summary'
    });
  }
});

// Mark attendance manually (Employer and Super Admin)
router.post('/mark', authenticateToken, authorizeRoles('EMPLOYER', 'SUPER_ADMIN'), tenantMiddleware, async (req, res) => {
  try {
    const { employeeId, date, status, checkInTime, checkOutTime, reason } = req.body;

    if (!employeeId || !date || !status) {
      return res.status(400).json({
        success: false,
        message: 'Employee ID, date, and status are required'
      });
    }

    const targetDate = new Date(date);
    targetDate.setHours(0, 0, 0, 0);

    // Check if employee exists and belongs to the organization
    const employee = await prisma.employee.findFirst({
      where: {
        id: employeeId,
        organizationId: req.user.organizationId
      }
    });

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found'
      });
    }

    // Create or update attendance record
    const attendance = await prisma.attendance.upsert({
      where: {
        employeeId_date: {
          employeeId,
          date: targetDate
        }
      },
      update: {
        status: status.toUpperCase(),
        checkInTime: checkInTime ? new Date(checkInTime) : null,
        checkOutTime: checkOutTime ? new Date(checkOutTime) : null,
        isLate: status.toUpperCase() === 'LATE'
      },
      create: {
        employeeId,
        organizationId: req.user.organizationId,
        date: targetDate,
        status: status.toUpperCase(),
        checkInTime: checkInTime ? new Date(checkInTime) : null,
        checkOutTime: checkOutTime ? new Date(checkOutTime) : null,
        isLate: status.toUpperCase() === 'LATE',
        faceMatched: false
      }
    });

    res.json({
      success: true,
      message: 'Attendance marked successfully',
      data: attendance
    });
  } catch (error) {
    console.error('Mark attendance error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to mark attendance'
    });
  }
});

module.exports = router;
