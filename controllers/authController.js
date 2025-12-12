const User = require("../models/User");
const bcrypt = require("bcrypt");

const registerUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Walidacja
    if (!email || !password) {
      return res.status(400).json({ error: "Email i hasło są wymagane" });
    }

    // Sprawdź, czy użytkownik już istnieje
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ error: "Użytkownik już istnieje" });
    }

    // Hashuj hasło
    const hashedPassword = await bcrypt.hash(password, 10);

    // Zapisz użytkownika
    const newUser = new User({
      email,
      password: hashedPassword,
    });

    await newUser.save();

    res.status(201).json({ message: "Użytkownik zarejestrowany" });
  } catch (err) {
    console.error("Błąd rejestracji:", err);
    res.status(500).json({ error: "Błąd serwera" });
  }
};

const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ error: "Nieprawidłowy email lub hasło" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ error: "Nieprawidłowy email lub hasło" });
    }

    // Usuń hasło przed wysłaniem, ale zachowaj numer telefonu
    const userData = {
      email: user.email,
      role: user.role,
      name: user.name,
      lastname: user.lastname,
      phone: user.phone || "",
    };

    res.status(200).json({
      message: "Zalogowano pomyślnie",
      user: userData,
    });
  } catch (err) {
    console.error("Błąd logowania:", err);
    res.status(500).json({ error: "Błąd serwera" });
  }
};




module.exports = { registerUser, loginUser };
