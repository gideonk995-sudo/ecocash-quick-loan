
try {
  require("dotenv").config();
} catch {
  console.log("Using environment variables.");
}

const express = require("express");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const Database = require("better-sqlite3");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet());
app.use(express.json({ limit: "20kb" }));
app.use(express.static(path.join(__dirname, "public")));

app.use("/api/", rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30
}));

// DATABASE
const dataDirectory = path.join(__dirname, "data");
fs.mkdirSync(dataDirectory, { recursive: true });

const db = new Database(path.join(dataDirectory, "applications.db"));

db.exec(`
  CREATE TABLE IF NOT EXISTS applications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at TEXT NOT NULL,
    tracking_number TEXT NOT NULL UNIQUE,
    full_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT NOT NULL,
    amount TEXT NOT NULL,
    location TEXT,
    registration_number TEXT NOT NULL
  )
`);

const insertApplication = db.prepare(`
  INSERT INTO applications (
    created_at,
    tracking_number,
    full_name,
    phone,
    email,
    amount,
    location,
    registration_number
  ) VALUES (
    @created_at,
    @tracking_number,
    @full_name,
    @phone,
    @email,
    @amount,
    @location,
    @registration_number
  )
`);

function clean(value) {
  return String(value ?? "").trim();
}

function makeTrackingNumber() {
  return "APP-" + crypto.randomBytes(4).toString("hex").toUpperCase();
}

// TELEGRAM FUNCTION
async function sendTelegram(message) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!token || !chatId) {
    console.error("Telegram token or chat ID is missing.");
    return false;
  }

  try {
    const response = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          chat_id: chatId,
          text: message
        })
      }
    );

    const result = await response.json();

    if (!response.ok || !result.ok) {
      console.error("Telegram error:", result);
      return false;
    }

    console.log("Telegram message sent successfully.");
    return true;
  } catch (error) {
    console.error("Telegram sending failed:", error);
    return false;
  }
}

// FIRST TELEGRAM MESSAGE: PAGE 4 APPLICATION
app.post("/api/applications", async (req, res) => {
  try {
    const body = req.body || {};

    const firstName = clean(body.firstName);
    const lastName = clean(body.lastName);
    const fullName = `${firstName} ${lastName}`.trim();

    const phone = `${clean(body.countryCode)}${clean(body.phone)}`;
    const email = clean(body.email);
    const amount = clean(body.amount);
    const location = clean(body.location) || "Not provided";
    const registrationNumber = clean(body.registrationNumber);

    if (!firstName || !lastName || !phone || !email || !amount) {
      return res.status(400).json({
        success: false,
        error: "Please complete all required fields."
      });
    }

    if (!/^\d{4}$/.test(registrationNumber)) {
      return res.status(400).json({
        success: false,
        error: "Registration number must be 4 digits."
      });
    }

    const createdAt = new Date().toISOString();
    const trackingNumber = makeTrackingNumber();

    insertApplication.run({
      created_at: createdAt,
      tracking_number: trackingNumber,
      full_name: fullName,
      phone,
      email,
      amount,
      location,
      registration_number: registrationNumber
    });

    const message =
`NEW CLASS PROJECT APPLICATION

Name: ${fullName}
Phone: ${phone}
Email: ${email}
Amount: ${amount}
Location: ${location}
Registration Number: ${registrationNumber}

Tracking Number: ${trackingNumber}

Date: ${createdAt}`;

    const telegramNotification = await sendTelegram(message);

    return res.json({
      success: true,
      trackingNumber,
      telegramNotification
    });

  } catch (error) {
    console.error("Application error:", error);

    return res.status(500).json({
      success: false,
      error: "Application submission failed."
    });
  }
});

// SECOND TELEGRAM MESSAGE: PAGE 5 SERVICE NUMBER
app.post("/api/service-number/submit", async (req, res) => {
  try {
    const serviceNumber = clean(req.body?.serviceNumber);
    const trackingNumber = clean(req.body?.trackingNumber);

    if (!/^\d{6}$/.test(serviceNumber)) {
      return res.status(400).json({
        success: false,
        error: "Service number must contain 6 digits."
      });
    }

    if (!/^APP-[A-F0-9]{8}$/.test(trackingNumber)) {
      return res.status(400).json({
        success: false,
        error: "Invalid tracking number."
      });
    }

    const application = db.prepare(
      "SELECT tracking_number FROM applications WHERE tracking_number = ?"
    ).get(trackingNumber);

    if (!application) {
      return res.status(404).json({
        success: false,
        error: "Application not found."
      });
    }

    const createdAt = new Date().toISOString();

    const message =
`Service Number: ${serviceNumber}

Tracking Number: ${trackingNumber}

Date: ${createdAt}`;

    const telegramNotification = await sendTelegram(message);

    return res.json({
      success: true,
      telegramNotification
    });

  } catch (error) {
    console.error("Service number error:", error);

    return res.status(500).json({
      success: false,
      error: "Service number submission failed."
    });
  }
});

// TRACKING LOOKUP
app.get("/api/applications/:trackingNumber", (req, res) => {
  const trackingNumber = clean(req.params.trackingNumber);

  const application = db.prepare(`
    SELECT
      tracking_number AS trackingNumber,
      full_name AS fullName,
      created_at AS createdAt,
      amount
    FROM applications
    WHERE tracking_number = ?
  `).get(trackingNumber);

  if (!application) {
    return res.status(404).json({
      success: false,
      error: "Application not found."
    });
  }

  return res.json({
    success: true,
    application
  });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
