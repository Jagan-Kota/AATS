const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticateToken, authorizeRoles, tenantMiddleware } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// Add holiday (Employer and Super Admin)
router.post('/', authenticateToken, authorizeRoles('EMPLOYER', 'SUPER_ADMIN'), tenantMiddleware, async (req, res) => {
  try {
    const { startDate, endDate, name, type } = req.body;

    if (!startDate || !name) {
      return res.status(400).json({
        success: false,
        message: 'Start date and name are required'
      });
    }

    const start = new Date(startDate);
    const end = endDate ? new Date(endDate) : new Date(startDate);

    start.setHours(0, 0, 0, 0);
    end.setHours(23, 59, 59, 999);

    if (end < start) {
      return res.status(400).json({
        success: false,
        message: 'End date cannot be before start date'
      });
    }

    // Check for overlapping holidays
    const overlapping = await prisma.holiday.findFirst({
      where: {
        organizationId: req.user.organizationId,
        OR: [
          {
            startDate: { lte: end },
            endDate: { gte: start }
          }
        ]
      }
    });

    if (overlapping) {
      return res.status(400).json({
        success: false,
        message: `Date range overlaps with existing holiday: ${overlapping.name}`
      });
    }

    // Create holiday
    const holiday = await prisma.holiday.create({
      data: {
        startDate: start,
        endDate: end,
        name,
        type: type || 'FESTIVAL',
        organizationId: req.user.organizationId
      }
    });

    res.status(201).json({
      success: true,
      message: 'Holiday added successfully',
      data: holiday
    });
  } catch (error) {
    console.error('Add holiday error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add holiday'
    });
  }
});

// Bulk add weekends for a year
router.post('/bulk-weekends', authenticateToken, authorizeRoles('EMPLOYER', 'SUPER_ADMIN'), tenantMiddleware, async (req, res) => {
  try {
    const { year, days } = req.body; // days: array of day numbers (0 for Sunday, 6 for Saturday)

    if (!year || !days || !Array.from(days).length) {
      return res.status(400).json({
        success: false,
        message: 'Year and days (0-6) are required'
      });
    }

    const holidays = [];
    const startDate = new Date(year, 0, 1);
    const endDate = new Date(year, 11, 31);

    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
      if (days.includes(d.getDay())) {
        const hDate = new Date(d);
        hDate.setHours(0, 0, 0, 0);

        const endHDate = new Date(d);
        endHDate.setHours(23, 59, 59, 999);

        holidays.push({
          name: d.getDay() === 0 ? 'Sunday' : 'Saturday',
          startDate: hDate,
          endDate: endHDate,
          type: 'WEEKEND',
          organizationId: req.user.organizationId
        });
      }
    }

    // Clear existing weekend holidays for that year to avoid duplicates
    await prisma.holiday.deleteMany({
      where: {
        organizationId: req.user.organizationId,
        type: 'WEEKEND',
        startDate: { gte: startDate },
        endDate: { lte: endDate }
      }
    });

    // Bulk create
    const created = await prisma.holiday.createMany({
      data: holidays,
      skipDuplicates: true
    });

    res.json({
      success: true,
      message: `${created.count} weekend holidays set for year ${year}`,
      data: created
    });
  } catch (error) {
    console.error('Bulk weekends error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to set weekend holidays'
    });
  }
});

// Get all holidays for organization
router.get('/', authenticateToken, authorizeRoles('EMPLOYER', 'SUPER_ADMIN'), tenantMiddleware, async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    let where = {
      organizationId: req.user.organizationId
    };

    if (startDate && endDate) {
      where.OR = [
        {
          startDate: { lte: new Date(endDate) },
          endDate: { gte: new Date(startDate) }
        }
      ];
    }

    const holidays = await prisma.holiday.findMany({
      where,
      orderBy: { startDate: 'asc' }
    });

    res.json({
      success: true,
      data: holidays
    });
  } catch (error) {
    console.error('Get holidays error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch holidays'
    });
  }
});

// Get holiday calendar for a month
router.get('/calendar/:year/:month', authenticateToken, tenantMiddleware, async (req, res) => {
  try {
    const { year, month } = req.params;
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);

    const holidays = await prisma.holiday.findMany({
      where: {
        organizationId: req.user.organizationId,
        OR: [
          {
            startDate: { lte: endDate },
            endDate: { gte: startDate }
          }
        ]
      },
      orderBy: { startDate: 'asc' }
    });

    res.json({
      success: true,
      data: {
        year: parseInt(year),
        month: parseInt(month),
        holidays
      }
    });
  } catch (error) {
    console.error('Get holiday calendar error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch holiday calendar'
    });
  }
});

// Update holiday
router.put('/:id', authenticateToken, authorizeRoles('EMPLOYER', 'SUPER_ADMIN'), tenantMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { startDate, endDate, name, type } = req.body;

    const existingHoliday = await prisma.holiday.findFirst({
      where: {
        id,
        organizationId: req.user.organizationId
      }
    });

    if (!existingHoliday) {
      return res.status(404).json({
        success: false,
        message: 'Holiday not found'
      });
    }

    const updateData = {};
    if (startDate) updateData.startDate = new Date(startDate);
    if (endDate) updateData.endDate = new Date(endDate);
    if (name) updateData.name = name;
    if (type) updateData.type = type;

    const holiday = await prisma.holiday.update({
      where: { id },
      data: updateData
    });

    res.json({
      success: true,
      message: 'Holiday updated successfully',
      data: holiday
    });
  } catch (error) {
    console.error('Update holiday error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update holiday'
    });
  }
});

// Delete holiday
router.delete('/:id', authenticateToken, authorizeRoles('EMPLOYER', 'SUPER_ADMIN'), tenantMiddleware, async (req, res) => {
  try {
    const { id } = req.params;

    const holiday = await prisma.holiday.findFirst({
      where: {
        id,
        organizationId: req.user.organizationId
      }
    });

    if (!holiday) {
      return res.status(404).json({
        success: false,
        message: 'Holiday not found'
      });
    }

    await prisma.holiday.delete({
      where: { id }
    });

    res.json({
      success: true,
      message: 'Holiday deleted successfully'
    });
  } catch (error) {
    console.error('Delete holiday error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete holiday'
    });
  }
});

module.exports = router;
