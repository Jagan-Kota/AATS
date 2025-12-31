const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    console.log('Checking database connection...');
    try {
        await prisma.$connect();
        console.log('Connected to database.');

        console.log('Checking if Organization exists...');
        const org = await prisma.organization.findFirst();
        console.log('Found org:', org ? org.id : 'None');

        if (org) {
            console.log('Attempting to create a BillingHistory record...');
            try {
                const history = await prisma.billingHistory.create({
                    data: {
                        organizationId: org.id,
                        amount: 100,
                        status: 'TEST',
                        billingDate: new Date()
                    }
                });
                console.log('SUCCESS: Created BillingHistory record:', history);

                // Clean up
                await prisma.billingHistory.delete({ where: { id: history.id } });
                console.log('Cleaned up test record.');
            } catch (e) {
                console.error('FAILURE: Could not create BillingHistory record.');
                console.error(e);
            }
        }

    } catch (e) {
        console.error('Database connection failed:', e);
    } finally {
        await prisma.$disconnect();
    }
}

main();
