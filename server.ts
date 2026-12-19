import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import fs from "node:fs";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === "production";

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is missing. Please configure it in Settings > Secrets.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

function formatGeminiError(error: unknown): { status: number; message: string } {
  const raw = error instanceof Error ? error.message : String(error);
  if (raw.includes("GEMINI_API_KEY is missing")) {
    return { status: 500, message: "AI key is not configured yet. Please check Settings > Secrets." };
  }
  if (raw.includes("API_KEY_INVALID") || raw.includes("PERMISSION_DENIED") || raw.includes("403")) {
    return {
      status: 403,
      message: "Gemini API key was rejected or lacks permission. Please verify it in Settings > Secrets.",
    };
  }
  if (raw.includes("RESOURCE_EXHAUSTED") || raw.includes("429")) {
    return {
      status: 429,
      message: "AI rate limit reached. Please wait a moment and try again.",
    };
  }
  return {
    status: 500,
    message: raw || "Unexpected error while calling Gemini AI.",
  };
}

function parseJsonSafe<T>(text: string | undefined, fallbackError: string): T {
  const trimmed = (text || "").trim();
  if (!trimmed) {
    throw new Error(fallbackError);
  }
  const cleaned = trimmed.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
  return JSON.parse(cleaned) as T;
}

const app = express();
app.use(express.json({ limit: "1mb" }));

const ALLOWED_ORIGINS = new Set(["https://localhost", "http://localhost", "capacitor://localhost"]);
app.use("/api", (req, res, next) => {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  }
  if (req.method === "OPTIONS") {
    res.status(204).end();
    return;
  }
  next();
});

