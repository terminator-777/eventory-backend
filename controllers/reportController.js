// controllers/reportController.js
const puppeteer = require("puppeteer");
const Event = require("../models/Event");
const User = require("../models/User");

// ==========================
// GENEROWANIE RAPORTU PDF DLA ADMINA
// ==========================
const generateAdminReport = async (req, res) => {
  try {
    const { reportType, filterDate, eventId } = req.body;

    let events = [];
    let users = [];

    // Pobieranie wydarzeń
    if (reportType === "singleEvent" && eventId) {
      const ev = await Event.findById(eventId).populate("attendees").lean();
      if (!ev) return res.status(404).json({ error: "Wydarzenie nie znalezione" });
      events = [ev];
    } else if (reportType === "allEvents" || reportType === "upcoming") {
      const query = {};
      if (filterDate) {
        const d1 = new Date(filterDate); d1.setHours(0, 0, 0, 0);
        const d2 = new Date(filterDate); d2.setHours(23, 59, 59, 999);
        query.date = { $gte: d1, $lte: d2 };
      }
      if (reportType === "upcoming") {
        query.date = { $gte: new Date() };
      }
      events = await Event.find(query).sort({ date: 1 }).populate("attendees").lean();
    }

    // Pobieranie użytkowników
    if (reportType === "users") {
      users = await User.find({}).sort({ name: 1 }).lean();
    }

    // Tworzenie HTML do PDF
    let html = `
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; }
            h1 { text-align: center; }
            h2 { margin-top: 30px; color: #333; }
            table { width: 100%; border-collapse: collapse; margin-top: 10px; }
            th, td { border: 1px solid #ccc; padding: 8px; text-align: left; }
            th { background: #f0f0f0; }
            .section { margin-bottom: 40px; }
          </style>
        </head>
        <body>
          <h1>📊 Raport administratora</h1>
    `;

    // Raport wydarzeń
    if (events.length > 0) {
      html += `<div class="section"><h2>Wydarzenia</h2>`;
      events.forEach((ev, idx) => {
        const remaining = Math.max(0, ev.availableTickets - ev.soldTickets);
        html += `
          <h3>${idx + 1}. ${ev.title}</h3>
          <p><strong>Opis:</strong> ${ev.description || "brak"}</p>
          <p><strong>Lokalizacja:</strong> ${ev.location}</p>
          <p><strong>Data:</strong> ${new Date(ev.date).toLocaleDateString()} ${ev.time}</p>
          <p><strong>Bilety:</strong> dostępne ${ev.availableTickets}, sprzedane ${ev.soldTickets}, wolne ${remaining}</p>
        `;
      });
      html += `</div>`;
    }

    // Raport użytkowników
    if (users.length > 0) {
      html += `<div class="section"><h2>Zarejestrowani użytkownicy</h2>
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Imię</th>
              <th>Nazwisko</th>
              <th>Email</th>
              <th>Telefon</th>
              <th>Rola</th>
            </tr>
          </thead>
          <tbody>
      `;
      users.forEach((u, idx) => {
        html += `
          <tr>
            <td>${idx + 1}</td>
            <td>${u.name}</td>
            <td>${u.lastname}</td>
            <td>${u.email}</td>
            <td>${u.phone || "-"}</td>
            <td>${u.role}</td>
          </tr>
        `;
      });
      html += `</tbody></table></div>`;
    }

    html += `</body></html>`;

    // Generowanie PDF za pomocą Puppeteer
    const browser = await puppeteer.launch({ args: ['--no-sandbox', '--disable-setuid-sandbox'] });
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "networkidle0" });
    const pdfBuffer = await page.pdf({ format: "A4", printBackground: true, margin: { top: 20, bottom: 20 } });
    await browser.close();

    res.set({
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="raport.pdf"`,
    });
    res.send(pdfBuffer);

  } catch (err) {
    console.error("Błąd generowania raportu:", err);
    res.status(500).json({ error: "Nie udało się wygenerować raportu" });
  }
};

module.exports = { generateAdminReport };
