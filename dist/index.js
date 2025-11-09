// server/index.ts
import express2 from "express";

// server/routes.ts
import { createServer } from "http";

// server/storage.ts
import { randomUUID } from "crypto";
var MemStorage = class {
  projects;
  stories;
  constructor() {
    this.projects = /* @__PURE__ */ new Map();
    this.stories = /* @__PURE__ */ new Map();
  }
  async createProject(insertProject) {
    const id = randomUUID();
    const project = {
      id,
      title: insertProject.title,
      genre: insertProject.genre ?? null,
      tone: insertProject.tone ?? null,
      format: insertProject.format ?? null,
      plot: insertProject.plot ?? null,
      characters: insertProject.characters ?? null,
      createdAt: /* @__PURE__ */ new Date()
    };
    this.projects.set(id, project);
    return project;
  }
  async getProject(id) {
    return this.projects.get(id);
  }
  async getAllProjects() {
    return Array.from(this.projects.values()).sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
    );
  }
  async updateProject(id, updates) {
    const project = this.projects.get(id);
    if (!project) return void 0;
    const updated = { ...project, ...updates };
    this.projects.set(id, updated);
    return updated;
  }
  async deleteProject(id) {
    const deleted = this.projects.delete(id);
    if (deleted) {
      Array.from(this.stories.values()).filter((s) => s.projectId === id).forEach((s) => this.stories.delete(s.id));
    }
    return deleted;
  }
  async createStory(insertStory) {
    const id = randomUUID();
    const story = {
      id,
      projectId: insertStory.projectId,
      title: insertStory.title ?? null,
      content: insertStory.content,
      wordCount: insertStory.wordCount,
      version: insertStory.version ?? 1,
      language: insertStory.language ?? null,
      authorName: insertStory.authorName ?? null,
      createdAt: /* @__PURE__ */ new Date()
    };
    this.stories.set(id, story);
    return story;
  }
  async getStory(id) {
    return this.stories.get(id);
  }
  async getStoriesByProject(projectId) {
    return Array.from(this.stories.values()).filter((s) => s.projectId === projectId).sort((a, b) => b.version - a.version);
  }
  async getLatestStoryForProject(projectId) {
    const stories2 = await this.getStoriesByProject(projectId);
    return stories2[0];
  }
};
var storage = new MemStorage();

