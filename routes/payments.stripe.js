// routes/payments.stripe.js
const express = require('express');
const router = express.Router();
const Stripe = require('stripe');
const stripe = Stripe(process.env.STRIPE_SECRET_KEY);
const Order = require('../models/Order');
const generateTicket = require('../utils/generateTicket');
const sendMailWithAttachment = require('../utils/sendMailWithAttachment');
const bodyParser = require('body-parser');

// ==============================
// CREATE CHECKOUT SESSION
// ==============================
router.post('/create-checkout-session', async (req, res) => {
  try {
    const { items = [], amount, currency = 'PLN', email, orderId } = req.body;
    const amountInt = Math.max(Math.round(amount), 200); // min 2 PLN w groszach

    // Tworzenie zamówienia w bazie
    const order = await Order.create({
      _id: orderId,
      items,
      amount: amountInt,
      currency,
      email,
      status: 'pending'
    });

    // Tworzenie sesji Stripe Checkout
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'payment',
      line_items: items.map(it => ({
        price_data: {
          currency: (currency || 'PLN').toLowerCase(),
          product_data: { name: it.name || 'Bilet' },
          unit_amount: it.unit_amount || Math.round(it.price || amountInt)
        },
        quantity: it.quantity || 1
      })),
      customer_email: email,
      metadata: { orderId: String(order._id) },
      success_url: process.env.STRIPE_SUCCESS_URL,
      cancel_url: process.env.STRIPE_CANCEL_URL
    });

    // Zapis sesji w zamówieniu
    order.stripe = { sessionId: session.id, raw: session };
    await order.save();

    res.json({ ok: true, sessionId: session.id, url: session.url || null });
  } catch (err) {
    console.error('create-checkout-session error', err);
    res.status(500).json({ ok: false, message: 'Błąd tworzenia sesji' });
  }
});

// ==============================
// WEBHOOK STRIPE (raw body!)
// ==============================
router.post('/webhook', bodyParser.raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature'];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
  } catch (err) {
    console.error('⚠️  Webhook signature verification failed.', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;

    try {
      const orderId = session.metadata?.orderId;
      let order = orderId ? await Order.findById(orderId) : await Order.findOne({ 'stripe.sessionId': session.id });
      if (!order) return res.status(200).send();

      order.status = 'paid';
      order.stripe.paymentIntentId = session.payment_intent || null;
      await order.save();

      // Generowanie biletu i wysyłka maila
      const ticketPath = await generateTicket(order);
      await sendMailWithAttachment(
        order.email,
        `Twój bilet — zamówienie ${order._id}`,
        'W załączeniu bilet.',
        ticketPath
      );

      return res.status(200).send({ received: true });
    } catch (err) {
      console.error('Error handling checkout.session.completed', err);
      return res.status(500).send();
    }
  }

  res.status(200).send({ received: true });
});

// ==============================
// GET SESSION STATUS
// ==============================
router.get('/session-status', async (req, res) => {
  const { sessionId } = req.query;
  if (!sessionId) return res.json({ ok: false, message: 'Brak sessionId' });

  try {
    const order = await Order.findOne({ 'stripe.sessionId': sessionId });
    if (!order) return res.json({ ok: false, message: 'Nie znaleziono zamówienia' });

    const paid = order.status === 'paid';
    let ticketUrl = null;
    if (paid) {
      ticketUrl = `/tickets/${order._id}.pdf`; // przykładowa ścieżka do biletu
    }

    res.json({ ok: true, status: paid ? 'paid' : 'pending', ticketUrl });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, message: 'Błąd serwera' });
  }
});

module.exports = router;
