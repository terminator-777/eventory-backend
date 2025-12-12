const express = require("express");
const router = express.Router();
const User = require("../models/User");
const bcrypt = require("bcrypt");

// GET — pobranie danych użytkownika
router.get("/:id", async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("-password -__v");
    if (!user) return res.status(404).json({ message: "Użytkownik nie istnieje" });
    res.json(user);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Błąd serwera" });
  }
});

// PUT — aktualizacja danych
router.put("/:id", async (req, res) => {
  try {
    const { name, lastname, email, phone } = req.body;
    const updatedUser = await User.findByIdAndUpdate(
      req.params.id,
      { name, lastname, email, phone },
      { new: true, runValidators: true }
    ).select("-password -__v");
    if (!updatedUser) return res.status(404).json({ message: "Użytkownik nie istnieje" });
    res.json(updatedUser);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Błąd serwera" });
  }
});

// PUT — zmiana hasła
router.put("/:id/password", async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;
    const user = await User.findById(req.params.id);

    if (!user) return res.status(404).json({ message: "Użytkownik nie istnieje" });

    const match = await bcrypt.compare(oldPassword, user.password);
    if (!match) return res.status(400).json({ message: "Stare hasło jest niepoprawne" });

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    await user.save();

    res.json({ message: "Hasło zostało zmienione" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Błąd serwera" });
  }
});

// DELETE — usuń użytkownika
router.delete("/:id", async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ error: "Użytkownik nie znaleziony." });
    res.json({ message: "✅ Użytkownik został usunięty." });
  } catch (err) {
    console.error("❌ Błąd usuwania użytkownika:", err);
    res.status(500).json({ error: "Błąd serwera podczas usuwania użytkownika." });
  }
});

module.exports = router;
