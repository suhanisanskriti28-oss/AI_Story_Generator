import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { generateStory, generateStoryStream, countWords, extractTitle } from "./openai-service";
import { generateStorySchema, insertProjectSchema } from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  app.get("/api/projects", async (req, res) => {
    try {
      const projects = await storage.getAllProjects();
      res.json(projects);
    } catch (error) {
      console.error("Error fetching projects:", error);
      res.status(500).json({ error: "Failed to fetch projects" });
    }
  });

  app.get("/api/projects/:id", async (req, res) => {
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

  app.post("/api/projects", async (req, res) => {
    try {
      const validated = insertProjectSchema.parse(req.body);
      const project = await storage.createProject(validated);
      res.json(project);
    } catch (error) {
      console.error("Error creating project:", error);
      res.status(400).json({ error: "Invalid project data" });
    }
  });

  app.delete("/api/projects/:id", async (req, res) => {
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

  app.get("/api/stories/:id", async (req, res) => {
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

  app.get("/api/projects/:id/stories", async (req, res) => {
    try {
      const stories = await storage.getStoriesByProject(req.params.id);
      res.json(stories);
    } catch (error) {
      console.error("Error fetching stories:", error);
      res.status(500).json({ error: "Failed to fetch stories" });
    }
  });

  app.get("/api/projects/:id/latest", async (req, res) => {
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

  app.post("/api/generate", async (req, res) => {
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
          characters: validated.characters,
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
          characters: validated.characters,
        });
      }

      const generatedText = await generateStory(validated);
      const { title, content } = extractTitle(generatedText);
      const wordCount = countWords(content);

      const existingStories = await storage.getStoriesByProject(project.id);
      const nextVersion = existingStories.length > 0 
        ? Math.max(...existingStories.map(s => s.version)) + 1 
        : 1;

      const story = await storage.createStory({
        projectId: project.id,
        title,
        content,
        wordCount,
        version: nextVersion,
        language: validated.language,
        authorName: validated.authorName,
      });

      res.json({ project, story });
    } catch (error) {
      console.error("Error generating story:", error);
      res.status(500).json({ error: "Failed to generate story" });
    }
  });

  app.post("/api/generate/stream", async (req, res) => {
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
          characters: validated.characters,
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
          characters: validated.characters,
        });
      }

      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");

      res.write(`data: ${JSON.stringify({ type: "project", project })}\n\n`);

      let fullContent = "";

      for await (const chunk of generateStoryStream(validated)) {
        fullContent += chunk;
        res.write(`data: ${JSON.stringify({ type: "chunk", content: chunk })}\n\n`);
      }

      const { title, content } = extractTitle(fullContent);
      const wordCount = countWords(content);
      const existingStories = await storage.getStoriesByProject(project.id);
      const nextVersion = existingStories.length > 0 
        ? Math.max(...existingStories.map(s => s.version)) + 1 
        : 1;

      const story = await storage.createStory({
        projectId: project.id,
        title,
        content,
        wordCount,
        version: nextVersion,
        language: validated.language,
        authorName: validated.authorName,
      });

      res.write(`data: ${JSON.stringify({ type: "complete", story })}\n\n`);
      res.end();
    } catch (error) {
      console.error("Error generating story:", error);
      res.write(`data: ${JSON.stringify({ type: "error", error: "Failed to generate story" })}\n\n`);
      res.end();
    }
  });

  app.post("/api/regenerate", async (req, res) => {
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
        characters: project.characters || validated.characters,
      };

      const generatedText = await generateStory(regenerateRequest);
      const { title, content } = extractTitle(generatedText);
      const wordCount = countWords(content);

      const existingStories = await storage.getStoriesByProject(project.id);
      const nextVersion = existingStories.length > 0
        ? Math.max(...existingStories.map(s => s.version)) + 1
        : 1;

      const newStory = await storage.createStory({
        projectId: project.id,
        title,
        content,
        wordCount,
        version: nextVersion,
        language: validated.language,
        authorName: validated.authorName,
      });

      res.json({ project, story: newStory });
    } catch (error) {
      console.error("Error regenerating story:", error);
      res.status(500).json({ error: "Failed to regenerate story" });
    }
  });

  app.post("/api/define-word", async (req, res) => {
    try {
      const { word, language, context } = req.body;
      
      if (!word) {
        return res.status(400).json({ error: "Word is required" });
      }

      const definitionRequest = await import("openai").then(m => m.default);
      const openai = new definitionRequest({
        apiKey: process.env.OPENAI_API_KEY,
      });

      const prompt = language && language !== "English"
        ? `Provide a brief, clear definition of the word "${word}" in ${language}. Keep it concise (1-2 sentences).${context ? ` Context: "${context}"` : ''}`
        : `Provide a brief, clear definition of the word "${word}". Keep it concise (1-2 sentences).${context ? ` Context: "${context}"` : ''}`;

      const completion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: "You are a helpful dictionary assistant. Provide clear, concise definitions.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        temperature: 0.3,
        max_tokens: 150,
      });

      const definition = completion.choices[0]?.message?.content || "Definition not available";
      res.json({ word, definition });
    } catch (error) {
      console.error("Error getting word definition:", error);
      res.status(500).json({ error: "Failed to get word definition" });
    }
  });

  app.post("/api/tts", async (req, res) => {
    try {
      const { text, language } = req.body;
      
      if (!text) {
        return res.status(400).json({ error: "Text is required" });
      }

      const languageCodeMap: Record<string, string> = {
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
        "Swedish": "sv",
      };

      const langCode = languageCodeMap[language as string] || "en";

      const maxChunkLength = 100;
      const chunks: string[] = [];
      
      const words = text.split(/\s+/);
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

      const audioBuffers: Buffer[] = [];

      for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i].trim();
        if (!chunk) continue;

        const encodedText = encodeURIComponent(chunk);
        const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&tl=${langCode}&client=gtx&q=${encodedText}`;
        
        try {
          const response = await fetch(ttsUrl, {
            headers: {
              'Referer': 'https://translate.google.com/',
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            },
          });

          if (!response.ok) {
            console.error(`TTS chunk ${i + 1}/${chunks.length} failed with status ${response.status}`);
            continue;
          }

          const arrayBuffer = await response.arrayBuffer();
          if (arrayBuffer.byteLength > 0) {
            audioBuffers.push(Buffer.from(arrayBuffer));
          }
          
          await new Promise(resolve => setTimeout(resolve, 100));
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
    } catch (error: any) {
      console.error("Error generating speech:", error);
      
      res.status(500).json({ 
        error: error?.message || "Failed to generate speech. Please try again." 
      });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
