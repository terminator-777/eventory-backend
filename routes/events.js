const express = require("express");
const Event = require("../models/Event");
const User = require("../models/User"); 
const router = express.Router();

// 🔹 Pobierz wszystkie wydarzenia z populacją organizatora
router.get("/", async (req, res) => {
  try {
    const events = await Event.find()
      .populate("organizer", "name lastname email")
      .lean(); // zwraca zwykłe obiekty JS, co ułatwia frontendowi
    res.json(events);
  } catch (err) {
    console.error("❌ Błąd pobierania wydarzeń:", err);
    res.status(500).json({ error: "Błąd serwera podczas pobierania wydarzeń." });
  }
});

// 🔹 Dodaj nowe wydarzenie
router.post("/", async (req, res) => {
  try {
    const { title, description, date, time, location, price, availableTickets, organizer } = req.body;
    const newEvent = new Event({ title, description, date, time, location, price, availableTickets, organizer });
    await newEvent.save();
    res.status(201).json(newEvent);
  } catch (err) {
    console.error("❌ Błąd dodawania wydarzenia:", err);
    res.status(500).json({ error: "Błąd serwera podczas dodawania wydarzenia." });
  }
});

// 🔹 Aktualizuj wydarzenie
router.put("/:id", async (req, res) => {
  try {
    const { title, description, date, time, location, price, availableTickets } = req.body;
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ error: "Wydarzenie nie znalezione." });

    event.title = title;
    event.description = description;
    event.date = date;
    event.time = time;
    event.location = location;
    event.price = price;
    event.availableTickets = availableTickets;

    await event.save();
    res.json(event);
  } catch (err) {
    console.error("❌ Błąd aktualizacji wydarzenia:", err);
    res.status(500).json({ error: "Błąd serwera podczas aktualizacji wydarzenia." });
  }
});

// 🔹 Usuń wydarzenie
router.delete("/:id", async (req, res) => {
  try {
    const event = await Event.findByIdAndDelete(req.params.id);
    if (!event) return res.status(404).json({ error: "Wydarzenie nie znalezione." });
    res.json({ message: "✅ Wydarzenie zostało usunięte." });
  } catch (err) {
    console.error("❌ Błąd usuwania wydarzenia:", err);
    res.status(500).json({ error: "Błąd serwera podczas usuwania wydarzenia." });
  }
});

// 🔹 Zapisz użytkownika na wydarzenie
router.post("/:id/join", async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ error: "Wydarzenie nie znalezione." });

    if (!event.attendees) event.attendees = [];
    if (!event.attendees.includes(req.body.userId)) {
      event.attendees.push(req.body.userId);
      await event.save();
    }

    res.json({ message: "✅ Zapisano na wydarzenie." });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Błąd serwera przy zapisie na wydarzenie." });
  }
});

// 🔹 Usuń użytkownika z wydarzenia
router.post("/:id/leave", async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ error: "Wydarzenie nie znalezione." });

    if (event.attendees) {
      event.attendees = event.attendees.filter((id) => id.toString() !== req.body.userId);
      await event.save();
    }

    res.json({ message: "✅ Wypisano z wydarzenia." });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Błąd serwera przy wypisie z wydarzenia." });
  }
});

module.exports = router;
