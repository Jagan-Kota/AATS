const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function initializeDatabase() {
  try {
    console.log('🔍 Checking database connection...');
    await prisma.$connect();
    console.log('✅ Database connected successfully');

    // Check if super admin exists
    const superAdminEmail = process.env.SUPER_ADMIN_EMAIL || 'jagan.kota2222@gmail.com';
    const superAdminPassword = process.env.SUPER_ADMIN_PASSWORD || 'Jagan#123';

    const existingSuperAdmin = await prisma.user.findFirst({
      where: { role: 'SUPER_ADMIN' }
    });

    if (!existingSuperAdmin) {
      console.log('👤 Creating super admin user...');
      
      // Create a default organization for super admin
      const superAdminOrg = await prisma.organization.create({
        data: {
          name: 'Super Admin Organization',
          email: superAdminEmail,
          phone: '+1234567890',
          password: await bcrypt.hash(superAdminPassword, 12),
          location: 'System',
          pincode: '000000',
          tenantId: 'SUPER_ADMIN',
          status: 'ACTIVE'
        }
      });

      // Create super admin user
      const hashedPassword = await bcrypt.hash(superAdminPassword, 12);
      await prisma.user.create({
        data: {
          email: superAdminEmail,
          password: hashedPassword,
          role: 'SUPER_ADMIN',
          organizationId: superAdminOrg.id,
          isActive: true
        }
      });

      console.log('✅ Super admin user created successfully');
      console.log(`📧 Email: ${superAdminEmail}`);
      console.log(`🔑 Password: ${superAdminPassword}`);
    } else {
      console.log('✅ Super admin already exists');
    }

    // Create upload and reports directories if they don't exist
    const fs = require('fs');
    const path = require('path');
    
    const uploadDir = process.env.UPLOAD_DIR || 'uploads';
    const reportsDir = process.env.REPORTS_DIR || 'reports';
    
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
      console.log(`📁 Created upload directory: ${uploadDir}`);
    }
    
    if (!fs.existsSync(reportsDir)) {
      fs.mkdirSync(reportsDir, { recursive: true });
      console.log(`📁 Created reports directory: ${reportsDir}`);
    }

    console.log('🎉 Database initialization completed');
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    throw error;
  }
}

module.exports = { initializeDatabase };
