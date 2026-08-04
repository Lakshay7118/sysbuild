import PDFDocument from 'pdfkit';

export interface InvoiceData {
  invoiceNumber: string;
  date: string;
  customerName: string;
  companyName: string;
  customerEmail: string;
  customerPhone?: string;
  planName: string;
  amount: number;
  currency: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
}

export class PdfInvoiceService {
  /**
   * Generates a PDF Tax Invoice as a Buffer using PDFKit
   */
  static generateInvoicePdf(data: InvoiceData): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({ size: 'A4', margin: 40 });
        const buffers: Buffer[] = [];

        doc.on('data', (chunk) => buffers.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(buffers)));
        doc.on('error', (err) => reject(err));

        const primaryColor = '#2563EB'; // Blue-600
        const darkColor = '#0F172A'; // Slate-900
        const mutedColor = '#64748B'; // Slate-500

        // 1. Header Banner
        doc
          .fillColor(primaryColor)
          .fontSize(22)
          .font('Helvetica-Bold')
          .text('BuildFlow ERP', 40, 40);

        doc
          .fillColor(mutedColor)
          .fontSize(9)
          .font('Helvetica')
          .text('Enterprise Digital Construction Workspace', 40, 66);

        // Tax Invoice Badge Right
        doc
          .fillColor(darkColor)
          .fontSize(18)
          .font('Helvetica-Bold')
          .text('TAX INVOICE', 400, 40, { align: 'right' });

        doc
          .fillColor(mutedColor)
          .fontSize(9)
          .font('Helvetica')
          .text(`Invoice #: ${data.invoiceNumber}`, 400, 64, { align: 'right' })
          .text(`Date: ${data.date}`, 400, 78, { align: 'right' });

        doc
          .moveTo(40, 100)
          .lineTo(555, 100)
          .strokeColor('#E2E8F0')
          .lineWidth(1)
          .stroke();

        // 2. Bill To & Bill From
        const startY = 120;

        // Bill From (Left)
        doc
          .fillColor(mutedColor)
          .fontSize(9)
          .font('Helvetica-Bold')
          .text('ISSUED BY:', 40, startY);

        doc
          .fillColor(darkColor)
          .fontSize(10)
          .font('Helvetica-Bold')
          .text('BuildFlow Technologies Pvt Ltd', 40, startY + 14);

        doc
          .fillColor(mutedColor)
          .fontSize(9)
          .font('Helvetica')
          .text('Cyber City, Tower B, Phase III', 40, startY + 28)
          .text('Gurugram, Haryana 122002, India', 40, startY + 40)
          .text('GSTIN: 07AAAAA0000A1Z5', 40, startY + 52)
          .text('Email: billing@buildflow.io', 40, startY + 64);

        // Bill To (Right)
        doc
          .fillColor(mutedColor)
          .fontSize(9)
          .font('Helvetica-Bold')
          .text('BILLED TO:', 320, startY);

        doc
          .fillColor(darkColor)
          .fontSize(10)
          .font('Helvetica-Bold')
          .text(data.companyName || data.customerName, 320, startY + 14);

        doc
          .fillColor(mutedColor)
          .fontSize(9)
          .font('Helvetica')
          .text(`Contact: ${data.customerName}`, 320, startY + 28)
          .text(`Email: ${data.customerEmail}`, 320, startY + 40)
          .text(`Phone: ${data.customerPhone || 'N/A'}`, 320, startY + 52);

        // 3. Payment Details Summary Box
        const boxY = startY + 95;
        doc
          .rect(40, boxY, 515, 36)
          .fillAndStroke('#F8FAFC', '#E2E8F0');

        doc
          .fillColor(darkColor)
          .fontSize(9)
          .font('Helvetica-Bold')
          .text('Razorpay Payment Verified', 52, boxY + 12);

        doc
          .fillColor(mutedColor)
          .fontSize(8)
          .font('Helvetica')
          .text(`Order ID: ${data.razorpayOrderId}  |  Payment ID: ${data.razorpayPaymentId}`, 200, boxY + 13);

        // 4. Line Items Table
        const tableY = boxY + 55;

        // Table Header
        doc
          .rect(40, tableY, 515, 24)
          .fill('#1E293B');

        doc
          .fillColor('#FFFFFF')
          .fontSize(9)
          .font('Helvetica-Bold')
          .text('ITEM DESCRIPTION', 52, tableY + 7)
          .text('QTY', 340, tableY + 7)
          .text('UNIT PRICE', 400, tableY + 7)
          .text('TOTAL', 490, tableY + 7, { align: 'right' });

        // Line Item Row
        const itemY = tableY + 32;
        const netAmount = Math.round(data.amount / 1.18);
        const gstAmount = data.amount - netAmount;

        doc
          .fillColor(darkColor)
          .fontSize(9)
          .font('Helvetica-Bold')
          .text(`${data.planName} SaaS Subscription`, 52, itemY);

        doc
          .fillColor(mutedColor)
          .fontSize(8)
          .font('Helvetica')
          .text('Annual Cloud ERP License with Unlimited BOQ & Site Tracking', 52, itemY + 14);

        doc
          .fillColor(darkColor)
          .fontSize(9)
          .font('Helvetica')
          .text('1', 345, itemY)
          .text(`Rs. ${netAmount.toLocaleString('en-IN')}`, 400, itemY)
          .text(`Rs. ${netAmount.toLocaleString('en-IN')}`, 490, itemY, { align: 'right' });

        doc
          .moveTo(40, itemY + 34)
          .lineTo(555, itemY + 34)
          .strokeColor('#F1F5F9')
          .stroke();

        // Calculations Right Align
        const calcY = itemY + 45;

        doc
          .fillColor(mutedColor)
          .fontSize(9)
          .font('Helvetica')
          .text('Subtotal (Excl. Tax):', 350, calcY)
          .text(`Rs. ${netAmount.toLocaleString('en-IN')}`, 490, calcY, { align: 'right' });

        doc
          .text('GST (18% Integrated Tax):', 350, calcY + 16)
          .text(`Rs. ${gstAmount.toLocaleString('en-IN')}`, 490, calcY + 16, { align: 'right' });

        doc
          .moveTo(350, calcY + 32)
          .lineTo(555, calcY + 32)
          .strokeColor('#CBD5E1')
          .stroke();

        doc
          .fillColor(primaryColor)
          .fontSize(12)
          .font('Helvetica-Bold')
          .text('Total Amount Paid:', 350, calcY + 40)
          .text(`Rs. ${data.amount.toLocaleString('en-IN')}`, 490, calcY + 40, { align: 'right' });

        // 5. Footer & Terms
        const footerY = 720;
        doc
          .moveTo(40, footerY)
          .lineTo(555, footerY)
          .strokeColor('#E2E8F0')
          .stroke();

        doc
          .fillColor(darkColor)
          .fontSize(9)
          .font('Helvetica-Bold')
          .text('Thank you for choosing BuildFlow ERP!', 40, footerY + 12);

        doc
          .fillColor(mutedColor)
          .fontSize(8)
          .font('Helvetica')
          .text(
            'This is a computer-generated tax invoice. No signature is required. For invoice queries, email billing@buildflow.io.',
            40,
            footerY + 26
          );

        doc.end();
      } catch (err) {
        reject(err);
      }
    });
  }
}
