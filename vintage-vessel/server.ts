import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json());

// Lazy-initialization of Gemini API client to prevent startup failure if key is missing
let aiInstance: GoogleGenAI | null = null;
let isApiDenied = false; // Persistent memory for fast fallback on permission denied
let retryAfter = 0; // Throttle timestamp for quota failures

function getAI(): GoogleGenAI {
  if (!aiInstance) {
    const key = process.env.GEMINI_API_KEY;
    if (!key || key.trim() === "") {
      throw new Error("GEMINI_API_KEY environment variable is required");
    }
    aiInstance = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiInstance;
}

// API Routes
app.post("/api/verdict", async (req, res) => {
  const { hotelName, specialties, signatureDish, currentTime } = req.body;
  if (!hotelName) {
    return res.status(400).json({ error: "hotelName is required." });
  }

  // Define fallback generation helper
  const getDynamicFallback = () => {
    const dish = signatureDish || (specialties && specialties[0]) || "trademark recipe";
    return `Listen to your elders – pull up a stool and don't bother with the menu. Just tell them you want the ${dish}. It's a taste of old Mysuru you won't forget.`;
  };

  // Define pristine historical secrets in a standard grandfatherly voice
  // We use a more flexible matching system now
  const fallbacks: { [key: string]: string } = {
    "gtr": "It is dosa time! Grab a brass glass of coffee and pair it with their golden Ghee Masala Dosa before the crowd swells.",
    "mylari": "Nab a hot wooden stool, ignore the menu, and tell them 'ghee sagu dosa kodi'. Savor that fluffy goodness with eyes closed.",
    "hanumanthu": "Sit close to the copper pots! Sip the legendary firewood-cooked Pulav infused with pure short-grain spices.",
    "rrr": "Request the piping hot Andhra Mutton Biryani on a fresh banana leaf. It’s a spicy legacy that demands your full attention.",
    "guru": "This is Maharaja Krishnaraja Wadiyar's legacy. Grab the original melt-in-mouth golden Mysore Pak and nothing else.",
    "indra": "Sit in the vintage wood-paneled room and order the piping hot Ghee Rave Vada and a half filter coffee.",
    "gudu": "Arrive early! Order the fiery home-style Keema Ball Curry paired with a steaming hot ball of wholesome Ragi Mudde.",
    "mahesh": "Order the hot signature open masala dosa and round off your pilgrimage with their warm, saffron-infused Ghee Badam Halwa.",
    "dasprakash": "It is oota time! Get the traditional royal feast on a clean banana leaf, served with sweet obbattu.",
    "anima": "A spiritual retreat. Indulge in the pristine Sattvik meal with a rich payload of ghee and traditional items.",
    "sapa": "A modern twist in the old city. Their sourdough is the best north of the palace—try the fermented crust with local preserves.",
    "mahalakshmi": "A treasure chest of sweets. Their Mysore Pak is legendary, but don't ignore the Laddu—it's pure ghee magic."
  };

  const findFallback = (name: string) => {
    const lowerName = name.toLowerCase();
    for (const [key, verdict] of Object.entries(fallbacks)) {
      if (lowerName.includes(key)) return verdict;
    }
    return null;
  };

  const matchedFallback = findFallback(hotelName) || getDynamicFallback();

  // Fast-fail if quota was recently exceeded or access denied
  if (isApiDenied || Date.now() < retryAfter || !process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY.trim() === "") {
    return res.json({
      verdict: matchedFallback,
      source: "archive",
      isFallback: true
    });
  }

  try {
    // Attempt to invoke Gemini
    const ai = getAI();
    const systemInstruction = 
      "You are an expert Mysuru Food Historian. Given the user's current time, hotel name, and their signature specialties, " +
      "write a single-sentence grandfatherly 'Insider Secret' for this hotel. Focus on what to order " +
      "specifically based on the current time and his favorite local dishes: " + (specialties?.join(', ') || signatureDish || "the local specialty") + ". " +
      "Sound like a warm, wise grandfather. Sprinkle exactly one Kannada term like 'Benne Dosa', 'Pulav', 'Oota', 'Mutton Fry', 'Sagu', 'Tiffin', or 'Ragi Mudde'. Compact (under 25 words).";

    const contents = `Hotel Name: ${hotelName}\nSpecialties: ${specialties?.join(', ')}\nUser Current Time: ${currentTime || "8:30 AM"}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents,
      config: {
        systemInstruction,
        temperature: 0.85,
      }
    });

    const text = response.text || "";
    if (!text.trim() || text.includes("error") || text.includes("PERMISSION_DENIED")) {
      throw new Error("Invalid output received from model");
    }

    return res.json({ 
      verdict: text.trim(),
      source: "live",
      isFallback: false
    });
  } catch (error: any) {
    const errorMsg = error?.message || "";
    const isPermissionDenied = errorMsg.includes("403") || errorMsg.includes("access") || errorMsg.includes("denied") || errorMsg.includes("PERMISSION_DENIED");
    const isQuotaExceeded = errorMsg.includes("429") || errorMsg.includes("quota") || errorMsg.includes("RESOURCE_EXHAUSTED");
    
    if (isPermissionDenied) {
      console.log("Gemini API access denied (403). Switching to archival mode.");
      isApiDenied = true; 
    } else if (isQuotaExceeded) {
      console.log("Gemini API quota exceeded (Resource Exhausted). Waiting for reset.");
      retryAfter = Date.now() + 60000; // 60s cooldown
    } else {
      console.log("Gemini API error (Handled):", errorMsg.length > 50 ? errorMsg.substring(0, 50) + "..." : errorMsg);
    }

    return res.json({ 
      verdict: matchedFallback,
      source: "archive",
      isFallback: true 
    });
  }
});

// App Health Check
app.get("/api/health", (req, res) => {
  res.json({ status: "alive" });
});

async function startServer() {
  const PORT = 3000;

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on port ${PORT}`);
  });
}

startServer();
