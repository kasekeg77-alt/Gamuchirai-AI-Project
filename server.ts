import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("agro_expert.db");

// Initialize Knowledge Base
db.exec(`
  CREATE TABLE IF NOT EXISTS crops (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE,
    min_ph REAL,
    max_ph REAL,
    min_temp REAL,
    max_temp REAL,
    min_rainfall REAL,
    max_rainfall REAL,
    soil_types TEXT, -- Comma separated
    water_need_per_day REAL -- Liters per sqm
  );

  CREATE TABLE IF NOT EXISTS user_feedback (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    crop_name TEXT,
    soil_type TEXT,
    ph REAL,
    rating INTEGER, -- 1 to 5
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS irrigation_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    crop_name TEXT,
    moisture_level REAL,
    action TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// Seed data if empty
const cropCount = db.prepare("SELECT COUNT(*) as count FROM crops").get() as { count: number };
if (cropCount.count === 0) {
  const insertCrop = db.prepare(`
    INSERT INTO crops (name, min_ph, max_ph, min_temp, max_temp, min_rainfall, max_rainfall, soil_types, water_need_per_day)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const seedCrops = [
    ["Rice", 5.5, 7.0, 20, 35, 1000, 2500, "Clay,Loamy", 10],
    ["Wheat", 6.0, 7.5, 10, 25, 450, 650, "Loamy,Clay", 4],
    ["Maize", 5.8, 7.0, 18, 30, 500, 800, "Loamy,Sandy", 6],
    ["Cotton", 5.5, 8.5, 21, 37, 500, 1000, "Sandy,Loamy", 5],
    ["Sugarcane", 6.0, 7.5, 20, 32, 1500, 2500, "Clay,Loamy", 12],
    ["Tomato", 6.0, 6.8, 18, 27, 400, 600, "Sandy,Loamy", 3],
    ["Potato", 5.0, 6.5, 15, 20, 500, 700, "Sandy,Loamy", 4]
  ];

  for (const crop of seedCrops) {
    insertCrop.run(...crop);
  }
}

async function startServer() {
  const app = express();
  app.use(express.json());

  // Expert System: Crop Recommendation
  app.post("/api/recommend-crop", (req, res) => {
    const { soil_type, ph, temp, rainfall } = req.body;

    const crops = db.prepare("SELECT * FROM crops").all() as any[];
    
    const recommendations = crops.map(crop => {
      let score = 0;
      let reasons = [];

      // Rule-based scoring
      if (crop.soil_types.includes(soil_type)) {
        score += 40;
      } else {
        reasons.push(`Soil type mismatch (${soil_type} vs ${crop.soil_types})`);
      }

      if (ph >= crop.min_ph && ph <= crop.max_ph) {
        score += 20;
      } else {
        reasons.push(`pH out of range (${ph} vs ${crop.min_ph}-${crop.max_ph})`);
      }

      if (temp >= crop.min_temp && temp <= crop.max_temp) {
        score += 20;
      } else {
        reasons.push(`Temperature out of range (${temp}°C vs ${crop.min_temp}-${crop.max_temp}°C)`);
      }

      if (rainfall >= crop.min_rainfall && rainfall <= crop.max_rainfall) {
        score += 20;
      } else {
        reasons.push(`Rainfall out of range (${rainfall}mm vs ${crop.min_rainfall}-${crop.max_rainfall}mm)`);
      }

      // Adaptive Learning: Adjust score based on feedback
      const feedback = db.prepare("SELECT AVG(rating) as avg_rating FROM user_feedback WHERE crop_name = ?").get(crop.name) as { avg_rating: number | null };
      if (feedback.avg_rating) {
        score += (feedback.avg_rating - 3) * 5; // Boost if rating > 3, penalize if < 3
      }

      return {
        name: crop.name,
        score: Math.max(0, Math.min(100, score)),
        reasons: reasons.length > 0 ? reasons : ["Perfect match!"],
        water_need: crop.water_need_per_day
      };
    });

    // Sort by score and return top 3
    const topCrops = recommendations.sort((a, b) => b.score - a.score).slice(0, 3);
    res.json(topCrops);
  });

  // Expert System: Irrigation Advisory
  app.post("/api/irrigation-advice", (req, res) => {
    const { crop_name, moisture_level, weather_forecast } = req.body;
    
    const crop = db.prepare("SELECT * FROM crops WHERE name = ?").get(crop_name) as any;
    if (!crop) return res.status(404).json({ error: "Crop not found" });

    let advice = "";
    let action = "None";
    let confidence = 90;

    // Heuristic reasoning for irrigation
    if (moisture_level < 30) {
      if (weather_forecast === "Rainy") {
        advice = "Soil is dry, but rain is expected. Delay irrigation by 12 hours.";
        action = "Delay";
        confidence = 75; // Uncertainty due to weather forecast
      } else {
        advice = `Soil is very dry (${moisture_level}%). Immediate irrigation required: ${crop.water_need_per_day}L/sqm.`;
        action = "Irrigate";
      }
    } else if (moisture_level < 60) {
      if (weather_forecast === "Sunny" || weather_forecast === "Hot") {
        advice = "Moisture is moderate. High evaporation expected. Light irrigation recommended.";
        action = "Light Irrigation";
      } else {
        advice = "Moisture is sufficient for now. Monitor in 24 hours.";
        action = "Monitor";
      }
    } else {
      advice = "Soil moisture is optimal. No irrigation needed.";
      action = "None";
    }

    db.prepare("INSERT INTO irrigation_logs (crop_name, moisture_level, action) VALUES (?, ?, ?)").run(crop_name, moisture_level, action);

    res.json({ advice, action, confidence });
  });

  // Learning: Feedback endpoint
  app.post("/api/feedback", (req, res) => {
    const { crop_name, soil_type, ph, rating } = req.body;
    db.prepare("INSERT INTO user_feedback (crop_name, soil_type, ph, rating) VALUES (?, ?, ?, ?)").run(crop_name, soil_type, ph, rating);
    res.json({ success: true });
  });

  // Analytics: Get feedback trends
  app.get("/api/analytics/feedback", (req, res) => {
    const trends = db.prepare(`
      SELECT crop_name, AVG(rating) as avg_rating, COUNT(*) as count 
      FROM user_feedback 
      GROUP BY crop_name
    `).all();
    res.json(trends);
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  const PORT = 3000;
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`AgroExpert Server running on http://localhost:${PORT}`);
  });
}

startServer();