// server/openai-service.ts
import OpenAI from "openai";
var openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});
function buildPrompt(request) {
  const formatInstructions = {
    "Short Story": "Write this as a narrative short story with descriptive prose. Must have a clear beginning, middle, and conclusive ending that resolves the story.",
    "Screenplay": "Write this as a screenplay with scene descriptions, character names, and dialogue in proper screenplay format. Must end with a final scene that provides closure - include FADE OUT or THE END.",
    "Dialogue": "Write this as pure dialogue between characters with minimal stage directions. The conversation must reach a natural conclusion - do not stop mid-conversation.",
    "Character Profile": "Write detailed character profiles including background, personality, motivations, and relationships. Must conclude with a summary or final thoughts about the character's role in the story."
  };
  const endingInstructions = {
    "Short Story": "End with a clear resolution that ties up the main plot threads.",
    "Screenplay": "End with FADE OUT or THE END after the final scene concludes.",
    "Dialogue": "End with a natural conclusion to the conversation - final words that feel like closure.",
    "Character Profile": "End with concluding remarks about the character's significance or future potential."
  };
  const lengthGuidance = `Write EXACTLY ${request.length} words (\xB150 words).`;
  const formatGuide = formatInstructions[request.format] || "Write this as a creative narrative.";
  const endingGuide = endingInstructions[request.format] || "End with a satisfying conclusion.";
  const languageInstruction = request.language !== "English" ? `
IMPORTANT: Write the entire story in ${request.language}.` : "";
  let prompt = `You are a creative writing assistant. Generate a ${request.genre.toLowerCase()} story with a ${request.tone.toLowerCase()} tone.

`;
  prompt += `Author: ${request.authorName}
`;
  prompt += `${formatGuide}
`;
  prompt += `${lengthGuidance}${languageInstruction}

`;
  prompt += `Plot: ${request.plot}
`;
  if (request.characters) {
    prompt += `Characters: ${request.characters}
`;
  }
  prompt += `
First, create a DRAMATIC, POWERFUL, and COMPELLING TITLE that captures the essence and emotional intensity of this story. Make it memorable, evocative, and impactful. Start with "TITLE: " on its own line.`;
  prompt += `
Then write a blank line, followed by the story content.`;
  prompt += `
CRITICAL FORMATTING RULES:`;
  prompt += `
- Do NOT use asterisks (*) for emphasis. Use regular text only.`;
  prompt += `
- Write in plain, clean prose without markdown or special formatting.`;
  prompt += `
- NEVER end abruptly or mid-scene. ${endingGuide}`;
  prompt += `
- Plan your pacing to ensure you complete the full narrative arc within the word count.`;
  prompt += `
- The last paragraph/section MUST provide closure and resolution.`;
  prompt += `
Create an engaging, well-structured story that brings this concept to life. Include vivid descriptions, compelling dialogue, and strong character development. Remember: COMPLETE ENDINGS ARE MANDATORY.`;
  return prompt;
}
async function generateStory(request) {
  const prompt = buildPrompt(request);
  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: "You are a talented creative writer who crafts COMPLETE stories with satisfying endings. CRITICAL: Never end stories abruptly or mid-scene. Every story, screenplay, dialogue, or character profile you write MUST have a proper conclusion. For screenplays, always end with FADE OUT or THE END. For dialogue, end conversations naturally. For stories, provide resolution. For character profiles, conclude with final thoughts. You never use asterisks or markdown formatting. Your writing is vivid, emotionally resonant, and professionally polished."
      },
      {
        role: "user",
        content: prompt
      }
    ],
    temperature: 0.8,
    max_tokens: Math.min(Math.ceil(request.length * 1.5), 4e3)
  });
  const rawContent = completion.choices[0]?.message?.content || "";
  return removeAsterisks(rawContent);
}
async function* generateStoryStream(request) {
  const prompt = buildPrompt(request);
  const stream = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: "You are a talented creative writer who crafts COMPLETE stories with satisfying endings. CRITICAL: Never end stories abruptly or mid-scene. Every story, screenplay, dialogue, or character profile you write MUST have a proper conclusion. For screenplays, always end with FADE OUT or THE END. For dialogue, end conversations naturally. For stories, provide resolution. For character profiles, conclude with final thoughts. You never use asterisks or markdown formatting. Your writing is vivid, emotionally resonant, and professionally polished."
      },
      {
        role: "user",
        content: prompt
      }
    ],
    temperature: 0.8,
    max_tokens: Math.min(Math.ceil(request.length * 1.5), 4e3),
    stream: true
  });
  for await (const chunk of stream) {
    const content = chunk.choices[0]?.delta?.content || "";
    if (content) {
      yield removeAsterisks(content);
    }
  }
}
function countWords(text2) {
  return text2.trim().split(/\s+/).filter((word) => word.length > 0).length;
}
function removeAsterisks(text2) {
  return text2.replace(/\*+/g, "");
}
function extractTitle(text2) {
  const cleanText = removeAsterisks(text2);
  const lines = cleanText.trim().split("\n");
  const firstLine = lines[0] || "";
  if (firstLine.startsWith("TITLE:")) {
    const title = firstLine.replace("TITLE:", "").trim();
    const content = lines.slice(1).join("\n").trim();
    return { title, content };
  }
  return {
    title: "Untitled Story",
    content: cleanText
  };
}

