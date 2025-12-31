const PDFDocument = require('pdfkit');

/**
 * Generates an invoice PDF
 * @param {Object} organization - Organization details
 * @param {Object} billing - Billing history record
 * @returns {Promise<Buffer>} - PDF buffer
 */
const generateInvoicePDF = (organization, billing) => {
    return new Promise((resolve, reject) => {
        const doc = new PDFDocument({ margin: 50 });
        const buffers = [];

        doc.on('data', buffers.push.bind(buffers));
        doc.on('end', () => {
            const pdfData = Buffer.concat(buffers);
            resolve(pdfData);
        });

        // Header
        doc
            .fillColor('#444444')
            .fontSize(20)
            .text('Attendance Management System', 50, 57)
            .fontSize(10)
            .text('Invoice', 200, 65, { align: 'right' })
            .moveDown();

        // Line
        doc.moveTo(50, 85).lineTo(550, 85).stroke();

        // Invoice Info
        doc
            .fontSize(10)
            .text(`Invoice Number: ${billing.invoiceNumber || 'N/A'}`, 50, 100)
            .text(`Date: ${new Date(billing.billingDate).toLocaleDateString()}`, 50, 115)
            .text(`Status: ${billing.status}`, 50, 130)
            .moveDown();

        // Organization Info
        doc
            .fontSize(12)
            .font('Helvetica-Bold')
            .text('Bill To:', 50, 160)
            .font('Helvetica')
            .fontSize(10)
            .text(organization.name, 50, 175)
            .text(`Org ID: ${organization.tenantId}`, 50, 190)
            .text(organization.email, 50, 205)
            .text(`${organization.location}, ${organization.pincode}`, 50, 220)
            .moveDown();

        // Table Header
        const tableTop = 270;
        doc
            .font('Helvetica-Bold')
            .text('Description', 50, tableTop)
            .text('Amount', 400, tableTop, { align: 'right' });

        doc.moveTo(50, tableTop + 15).lineTo(550, tableTop + 15).stroke();

        // Table Content
        const contentTop = tableTop + 30;
        doc
            .font('Helvetica')
            .text('Subscription Fee', 50, contentTop)
            .text(`INR ${billing.amount.toFixed(2)}`, 400, contentTop, { align: 'right' });

        // Total
        doc.moveTo(50, contentTop + 20).lineTo(550, contentTop + 20).stroke();
        doc
            .font('Helvetica-Bold')
            .text('Total Amount:', 300, contentTop + 35)
            .text(`INR ${billing.amount.toFixed(2)}`, 400, contentTop + 35, { align: 'right' });

        // Footer
        doc
            .fontSize(10)
            .fillColor('#777777')
            .text('Thank you for your business!', 50, 700, { align: 'center', width: 500 });

        doc.end();
    });
};

/**
 * Generates a full billing history PDF
 * @param {Object} organization - Organization details
 * @param {Array} history - Array of billing history records
 * @returns {Promise<Buffer>} - PDF buffer
 */
const generateBillingHistoryPDF = (organization, history) => {
    return new Promise((resolve, reject) => {
        const doc = new PDFDocument({ margin: 50 });
        const buffers = [];

        doc.on('data', buffers.push.bind(buffers));
        doc.on('end', () => {
            const pdfData = Buffer.concat(buffers);
            resolve(pdfData);
        });

        // Header
        doc
            .fillColor('#444444')
            .fontSize(20)
            .text('Attendance Management System', 50, 57)
            .fontSize(10)
            .text('Billing History Report', 200, 65, { align: 'right' })
            .moveDown();

        // Line
        doc.moveTo(50, 85).lineTo(550, 85).stroke();

        // Organization Info
        doc
            .fontSize(12)
            .font('Helvetica-Bold')
            .text('Organization Details:', 50, 110)
            .font('Helvetica')
            .fontSize(10)
            .text(`Name: ${organization.name}`, 50, 125)
            .text(`Org ID: ${organization.tenantId}`, 50, 140)
            .text(`Email: ${organization.email}`, 50, 155)
            .moveDown();

        // Table Header
        const tableTop = 200;
        doc
            .font('Helvetica-Bold')
            .text('Date', 50, tableTop)
            .text('Invoice #', 150, tableTop)
            .text('Status', 300, tableTop)
            .text('Amount', 450, tableTop, { align: 'right' });

        doc.moveTo(50, tableTop + 15).lineTo(550, tableTop + 15).stroke();

        // Table Content
        let currentY = tableTop + 25;
        let totalAmount = 0;

        history.forEach((item) => {
            doc
                .font('Helvetica')
                .fontSize(10)
                .text(new Date(item.billingDate).toLocaleDateString(), 50, currentY)
                .text(item.invoiceNumber || 'N/A', 150, currentY)
                .text(item.status, 300, currentY)
                .text(`INR ${item.amount.toFixed(2)}`, 450, currentY, { align: 'right' });

            totalAmount += item.amount;
            currentY += 18;

            // Add new page only if absolutely necessary (very long history)
            if (currentY > 720) {
                doc.addPage();
                currentY = 50;
            }
        });

        // Total
        const totalY = currentY + 10;
        doc.moveTo(50, totalY).lineTo(550, totalY).stroke();
        doc
            .font('Helvetica-Bold')
            .fontSize(11)
            .text('Total Paid Amount:', 300, totalY + 15)
            .text(`INR ${totalAmount.toFixed(2)}`, 450, totalY + 15, { align: 'right' });

        // Footer - Relative to content but with a safe bottom limit
        const footerY = Math.min(totalY + 50, 700);
        doc
            .fontSize(9)
            .fillColor('#777777')
            .text(`Generated on: ${new Date().toLocaleString()}`, 50, footerY, { align: 'center', width: 500 });

        doc.end();
    });
};

module.exports = { generateInvoicePDF, generateBillingHistoryPDF };