app.post("/api/ai/caption", async (req, res) => {
  try {
    const {
      topic,
      format = "Reel",
      niche = "Creator / Lifestyle",
      tone = "Viral Hook",
      language = "Hinglish",
      platforms = ["instagram", "facebook", "youtube"],
    } = req.body ?? {};

    if (!topic || typeof topic !== "string" || topic.trim().length < 3) {
      res.status(400).json({ error: "Please provide a clear topic or video description." });
      return;
    }

    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: "gemini-helium",
      store: false,
      system_instruction:
        "You are an expert social media growth strategist specializing in Indian and global audiences across Instagram, Facebook, and YouTube. Write crisp, scroll-stopping hooks, authentic captions, SEO titles, and targeted hashtags tailored to each platform's algorithm. Avoid cringe emojis overload or fake hype. Match the requested language naturally (Hinglish means conversational Hindi written in English letters mixed with natural English).",
      input: `Generate platform-tailored social media copy for:
Topic / Video Idea: ${topic.trim().slice(0, 800)}
Format: ${String(format).slice(0, 40)}
Creator Niche: ${String(niche).slice(0, 120)}
Tone: ${String(tone).slice(0, 60)}
Language: ${String(language).slice(0, 40)}
Target Platforms: ${Array.isArray(platforms) ? platforms.join(", ") : "instagram, facebook, youtube"}

Make Instagram hook-first with save/share CTA and 8 focused hashtags.
Make Facebook conversation-driven with a question to spark comments and 4 clean hashtags.
Make YouTube search-friendly with a strong clickable title under 70 characters, structured description, and 8 SEO tags.`,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            hookIdeas: {
              type: "array",
              items: { type: "string" },
            },
            instagram: {
              type: "object",
              properties: {
                caption: { type: "string" },
                hashtags: { type: "array", items: { type: "string" } },
                cta: { type: "string" },
              },
              required: ["caption", "hashtags", "cta"],
            },
            facebook: {
              type: "object",
              properties: {
                caption: { type: "string" },
                hashtags: { type: "array", items: { type: "string" } },
                cta: { type: "string" },
              },
              required: ["caption", "hashtags", "cta"],
            },
            youtube: {
              type: "object",
              properties: {
                title: { type: "string" },
                description: { type: "string" },
                tags: { type: "array", items: { type: "string" } },
                cta: { type: "string" },
              },
              required: ["title", "description", "tags", "cta"],
            },
            reachTip: { type: "string" },
          },
          required: ["hookIdeas", "instagram", "facebook", "youtube", "reachTip"],
        },
      },
    });

    const data = parseJsonSafe(interaction.output_text, "Gemini returned an empty caption response.");
    res.json(data);
  } catch (error) {
    const formatted = formatGeminiError(error);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post("/api/ai/reply", async (req, res) => {
  try {
    const {
      comment,
      postContext = "",
      platform = "instagram",
      tone = "Warm & Engaging",
      language = "Hinglish",
    } = req.body ?? {};

    if (!comment || typeof comment !== "string" || comment.trim().length < 2) {
      res.status(400).json({ error: "Please paste a viewer comment to generate replies." });
      return;
    }

    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: "gemini-helium",
      store: false,
      system_instruction:
        "You help creators boost comment velocity and community trust on Instagram, Facebook, and YouTube. Craft concise, natural replies that sound genuinely human, avoid robotic spam phrasing, and encourage meaningful follow-up interaction.",
      input: `Platform: ${String(platform).slice(0, 30)}
Tone: ${String(tone).slice(0, 60)}
Language: ${String(language).slice(0, 40)}
Post Context: ${String(postContext).slice(0, 400) || "General creator post"}
Viewer Comment: ${comment.trim().slice(0, 500)}

Generate 3 distinct reply options (one warm direct answer, one short question to continue thread, one conversion/DM prompt) plus a suggested keyword trigger rule.`,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            sentiment: { type: "string", enum: ["Positive", "Question", "Lead", "Critique", "Neutral"] },
            replies: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  label: { type: "string" },
                  text: { type: "string" },
                  goal: { type: "string" },
                },
                required: ["label", "text", "goal"],
              },
            },
            suggestedKeywords: {
              type: "array",
              items: { type: "string" },
            },
          },
          required: ["sentiment", "replies", "suggestedKeywords"],
        },
      },
    });

    const data = parseJsonSafe(interaction.output_text, "Gemini returned an empty reply response.");
    res.json(data);
  } catch (error) {
    const formatted = formatGeminiError(error);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post("/api/ai/audit", async (req, res) => {
  try {
    const { channels = [], primaryGoal = "Increase reach and follower growth", language = "Hinglish" } =
      req.body ?? {};

    if (!Array.isArray(channels) || channels.length === 0) {
      res.status(400).json({ error: "Please provide at least one social media channel profile to audit." });
      return;
    }

    const sanitizedChannels = channels.slice(0, 5).map((ch) => ({
      platform: String(ch?.platform || ""),
      handle: String(ch?.handle || "").slice(0, 80),
      niche: String(ch?.niche || "").slice(0, 120),
      followers: Number(ch?.followers || 0),
      avgViews: Number(ch?.avgViews || 0),
      postsPerWeek: Number(ch?.postsPerWeek || 0),
      engagementRate: Number(ch?.engagementRate || 0),
      avgWatchRetention: Number(ch?.avgWatchRetention || 0),
      replySpeedHours: Number(ch?.replySpeedHours || 0),
      mainIssue: String(ch?.mainIssue || "").slice(0, 300),
    }));

    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: "gemini-helium",
      store: false,
      system_instruction:
        "You are a candid, data-driven social media auditor. Analyze the user's Instagram, Facebook, and YouTube metrics honestly. Pinpoint the exact bottlenecks hurting reach, retention, discoverability, and conversions. Do NOT invent fake precision scores or fluff — base every problem directly on the numbers and context supplied. Write clearly in the requested language.",
      input: `Audit these social media channels and diagnose what is going wrong plus concrete suggestions to grow reach:
Primary Goal: ${String(primaryGoal).slice(0, 200)}
Preferred Language: ${String(language).slice(0, 40)}

Channel Metrics:
${JSON.stringify(sanitizedChannels, null, 2)}

Provide:
1. executiveSummary: concise diagnosis of the biggest growth blocker across platforms
2. overallHealthLabel: one of "Needs Immediate Fix", "Solid Foundation", or "Ready to Scale"
3. problems: 4 to 6 concrete issues with platform, severity ("High Impact" | "Medium" | "Quick Win"), title, diagnosis (why it's hurting reach), and fixSteps (array of 2-3 specific action steps)
4. weeklyScheduleAdvice: best posting cadence & format mix across Instagram, Facebook, and YouTube
5. contentAngles: 3 high-performing content ideas tailored to the creator's niche to test next week`,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            executiveSummary: { type: "string" },
            overallHealthLabel: {
              type: "string",
              enum: ["Needs Immediate Fix", "Solid Foundation", "Ready to Scale"],
            },
            problems: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  platform: { type: "string", enum: ["instagram", "facebook", "youtube", "all"] },
                  severity: { type: "string", enum: ["High Impact", "Medium", "Quick Win"] },
                  title: { type: "string" },
                  diagnosis: { type: "string" },
                  fixSteps: { type: "array", items: { type: "string" } },
                },
                required: ["platform", "severity", "title", "diagnosis", "fixSteps"],
              },
            },
            weeklyScheduleAdvice: { type: "string" },
            contentAngles: {
              type: "array",
              items: { type: "string" },
            },
          },
          required: ["executiveSummary", "overallHealthLabel", "problems", "weeklyScheduleAdvice", "contentAngles"],
        },
      },
    });

    const data = parseJsonSafe(interaction.output_text, "Gemini returned an empty audit response.");
    res.json(data);
  } catch (error) {
    const formatted = formatGeminiError(error);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post("/api/ai/weekly-report", async (req, res) => {
  try {
    const {
      periodLabel = "Last 7 Days",
      totals = {},
      platformBreakdown = [],
      topPosts = [],
      language = "Hinglish",
    } = req.body ?? {};

    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: "gemini-helium",
      store: false,
      system_instruction:
        "You write crisp executive weekly social media performance reports for creators. Highlight what worked, what underperformed, and concrete next-week adjustments without jargon or hype.",
      input: `Create a weekly performance brief for ${String(periodLabel).slice(0, 60)}.
Preferred Language: ${String(language).slice(0, 40)}
Totals: ${JSON.stringify(totals)}
Platform Breakdown: ${JSON.stringify(platformBreakdown)}
Top Posts: ${JSON.stringify(topPosts)}`,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            headline: { type: "string" },
            wins: { type: "array", items: { type: "string" } },
            watchouts: { type: "array", items: { type: "string" } },
            nextWeekPlan: { type: "array", items: { type: "string" } },
          },
          required: ["headline", "wins", "watchouts", "nextWeekPlan"],
        },
      },
    });

    const data = parseJsonSafe(interaction.output_text, "Gemini returned an empty weekly report.");
    res.json(data);
  } catch (error) {
    const formatted = formatGeminiError(error);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distDir, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`ReachPulse Studio server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