// shared/schema.ts
import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
var projects = pgTable("projects", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  genre: text("genre"),
  tone: text("tone"),
  format: text("format"),
  plot: text("plot"),
  characters: text("characters"),
  createdAt: timestamp("created_at").defaultNow().notNull()
});
var stories = pgTable("stories", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  projectId: varchar("project_id").notNull(),
  title: text("title"),
  content: text("content").notNull(),
  wordCount: integer("word_count").notNull(),
  version: integer("version").notNull().default(1),
  language: text("language"),
  authorName: text("author_name"),
  createdAt: timestamp("created_at").defaultNow().notNull()
});
var insertProjectSchema = createInsertSchema(projects).omit({
  id: true,
  createdAt: true
});
var insertStorySchema = createInsertSchema(stories).omit({
  id: true,
  createdAt: true
});
var generateStorySchema = z.object({
  genre: z.string().min(1, "Genre is required"),
  tone: z.string().min(1, "Tone is required"),
  format: z.string().min(1, "Format is required"),
  length: z.number().min(200).max(5e3),
  plot: z.string().min(10, "Plot description is required"),
  characters: z.string().optional(),
  language: z.string().min(1, "Language is required"),
  authorName: z.string().min(1, "Author name is required"),
  projectId: z.string().optional()
});

