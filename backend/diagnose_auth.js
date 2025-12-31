const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function diagnose() {
    try {
        console.log('--- Database Diagnosis ---');
        const users = await prisma.user.findMany({
            include: { organization: true }
        });
        console.log('Total Users:', users.length);
        users.forEach(u => {
            console.log(`- ${u.email} (${u.role}) | Org: ${u.organization?.name} (${u.organization?.tenantId}) | Active: ${u.isActive}`);
        });

        const superAdmin = users.find(u => u.role === 'SUPER_ADMIN');
        if (!superAdmin) {
            console.log('⚠️ SUPER_ADMIN MISSING! Re-creating...');

            let superAdminOrg = await prisma.organization.findUnique({
                where: { tenantId: 'SUPER_ADMIN' }
            });

            if (!superAdminOrg) {
                console.log('Creating Super Admin Organization...');
                superAdminOrg = await prisma.organization.create({
                    data: {
                        name: 'Super Admin Organization',
                        email: 'jagan.kota2222@gmail.com',
                        phone: '+1234567890',
                        password: await bcrypt.hash('Jagan#123', 12),
                        location: 'System',
                        pincode: '000000',
                        tenantId: 'SUPER_ADMIN',
                        status: 'ACTIVE'
                    }
                });
            }

            const hashedPassword = await bcrypt.hash('Jagan#123', 12);
            await prisma.user.create({
                data: {
                    email: 'jagan.kota2222@gmail.com',
                    password: hashedPassword,
                    role: 'SUPER_ADMIN',
                    organizationId: superAdminOrg.id,
                    isActive: true
                }
            });
            console.log('✅ Super Admin restored.');
        } else {
            console.log('✅ Super Admin exists.');
            // Optional: Reset password if needed
            const hashedPassword = await bcrypt.hash('Jagan#123', 12);
            await prisma.user.update({
                where: { id: superAdmin.id },
                data: { password: hashedPassword, isActive: true }
            });
            console.log('✅ Super Admin password reset to default.');
        }

        console.log('--- Diagnosis Complete ---');
    } catch (error) {
        console.error('Diagnosis failed:', error);
    } finally {
        await prisma.$disconnect();
    }
}

diagnose();
