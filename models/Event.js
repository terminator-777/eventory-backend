const mongoose = require("mongoose");

const eventSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String },
  // DATA + GODZINA WYDARZENIA
  date: { type: Date, required: true },        // YYYY-MM-DD
  time: { type: String, required: true },       // "HH:mm"
  // LOKALIZACJA
  location: { type: String, required: true },
  // BILETY
  price: { type: Number, required: true, min: 0 },             // cena biletu
  availableTickets: { type: Number, required: true, min: 1 },  // pula
  soldTickets: { type: Number, default: 0, min: 0 },           // ile sprzedano
  // ORGANIZATOR + UCZESTNICY
  organizer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  attendees: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("Event", eventSchema);