// server/routes.ts
async function registerRoutes(app2) {
  app2.get("/api/projects", async (req, res) => {
    try {
      const projects2 = await storage.getAllProjects();
      res.json(projects2);
    } catch (error) {
      console.error("Error fetching projects:", error);
      res.status(500).json({ error: "Failed to fetch projects" });
    }
  });
  app2.get("/api/projects/:id", async (req, res) => {
    try {
      const project = await storage.getProject(req.params.id);
      if (!project) {
        return res.status(404).json({ error: "Project not found" });
      }
      res.json(project);
    } catch (error) {
      console.error("Error fetching project:", error);
      res.status(500).json({ error: "Failed to fetch project" });
    }
  });
  app2.post("/api/projects", async (req, res) => {
    try {
      const validated = insertProjectSchema.parse(req.body);
      const project = await storage.createProject(validated);
      res.json(project);
    } catch (error) {
      console.error("Error creating project:", error);
      res.status(400).json({ error: "Invalid project data" });
    }
  });
  app2.delete("/api/projects/:id", async (req, res) => {
    try {
      const success = await storage.deleteProject(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Project not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting project:", error);
      res.status(500).json({ error: "Failed to delete project" });
    }
  });
  app2.get("/api/stories/:id", async (req, res) => {
    try {
      const story = await storage.getStory(req.params.id);
      if (!story) {
        return res.status(404).json({ error: "Story not found" });
      }
      res.json(story);
    } catch (error) {
      console.error("Error fetching story:", error);
      res.status(500).json({ error: "Failed to fetch story" });
    }
  });
  app2.get("/api/projects/:id/stories", async (req, res) => {
    try {
      const stories2 = await storage.getStoriesByProject(req.params.id);
      res.json(stories2);
    } catch (error) {
      console.error("Error fetching stories:", error);
      res.status(500).json({ error: "Failed to fetch stories" });
    }
  });
  app2.get("/api/projects/:id/latest", async (req, res) => {
    try {
      const story = await storage.getLatestStoryForProject(req.params.id);
      if (!story) {
        return res.status(404).json({ error: "No stories found for this project" });
      }
      res.json(story);
    } catch (error) {
      console.error("Error fetching latest story:", error);
      res.status(500).json({ error: "Failed to fetch latest story" });
    }
  });
  app2.post("/api/generate", async (req, res) => {
    try {
      const validated = generateStorySchema.parse(req.body);
      let project;
      if (validated.projectId) {
        project = await storage.getProject(validated.projectId);
        if (!project) {
          return res.status(404).json({ error: "Project not found" });
        }
        await storage.updateProject(validated.projectId, {
          plot: validated.plot,
          characters: validated.characters
        });
        project = await storage.getProject(validated.projectId);
        if (!project) {
          return res.status(500).json({ error: "Failed to update project" });
        }
      } else {
        project = await storage.createProject({
          title: `${validated.genre} Story`,
          genre: validated.genre,
          tone: validated.tone,
          format: validated.format,
          plot: validated.plot,
          characters: validated.characters
        });
      }
      const generatedText = await generateStory(validated);
      const { title, content } = extractTitle(generatedText);
      const wordCount = countWords(content);
      const existingStories = await storage.getStoriesByProject(project.id);
      const nextVersion = existingStories.length > 0 ? Math.max(...existingStories.map((s) => s.version)) + 1 : 1;
      const story = await storage.createStory({
        projectId: project.id,
        title,
        content,
        wordCount,
        version: nextVersion,
        language: validated.language,
        authorName: validated.authorName
      });
      res.json({ project, story });
    } catch (error) {
      console.error("Error generating story:", error);
      res.status(500).json({ error: "Failed to generate story" });
    }
  });
  app2.post("/api/generate/stream", async (req, res) => {
    try {
      const validated = generateStorySchema.parse(req.body);
      let project;
      if (validated.projectId) {
        project = await storage.getProject(validated.projectId);
        if (!project) {
          return res.status(404).json({ error: "Project not found" });
        }
        await storage.updateProject(validated.projectId, {
          plot: validated.plot,
          characters: validated.characters
        });
        project = await storage.getProject(validated.projectId);
        if (!project) {
          return res.status(500).json({ error: "Failed to update project" });
        }
      } else {
        project = await storage.createProject({
          title: `${validated.genre} Story`,
          genre: validated.genre,
          tone: validated.tone,
          format: validated.format,
          plot: validated.plot,
          characters: validated.characters
        });
      }
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");
      res.write(`data: ${JSON.stringify({ type: "project", project })}

`);
      let fullContent = "";
      for await (const chunk of generateStoryStream(validated)) {
        fullContent += chunk;
        res.write(`data: ${JSON.stringify({ type: "chunk", content: chunk })}

`);
      }
      const { title, content } = extractTitle(fullContent);
      const wordCount = countWords(content);
      const existingStories = await storage.getStoriesByProject(project.id);
      const nextVersion = existingStories.length > 0 ? Math.max(...existingStories.map((s) => s.version)) + 1 : 1;
      const story = await storage.createStory({
        projectId: project.id,
        title,
        content,
        wordCount,
        version: nextVersion,
        language: validated.language,
        authorName: validated.authorName
      });
      res.write(`data: ${JSON.stringify({ type: "complete", story })}

`);
      res.end();
    } catch (error) {
      console.error("Error generating story:", error);
      res.write(`data: ${JSON.stringify({ type: "error", error: "Failed to generate story" })}

`);
      res.end();
    }
  });
  app2.post("/api/regenerate", async (req, res) => {
    try {
      const validated = generateStorySchema.parse(req.body);
      if (!validated.projectId) {
        return res.status(400).json({ error: "Project ID is required for regeneration" });
      }
      const project = await storage.getProject(validated.projectId);
      if (!project) {
        return res.status(404).json({ error: "Project not found" });
      }
      const regenerateRequest = {
        ...validated,
        plot: project.plot || validated.plot,
        characters: project.characters || validated.characters
      };
      const generatedText = await generateStory(regenerateRequest);
      const { title, content } = extractTitle(generatedText);
      const wordCount = countWords(content);
      const existingStories = await storage.getStoriesByProject(project.id);
      const nextVersion = existingStories.length > 0 ? Math.max(...existingStories.map((s) => s.version)) + 1 : 1;
      const newStory = await storage.createStory({
        projectId: project.id,
        title,
        content,
        wordCount,
        version: nextVersion,
        language: validated.language,
        authorName: validated.authorName
      });
      res.json({ project, story: newStory });
    } catch (error) {
      console.error("Error regenerating story:", error);
      res.status(500).json({ error: "Failed to regenerate story" });
    }
  });
  app2.post("/api/define-word", async (req, res) => {
    try {
      const { word, language, context } = req.body;
      if (!word) {
        return res.status(400).json({ error: "Word is required" });
      }
      const definitionRequest = await import("openai").then((m) => m.default);
      const openai2 = new definitionRequest({
        apiKey: process.env.OPENAI_API_KEY
      });
      const prompt = language && language !== "English" ? `Provide a brief, clear definition of the word "${word}" in ${language}. Keep it concise (1-2 sentences).${context ? ` Context: "${context}"` : ""}` : `Provide a brief, clear definition of the word "${word}". Keep it concise (1-2 sentences).${context ? ` Context: "${context}"` : ""}`;
      const completion = await openai2.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: "You are a helpful dictionary assistant. Provide clear, concise definitions."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        temperature: 0.3,
        max_tokens: 150
      });
      const definition = completion.choices[0]?.message?.content || "Definition not available";
      res.json({ word, definition });
    } catch (error) {
      console.error("Error getting word definition:", error);
      res.status(500).json({ error: "Failed to get word definition" });
    }
  });
  app2.post("/api/tts", async (req, res) => {
    try {
      const { text: text2, language } = req.body;
      if (!text2) {
        return res.status(400).json({ error: "Text is required" });
      }
      const languageCodeMap = {
        "Hindi": "hi",
        "Bengali": "bn",
        "Tamil": "ta",
        "Telugu": "te",
        "Marathi": "mr",
        "Gujarati": "gu",
        "Kannada": "kn",
        "Malayalam": "ml",
        "Punjabi": "pa",
        "Urdu": "ur",
        "English": "en",
        "Spanish": "es",
        "French": "fr",
        "German": "de",
        "Italian": "it",
        "Portuguese": "pt",
        "Russian": "ru",
        "Dutch": "nl",
        "Polish": "pl",
        "Swedish": "sv"
      };
      const langCode = languageCodeMap[language] || "en";
      const maxChunkLength = 100;
      const chunks = [];
      const words = text2.split(/\s+/);
      let currentChunk = "";
      for (const word of words) {
        const testChunk = currentChunk ? `${currentChunk} ${word}` : word;
        if (testChunk.length <= maxChunkLength) {
          currentChunk = testChunk;
        } else {
          if (currentChunk) {
            chunks.push(currentChunk);
          }
          currentChunk = word;
        }
      }
      if (currentChunk) {
        chunks.push(currentChunk);
      }
      if (chunks.length === 0) {
        return res.status(400).json({ error: "No text to convert" });
      }
      const audioBuffers = [];
      for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i].trim();
        if (!chunk) continue;
        const encodedText = encodeURIComponent(chunk);
        const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&tl=${langCode}&client=gtx&q=${encodedText}`;
        try {
          const response = await fetch(ttsUrl, {
            headers: {
              "Referer": "https://translate.google.com/",
              "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
            }
          });
          if (!response.ok) {
            console.error(`TTS chunk ${i + 1}/${chunks.length} failed with status ${response.status}`);
            continue;
          }
          const arrayBuffer = await response.arrayBuffer();
          if (arrayBuffer.byteLength > 0) {
            audioBuffers.push(Buffer.from(arrayBuffer));
          }
          await new Promise((resolve) => setTimeout(resolve, 100));
        } catch (chunkError) {
          console.error(`Error processing chunk ${i + 1}:`, chunkError);
        }
      }
      if (audioBuffers.length === 0) {
        return res.status(500).json({
          error: "Failed to generate any audio. The text might be too complex or the service is temporarily unavailable."
        });
      }
      const combinedBuffer = Buffer.concat(audioBuffers);
      res.setHeader("Content-Type", "audio/mpeg");
      res.setHeader("Content-Length", combinedBuffer.length);
      res.send(combinedBuffer);
    } catch (error) {
      console.error("Error generating speech:", error);
      res.status(500).json({
        error: error?.message || "Failed to generate speech. Please try again."
      });
    }
  });
  const httpServer = createServer(app2);
  return httpServer;
}

// server/vite.ts
import express from "express";
import fs from "fs";
import path2 from "path";
import { createServer as createViteServer, createLogger } from "vite";

// vite.config.ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import runtimeErrorOverlay from "@replit/vite-plugin-runtime-error-modal";
var vite_config_default = defineConfig({
  plugins: [
    react(),
    runtimeErrorOverlay(),
    ...process.env.NODE_ENV !== "production" && process.env.REPL_ID !== void 0 ? [
      await import("@replit/vite-plugin-cartographer").then(
        (m) => m.cartographer()
      ),
      await import("@replit/vite-plugin-dev-banner").then(
        (m) => m.devBanner()
      )
    ] : []
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "client", "src"),
      "@shared": path.resolve(import.meta.dirname, "shared"),
      "@assets": path.resolve(import.meta.dirname, "attached_assets")
    }
  },
  root: path.resolve(import.meta.dirname, "client"),
  build: {
    outDir: path.resolve(import.meta.dirname, "dist/public"),
    emptyOutDir: true
  },
  server: {
    fs: {
      strict: true,
      deny: ["**/.*"]
    }
  }
});

// server/vite.ts
import { nanoid } from "nanoid";
var viteLogger = createLogger();
function log(message, source = "express") {
  const formattedTime = (/* @__PURE__ */ new Date()).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true
  });
  console.log(`${formattedTime} [${source}] ${message}`);
}
async function setupVite(app2, server) {
  const serverOptions = {
    middlewareMode: true,
    hmr: { server },
    allowedHosts: true
  };
  const vite = await createViteServer({
    ...vite_config_default,
    configFile: false,
    customLogger: {
      ...viteLogger,
      error: (msg, options) => {
        viteLogger.error(msg, options);
        process.exit(1);
      }
    },
    server: serverOptions,
    appType: "custom"
  });
  app2.use(vite.middlewares);
  app2.use("*", async (req, res, next) => {
    const url = req.originalUrl;
    try {
      const clientTemplate = path2.resolve(
        import.meta.dirname,
        "..",
        "client",
        "index.html"
      );
      let template = await fs.promises.readFile(clientTemplate, "utf-8");
      template = template.replace(
        `src="/src/main.tsx"`,
        `src="/src/main.tsx?v=${nanoid()}"`
      );
      const page = await vite.transformIndexHtml(url, template);
      res.status(200).set({ "Content-Type": "text/html" }).end(page);
    } catch (e) {
      vite.ssrFixStacktrace(e);
      next(e);
    }
  });
}
function serveStatic(app2) {
  const distPath = path2.resolve(import.meta.dirname, "public");
  if (!fs.existsSync(distPath)) {
    throw new Error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`
    );
  }
  app2.use(express.static(distPath));
  app2.use("*", (_req, res) => {
    res.sendFile(path2.resolve(distPath, "index.html"));
  });
}

// server/index.ts
var app = express2();
app.use(express2.json({
  verify: (req, _res, buf) => {
    req.rawBody = buf;
  }
}));
app.use(express2.urlencoded({ extended: false }));
app.use((req, res, next) => {
  const start = Date.now();
  const path3 = req.path;
  let capturedJsonResponse = void 0;
  const originalResJson = res.json;
  res.json = function(bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };
  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path3.startsWith("/api")) {
      let logLine = `${req.method} ${path3} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }
      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "\u2026";
      }
      log(logLine);
    }
  });
  next();
});
(async () => {
  const server = await registerRoutes(app);
  app.use((err, _req, res, _next) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";
    res.status(status).json({ message });
    throw err;
  });
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }
  const port = parseInt(process.env.PORT || "5000", 10);
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true
  }, () => {
    log(`serving on port ${port}`);
  });
})();
