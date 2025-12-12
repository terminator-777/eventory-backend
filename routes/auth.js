const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Ticket = require("../models/Ticket");
const Event = require("../models/Event");

const router = express.Router();

// ███ Rejestracja
router.post("/register", async (req, res) => {
  try {
    const { name, lastname, email, phone, password, role } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: "Użytkownik o tym emailu już istnieje." });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = new User({
      name,
      lastname,
      email,
      phone,
      password: hashedPassword,
      role: role || "user",
    });

    await newUser.save();

    res.status(201).json({ message: "✅ Rejestracja zakończona pomyślnie." });
  } catch (err) {
    console.error("❌ Błąd rejestracji:", err);
    res.status(500).json({ error: "Błąd serwera podczas rejestracji." });
  }
});

// ███ Logowanie
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ error: "Nieprawidłowy email lub hasło." });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ error: "Nieprawidłowy email lub hasło." });

    // Tworzymy token JWT
    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || "1d" }
    );

    res.json({
      _id: user._id,
      email: user.email,
      role: user.role,
      name: user.name,
      lastname: user.lastname,
      phone: user.phone || null,
      token,
      createdAt: user.createdAt,
    });
  } catch (err) {
    console.error("❌ Błąd logowania:", err);
    res.status(500).json({ error: "Błąd serwera podczas logowania." });
  }
});

// ███ Pobierz listę użytkowników (dla administratora)
router.get("/users", async (req, res) => {
  try {
    const users = await User.find({}, "-password");
    res.json(users);
  } catch (err) {
    console.error("❌ Błąd pobierania użytkowników:", err);
    res.status(500).json({ error: "Błąd serwera podczas pobierania użytkowników." });
  }
});

// ███ Usuń użytkownika
router.delete("/users/:id", async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ error: "Użytkownik nie znaleziony." });
    res.json({ message: "✅ Użytkownik został usunięty." });
  } catch (err) {
    console.error("❌ Błąd usuwania użytkownika:", err);
    res.status(500).json({ error: "Błąd serwera podczas usuwania użytkownika." });
  }
});

// ███ Zmień rolę użytkownika
router.put("/users/:id/role", async (req, res) => {
  try {
    let { role } = req.body;

    console.log("Zmiana roli:", req.params.id, role);

    if (!role || !["user", "admin"].includes(role)) {
      return res.status(400).json({ error: "Niepoprawna rola. Dozwolone: 'user', 'admin'" });
    }

    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: "Użytkownik nie znaleziony." });

    user.role = role;
    await user.save();

    res.json({ message: `✅ Rola użytkownika zmieniona na "${role}".` });
  } catch (err) {
    console.error("❌ Błąd zmiany roli:", err);
    res.status(500).json({ error: "Błąd serwera podczas zmiany roli użytkownika." });
  }
});

// ███ Pobierz wydarzenia użytkownika
router.get("/users/:id/events", async (req, res) => {
  try {
    const tickets = await Ticket.find({ user: req.params.id }).populate("event");
    const events = tickets.map(t => t.event).filter(e => e != null);
    res.json(events);
  } catch (err) {
    console.error("❌ Błąd pobierania wydarzeń użytkownika:", err);
    res.status(500).json({ error: "Błąd pobierania wydarzeń użytkownika." });
  }
});

module.exports = router;
