const express = require('express');
const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');
const nodemailer = require('nodemailer');
const { PrismaClient } = require('@prisma/client');
const { authenticateToken, authorizeRoles, tenantMiddleware } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// Email transporter configuration
const createEmailTransporter = () => {
  return nodemailer.createTransporter({
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT,
    secure: false,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });
};

// Generate daily attendance report
router.post('/daily', authenticateToken, authorizeRoles('EMPLOYER', 'SUPER_ADMIN'), tenantMiddleware, async (req, res) => {
  try {
    const { date, sendEmail = false } = req.body;
    const targetDate = new Date(date);
    
    // Get all employees for the organization
    const employees = await prisma.employee.findMany({
      where: {
        organizationId: req.user.organizationId,
        status: 'ACTIVE'
      },
      select: {
        id: true,
        employeeId: true,
        fullName: true,
        email: true,
        phone: true
      }
    });

    // Get attendance records for the date
    const attendanceRecords = await prisma.attendance.findMany({
      where: {
        organizationId: req.user.organizationId,
        date: targetDate
      },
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
    });

    // Create attendance map
    const attendanceMap = new Map();
    attendanceRecords.forEach(record => {
      attendanceMap.set(record.employeeId, record);
    });

    // Generate PDF
    const pdfBuffer = await generateDailyAttendancePDF(
      targetDate,
      employees,
      attendanceMap,
      req.user.organizationId
    );

    // Save PDF file
    const fileName = `daily-attendance-${targetDate.toISOString().split('T')[0]}.pdf`;
    const filePath = path.join(process.env.REPORTS_DIR || 'reports', fileName);
    
    fs.writeFileSync(filePath, pdfBuffer);

    // Save report record
    const report = await prisma.report.create({
      data: {
        type: 'DAILY',
        filePath,
        date: targetDate,
        generatedFor: req.user.organizationId,
        organizationId: req.user.organizationId
      }
    });

    // Send email if requested
    if (sendEmail) {
      await sendDailyReportEmail(filePath, targetDate, req.user.organizationId);
    }

    res.json({
      success: true,
      message: 'Daily report generated successfully',
      data: {
        reportId: report.id,
        fileName,
        filePath,
        downloadUrl: `/api/reports/download/${report.id}`
      }
    });
  } catch (error) {
    console.error('Generate daily report error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate daily report'
    });
  }
});

// Generate monthly attendance report
router.post('/monthly', authenticateToken, authorizeRoles('EMPLOYER', 'SUPER_ADMIN'), tenantMiddleware, async (req, res) => {
  try {
    const { month, year, sendEmail = false } = req.body;
    
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0); // Last day of month

    // Get all employees for the organization
    const employees = await prisma.employee.findMany({
      where: {
        organizationId: req.user.organizationId,
        status: 'ACTIVE'
      },
      select: {
        id: true,
        employeeId: true,
        fullName: true,
        email: true,
        phone: true,
        joinDate: true
      }
    });

    // Get attendance records for the month
    const attendanceRecords = await prisma.attendance.findMany({
      where: {
        organizationId: req.user.organizationId,
        date: {
          gte: startDate,
          lte: endDate
        }
      },
      include: {
        employee: {
          select: {
            employeeId: true,
            fullName: true,
            email: true
          }
        }
      }
    });

    // Generate PDF
    const pdfBuffer = await generateMonthlyAttendancePDF(
      year,
      month,
      employees,
      attendanceRecords,
      req.user.organizationId
    );

    // Save PDF file
    const fileName = `monthly-attendance-${year}-${month.toString().padStart(2, '0')}.pdf`;
    const filePath = path.join(process.env.REPORTS_DIR || 'reports', fileName);
    
    fs.writeFileSync(filePath, pdfBuffer);

    // Save report record
    const report = await prisma.report.create({
      data: {
        type: 'MONTHLY',
        filePath,
        date: startDate,
        generatedFor: req.user.organizationId,
        organizationId: req.user.organizationId
      }
    });

    // Send email if requested
    if (sendEmail) {
      await sendMonthlyReportEmail(filePath, year, month, req.user.organizationId);
    }

    res.json({
      success: true,
      message: 'Monthly report generated successfully',
      data: {
        reportId: report.id,
        fileName,
        filePath,
        downloadUrl: `/api/reports/download/${report.id}`
      }
    });
  } catch (error) {
    console.error('Generate monthly report error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate monthly report'
    });
  }
});

