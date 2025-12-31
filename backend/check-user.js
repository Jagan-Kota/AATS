const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    try {
        await prisma.$connect();
        const user = await prisma.user.findUnique({
            where: { email: 'gvr@gmail.com' },
            include: { organization: true }
        });
        console.log('User:', JSON.stringify(user, null, 2));

        if (user) {
            const employees = await prisma.employee.findMany({
                where: { organizationId: user.organizationId }
            });
            console.log('Employees in same org:', employees.length);
        }
    } catch (e) {
        console.error(e);
    } finally {
        await prisma.$disconnect();
    }
}

main();
