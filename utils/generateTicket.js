// utils/generateTicket.js
const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');
const QRCode = require('qrcode');

module.exports = async function generateTicket(order) {
  const outDir = path.join(__dirname, '..', 'tmp');
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
  const filename = `ticket_${order._id}.pdf`;
  const filepath = path.join(outDir, filename);

  return new Promise(async (resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: 'A4', margin: 50 });
      const stream = fs.createWriteStream(filepath);
      doc.pipe(stream);

      doc.fontSize(22).text('BILET', { align: 'center' });
      doc.moveDown(0.5);
      doc.fontSize(12).text(`Zamówienie: ${order._id}`);
      doc.text(`Email: ${order.email}`);
      doc.text(`Kwota: ${(order.amount/100).toFixed(2)} ${order.currency}`);
      doc.text(`Data: ${new Date(order.createdAt).toLocaleString()}`);
      doc.moveDown();

      const qrPayload = JSON.stringify({
        type: 'ticket',
        orderId: order._id,
        email: order.email
      });

      const qrDataUrl = await QRCode.toDataURL(qrPayload);
      const base64Data = qrDataUrl.replace(/^data:image\/png;base64,/, '');
      const imgPath = path.join(outDir, `qr_${order._id}.png`);
      fs.writeFileSync(imgPath, base64Data, 'base64');

      // center QR
      const x = (doc.page.width - 150) / 2;
      doc.image(imgPath, x, doc.y, { fit: [150, 150] });
      doc.moveDown(10);
      doc.fontSize(10).text('Warunki wejścia i informacje: ', { underline: true });
      doc.text('1) Zabierz ze sobą wydrukowany bilet lub pokaż QR w aplikacji.\n2) Bilet jednorazowy.\n3) Inne zasady...', { align: 'left' });

      doc.end();

      stream.on('finish', () => {
        try { fs.unlinkSync(imgPath); } catch(e){/*ignore*/}
        resolve(filepath);
      });
    } catch (err) {
      reject(err);
    }
  });
};