// Generate employee summary report
router.post('/employee/:employeeId', authenticateToken, authorizeRoles('EMPLOYER', 'SUPER_ADMIN', 'EMPLOYEE'), tenantMiddleware, async (req, res) => {
  try {
    const { employeeId } = req.params;
    const { startDate, endDate } = req.body;

    // Check permissions
    if (req.user.role === 'EMPLOYEE' && req.user.id !== employeeId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Get employee details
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

    // Get attendance records
    const attendanceRecords = await prisma.attendance.findMany({
      where: {
        employeeId,
        organizationId: req.user.organizationId,
        date: {
          gte: new Date(startDate),
          lte: new Date(endDate)
        }
      },
      orderBy: { date: 'asc' }
    });

    // Generate PDF
    const pdfBuffer = await generateEmployeeSummaryPDF(
      employee,
      attendanceRecords,
      startDate,
      endDate
    );

    // Save PDF file
    const fileName = `employee-summary-${employee.employeeId}-${new Date().toISOString().split('T')[0]}.pdf`;
    const filePath = path.join(process.env.REPORTS_DIR || 'reports', fileName);
    
    fs.writeFileSync(filePath, pdfBuffer);

    // Save report record
    const report = await prisma.report.create({
      data: {
        type: 'EMPLOYEE_SUMMARY',
        filePath,
        date: new Date(),
        generatedFor: employeeId,
        organizationId: req.user.organizationId
      }
    });

    res.json({
      success: true,
      message: 'Employee summary report generated successfully',
      data: {
        reportId: report.id,
        fileName,
        filePath,
        downloadUrl: `/api/reports/download/${report.id}`
      }
    });
  } catch (error) {
    console.error('Generate employee summary report error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate employee summary report'
    });
  }
});

// Download report
router.get('/download/:reportId', authenticateToken, async (req, res) => {
  try {
    const { reportId } = req.params;

    const report = await prisma.report.findUnique({
      where: { id: reportId },
      include: {
        organization: {
          select: {
            tenantId: true
          }
        }
      }
    });

    if (!report) {
      return res.status(404).json({
        success: false,
        message: 'Report not found'
      });
    }

    // Check permissions
    if (req.user.role !== 'SUPER_ADMIN' && report.organizationId !== req.user.organizationId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Check if file exists
    if (!fs.existsSync(report.filePath)) {
      return res.status(404).json({
        success: false,
        message: 'Report file not found'
      });
    }

    // Send file
    res.download(report.filePath, path.basename(report.filePath));
  } catch (error) {
    console.error('Download report error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to download report'
    });
  }
});

