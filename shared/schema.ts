import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const projects = pgTable("projects", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  genre: text("genre"),
  tone: text("tone"),
  format: text("format"),
  plot: text("plot"),
  characters: text("characters"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const stories = pgTable("stories", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  projectId: varchar("project_id").notNull(),
  title: text("title"),
  content: text("content").notNull(),
  wordCount: integer("word_count").notNull(),
  version: integer("version").notNull().default(1),
  language: text("language"),
  authorName: text("author_name"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertProjectSchema = createInsertSchema(projects).omit({
  id: true,
  createdAt: true,
});

export const insertStorySchema = createInsertSchema(stories).omit({
  id: true,
  createdAt: true,
});

export const generateStorySchema = z.object({
  genre: z.string().min(1, "Genre is required"),
  tone: z.string().min(1, "Tone is required"),
  format: z.string().min(1, "Format is required"),
  length: z.number().min(200).max(5000),
  plot: z.string().min(10, "Plot description is required"),
  characters: z.string().optional(),
  language: z.string().min(1, "Language is required"),
  authorName: z.string().min(1, "Author name is required"),
  projectId: z.string().optional(),
});

export type InsertProject = z.infer<typeof insertProjectSchema>;
export type Project = typeof projects.$inferSelect;
export type InsertStory = z.infer<typeof insertStorySchema>;
export type Story = typeof stories.$inferSelect;
export type GenerateStoryRequest = z.infer<typeof generateStorySchema>;
