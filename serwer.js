const express = require("express");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const cors = require("cors");

// ███ 1. ŁADOWANIE ENV
dotenv.config();

// ███ 2. INICJALIZACJA APLIKACJI
const app = express();

// ███ 3. CORS
const allowedOrigins = [
  "http://localhost:3000", // frontend lokalny
  "http://eventory.com.pl"  // produkcja
];

app.use(cors({
  origin: function(origin, callback){
    // pozwól żądaniom bez origin (np. curl, Postman)
    if(!origin) return callback(null, true);
    if(allowedOrigins.indexOf(origin) === -1){
      const msg = 'The CORS policy for this site does not allow access from the specified Origin.';
      return callback(new Error(msg), false);
    }
    return callback(null, true);
  },
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  credentials: true
}));

// ███ 4. Import tras
const authRoutes = require("./routes/auth");
const eventRoutes = require("./routes/events");
const userRoutes = require("./routes/user");
const reportRoutes = require("./routes/reportRoutes");
const paymentsStripeRouter = require("./routes/payments.stripe");

// ███ 5. Middleware JSON
app.use(express.json());

// ███ 6. Trasy API
app.use("/api/auth", authRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/users", userRoutes);
app.use("/api/report", reportRoutes);
app.use("/api/payments", paymentsStripeRouter);

// ███ 7. Endpoint testowy
app.get("/api/ping", (req, res) => {
  res.json({ status: "ok", message: "Backend działa!" });
});

// ███ 8. Połączenie z MongoDB
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("✅ Połączono z MongoDB Atlas");

    const PORT = process.env.PORT || 5001;
    app.listen(PORT, () =>
      console.log(`🚀 Serwer działa na porcie ${PORT}`)
    );
  })
  .catch((err) => {
    console.error("❌ Błąd połączenia z MongoDB:", err);
    process.exit(1); // zatrzymaj serwer jeśli nie ma bazy
  });

// ███ 9. Obsługa błędnych endpointów — **na samym końcu**
app.use((req, res) => {
  res.status(404).json({ error: "Nie znaleziono żądanej ścieżki" });
});