// Get reports list
router.get('/', authenticateToken, authorizeRoles('EMPLOYER', 'SUPER_ADMIN'), tenantMiddleware, async (req, res) => {
  try {
    const { page = 1, limit = 10, type } = req.query;
    const skip = (page - 1) * limit;

    const where = {
      organizationId: req.user.organizationId,
      ...(type && { type: type.toUpperCase() })
    };

    const [reports, total] = await Promise.all([
      prisma.report.findMany({
        where,
        skip: parseInt(skip),
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' }
      }),
      prisma.report.count({ where })
    ]);

    res.json({
      success: true,
      data: {
        reports: reports.map(report => ({
          id: report.id,
          type: report.type,
          date: report.date,
          createdAt: report.createdAt,
          downloadUrl: `/api/reports/download/${report.id}`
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
    console.error('Get reports error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch reports'
    });
  }
});

// PDF Generation Functions
const generateDailyAttendancePDF = async (date, employees, attendanceMap, organizationId) => {
  return new Promise((resolve) => {
    const doc = new PDFDocument();
    const buffers = [];

    doc.on('data', buffers.push.bind(buffers));
    doc.on('end', () => {
      const pdfBuffer = Buffer.concat(buffers);
      resolve(pdfBuffer);
    });

    // Header
    doc.fontSize(20).text('Daily Attendance Report', { align: 'center' });
    doc.fontSize(12).text(`Date: ${date.toLocaleDateString()}`, { align: 'center' });
    doc.moveDown();

    // Table headers
    const headers = ['Emp ID', 'Name', 'Email', 'Phone', 'Status', 'Check In', 'Check Out'];
    const columnWidths = [60, 80, 100, 80, 60, 60, 60];
    let yPosition = 150;

    headers.forEach((header, index) => {
      doc.fontSize(10).text(header, 50 + columnWidths.slice(0, index).reduce((a, b) => a + b, 0), yPosition);
    });

    yPosition += 20;

    // Employee data
    employees.forEach((employee) => {
      const attendance = attendanceMap.get(employee.id);
      const status = attendance ? attendance.status : 'ABSENT';
      const checkIn = attendance?.checkInTime ? new Date(attendance.checkInTime).toLocaleTimeString() : '-';
      const checkOut = attendance?.checkOutTime ? new Date(attendance.checkOutTime).toLocaleTimeString() : '-';

      // Set row color based on status
      if (status === 'ABSENT') {
        doc.fillColor('red');
      } else if (status === 'LATE') {
        doc.fillColor('skyblue');
      } else {
        doc.fillColor('black');
      }

      const rowData = [
        employee.employeeId,
        employee.fullName,
        employee.email,
        employee.phone,
        status,
        checkIn,
        checkOut
      ];

      rowData.forEach((data, index) => {
        doc.fontSize(9).text(data, 50 + columnWidths.slice(0, index).reduce((a, b) => a + b, 0), yPosition);
      });

      yPosition += 15;

      // New page if needed
      if (yPosition > 700) {
        doc.addPage();
        yPosition = 50;
      }
    });

    doc.end();
  });
};

const generateMonthlyAttendancePDF = async (year, month, employees, attendanceRecords, organizationId) => {
  return new Promise((resolve) => {
    const doc = new PDFDocument();
    const buffers = [];

    doc.on('data', buffers.push.bind(buffers));
    doc.on('end', () => {
      const pdfBuffer = Buffer.concat(buffers);
      resolve(pdfBuffer);
    });

    // Header
    doc.fontSize(20).text('Monthly Attendance Report', { align: 'center' });
    doc.fontSize(12).text(`Month: ${month}/${year}`, { align: 'center' });
    doc.moveDown();

    // Summary section
    const summary = calculateMonthlySummary(employees, attendanceRecords);
    doc.fontSize(14).text('Summary:');
    doc.fontSize(12).text(`Total Employees: ${summary.totalEmployees}`);
    doc.fontSize(12).text(`Total Present: ${summary.totalPresent}`);
    doc.fontSize(12).text(`Total Absent: ${summary.totalAbsent}`);
    doc.fontSize(12).text(`Total Late: ${summary.totalLate}`);
    doc.moveDown();

    // Employee-wise summary
    doc.fontSize(14).text('Employee-wise Summary:');
    doc.moveDown();

    let yPosition = 200;

    summary.employeeSummaries.forEach((empSummary) => {
      doc.fontSize(12).text(`${empSummary.name} (${empSummary.employeeId})`);
      doc.fontSize(10).text(`Present: ${empSummary.present}, Absent: ${empSummary.absent}, Late: ${empSummary.late}`);
      doc.moveDown(0.5);

      yPosition += 30;

      if (yPosition > 700) {
        doc.addPage();
        yPosition = 50;
      }
    });

    doc.end();
  });
};

const generateEmployeeSummaryPDF = async (employee, attendanceRecords, startDate, endDate) => {
  return new Promise((resolve) => {
    const doc = new PDFDocument();
    const buffers = [];

    doc.on('data', buffers.push.bind(buffers));
    doc.on('end', () => {
      const pdfBuffer = Buffer.concat(buffers);
      resolve(pdfBuffer);
    });

    // Header
    doc.fontSize(20).text('Employee Attendance Summary', { align: 'center' });
    doc.moveDown();

    // Employee details
    doc.fontSize(14).text('Employee Details:');
    doc.fontSize(12).text(`Name: ${employee.fullName}`);
    doc.fontSize(12).text(`Employee ID: ${employee.employeeId}`);
    doc.fontSize(12).text(`Email: ${employee.email}`);
    doc.fontSize(12).text(`Phone: ${employee.phone}`);
    doc.fontSize(12).text(`Join Date: ${new Date(employee.joinDate).toLocaleDateString()}`);
    doc.moveDown();

    // Period
    doc.fontSize(14).text(`Period: ${new Date(startDate).toLocaleDateString()} - ${new Date(endDate).toLocaleDateString()}`);
    doc.moveDown();

    // Summary
    const summary = calculateEmployeeSummary(attendanceRecords);
    doc.fontSize(14).text('Summary:');
    doc.fontSize(12).text(`Total Days: ${summary.totalDays}`);
    doc.fontSize(12).text(`Present: ${summary.present}`);
    doc.fontSize(12).text(`Absent: ${summary.absent}`);
    doc.fontSize(12).text(`Late: ${summary.late}`);
    doc.moveDown();

    // Detailed records
    doc.fontSize(14).text('Detailed Records:');
    doc.moveDown();

    // Table headers
    const headers = ['Date', 'Status', 'Check In', 'Check Out'];
    const columnWidths = [80, 60, 80, 80];
    let yPosition = 350;

    headers.forEach((header, index) => {
      doc.fontSize(10).text(header, 50 + columnWidths.slice(0, index).reduce((a, b) => a + b, 0), yPosition);
    });

    yPosition += 20;

    attendanceRecords.forEach((record) => {
      const date = new Date(record.date).toLocaleDateString();
      const checkIn = record.checkInTime ? new Date(record.checkInTime).toLocaleTimeString() : '-';
      const checkOut = record.checkOutTime ? new Date(record.checkOutTime).toLocaleTimeString() : '-';

      // Set row color based on status
      if (record.status === 'ABSENT') {
        doc.fillColor('red');
      } else if (record.status === 'LATE') {
        doc.fillColor('skyblue');
      } else {
        doc.fillColor('black');
      }

      const rowData = [date, record.status, checkIn, checkOut];

      rowData.forEach((data, index) => {
        doc.fontSize(9).text(data, 50 + columnWidths.slice(0, index).reduce((a, b) => a + b, 0), yPosition);
      });

      yPosition += 15;

      if (yPosition > 700) {
        doc.addPage();
        yPosition = 50;
      }
    });

    doc.end();
  });
};

// Helper functions
const calculateMonthlySummary = (employees, attendanceRecords) => {
  const employeeSummaries = employees.map((employee) => {
    const employeeAttendance = attendanceRecords.filter(record => record.employeeId === employee.id);
    return calculateEmployeeSummary(employeeAttendance, employee);
  });

  const totalPresent = employeeSummaries.reduce((sum, emp) => sum + emp.present, 0);
  const totalAbsent = employeeSummaries.reduce((sum, emp) => sum + emp.absent, 0);
  const totalLate = employeeSummaries.reduce((sum, emp) => sum + emp.late, 0);

  return {
    totalEmployees: employees.length,
    totalPresent,
    totalAbsent,
    totalLate,
    employeeSummaries
  };
};

const calculateEmployeeSummary = (attendanceRecords, employee = null) => {
  const present = attendanceRecords.filter(record => record.status === 'PRESENT').length;
  const absent = attendanceRecords.filter(record => record.status === 'ABSENT').length;
  const late = attendanceRecords.filter(record => record.status === 'LATE').length;

  return {
    totalDays: attendanceRecords.length,
    present,
    absent,
    late,
    ...(employee && {
      name: employee.fullName,
      employeeId: employee.employeeId
    })
  };
};

// Email functions
const sendDailyReportEmail = async (filePath, date, organizationId) => {
  try {
    const organization = await prisma.organization.findUnique({
      where: { id: organizationId }
    });

    const transporter = createEmailTransporter();

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: organization.email,
      subject: `Daily Attendance Report - ${date.toLocaleDateString()}`,
      text: `Please find attached the daily attendance report for ${date.toLocaleDateString()}.`,
      attachments: [
        {
          filename: path.basename(filePath),
          path: filePath
        }
      ]
    };

    await transporter.sendMail(mailOptions);
    console.log('Daily report email sent successfully');
  } catch (error) {
    console.error('Error sending daily report email:', error);
  }
};

const sendMonthlyReportEmail = async (filePath, year, month, organizationId) => {
  try {
    const organization = await prisma.organization.findUnique({
      where: { id: organizationId }
    });

    const transporter = createEmailTransporter();

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: organization.email,
      subject: `Monthly Attendance Report - ${month}/${year}`,
      text: `Please find attached the monthly attendance report for ${month}/${year}.`,
      attachments: [
        {
          filename: path.basename(filePath),
          path: filePath
        }
      ]
    };

    await transporter.sendMail(mailOptions);
    console.log('Monthly report email sent successfully');
  } catch (error) {
    console.error('Error sending monthly report email:', error);
  }
};

module.exports = router;
