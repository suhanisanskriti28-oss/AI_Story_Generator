import { 
  type Project, 
  type InsertProject,
  type Story,
  type InsertStory 
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  createProject(project: InsertProject): Promise<Project>;
  getProject(id: string): Promise<Project | undefined>;
  getAllProjects(): Promise<Project[]>;
  updateProject(id: string, project: Partial<InsertProject>): Promise<Project | undefined>;
  deleteProject(id: string): Promise<boolean>;

  createStory(story: InsertStory): Promise<Story>;
  getStory(id: string): Promise<Story | undefined>;
  getStoriesByProject(projectId: string): Promise<Story[]>;
  getLatestStoryForProject(projectId: string): Promise<Story | undefined>;
}

export class MemStorage implements IStorage {
  private projects: Map<string, Project>;
  private stories: Map<string, Story>;

  constructor() {
    this.projects = new Map();
    this.stories = new Map();
  }

  async createProject(insertProject: InsertProject): Promise<Project> {
    const id = randomUUID();
    const project: Project = { 
      id,
      title: insertProject.title,
      genre: insertProject.genre ?? null,
      tone: insertProject.tone ?? null,
      format: insertProject.format ?? null,
      plot: insertProject.plot ?? null,
      characters: insertProject.characters ?? null,
      createdAt: new Date()
    };
    this.projects.set(id, project);
    return project;
  }

  async getProject(id: string): Promise<Project | undefined> {
    return this.projects.get(id);
  }

  async getAllProjects(): Promise<Project[]> {
    return Array.from(this.projects.values()).sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
    );
  }

  async updateProject(id: string, updates: Partial<InsertProject>): Promise<Project | undefined> {
    const project = this.projects.get(id);
    if (!project) return undefined;

    const updated = { ...project, ...updates };
    this.projects.set(id, updated);
    return updated;
  }

  async deleteProject(id: string): Promise<boolean> {
    const deleted = this.projects.delete(id);
    if (deleted) {
      Array.from(this.stories.values())
        .filter(s => s.projectId === id)
        .forEach(s => this.stories.delete(s.id));
    }
    return deleted;
  }

  async createStory(insertStory: InsertStory): Promise<Story> {
    const id = randomUUID();
    const story: Story = { 
      id,
      projectId: insertStory.projectId,
      title: insertStory.title ?? null,
      content: insertStory.content,
      wordCount: insertStory.wordCount,
      version: insertStory.version ?? 1,
      language: insertStory.language ?? null,
      authorName: insertStory.authorName ?? null,
      createdAt: new Date()
    };
    this.stories.set(id, story);
    return story;
  }

  async getStory(id: string): Promise<Story | undefined> {
    return this.stories.get(id);
  }

  async getStoriesByProject(projectId: string): Promise<Story[]> {
    return Array.from(this.stories.values())
      .filter(s => s.projectId === projectId)
      .sort((a, b) => b.version - a.version);
  }

  async getLatestStoryForProject(projectId: string): Promise<Story | undefined> {
    const stories = await this.getStoriesByProject(projectId);
    return stories[0];
  }
}

export const storage = new MemStorage();
