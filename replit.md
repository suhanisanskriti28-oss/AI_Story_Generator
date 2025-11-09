# StoryForge - AI Story & Script Generation Platform

## Overview

StoryForge is an AI-powered creative writing platform that generates stories, screenplays, dialogue, and character profiles based on user-provided parameters. The application allows users to define genre, tone, format, plot, characters, language, and author name, then uses OpenAI's GPT models to generate creative content with automatic catchy title generation. Users can save projects, regenerate stories with coherent variants, and manage multiple versions of their creative work.

## Key Features

**Multilingual Support (20 Languages)**
- 10 Indian Languages: Hindi, Bengali, Tamil, Telugu, Marathi, Gujarati, Kannada, Malayalam, Punjabi, Urdu
- 10 European Languages: English, Spanish, French, German, Italian, Portuguese, Russian, Dutch, Polish, Swedish
- Language parameter integrated into OpenAI prompt for culturally appropriate content generation

**Dramatic Title Generation**
- Every generated story includes a dramatic, powerful, and compelling title
- AI generates emotionally intense and memorable titles that capture the story's essence
- Titles are extracted from AI-generated content using pattern matching
- Displayed prominently at the top of the preview panel

**Author Attribution**
- Required author name field for all stories
- Author name displayed as a badge alongside language and version information
- Included in all exports and copy operations for proper attribution

**Coherent Regeneration**
- When regenerating stories, the system preserves the original plot and characters
- Project metadata (plot/characters) updates with each generation to maintain consistency
- Produces story variants that maintain narrative coherence across versions

**Humanized Audio Playback**
- Text-to-speech audio generation for the entire story
- Natural, humanized voices using OpenAI's TTS API
- Different voice styles mapped for each of the 20 languages
- Play/pause controls with visual feedback
- Audio automatically resets when switching story versions
- Reads both title and content for complete narration

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework & Build Tool**
- React 18 with TypeScript for type-safe component development
- Vite as the build tool and development server for fast HMR and optimized production builds
- Wouter for lightweight client-side routing (replacing React Router)

**UI Component Strategy**
- shadcn/ui component library (New York style variant) for consistent, accessible UI primitives
- Radix UI primitives as the foundation for complex interactive components (dialogs, dropdowns, tooltips, etc.)
- Tailwind CSS for utility-first styling with custom design tokens
- Component composition pattern with clear separation between UI primitives (in `components/ui/`) and business logic components (in `components/`)

**State Management**
- TanStack Query (React Query) v5 for server state management, caching, and data synchronization
- Local React state for UI-only concerns
- Custom query client configuration with disabled automatic refetching to reduce unnecessary API calls

**Design System**
- Custom color system using CSS variables for theme support (light/dark mode)
- Typography hierarchy using Inter (UI) and Merriweather (generated content) font families
- Three-panel productivity layout: sidebar navigation, center input panel, right preview panel
- Responsive design with mobile-first approach

### Backend Architecture

**Server Framework**
- Express.js as the HTTP server with TypeScript
- Custom Vite middleware integration for development (HMR support)
- RESTful API design pattern

**API Endpoints**
- `GET /api/projects` - List all projects
- `GET /api/projects/:id` - Get single project
- `POST /api/projects` - Create new project
- `DELETE /api/projects/:id` - Delete project
- `POST /api/generate` - Generate story (streaming response)
- `GET /api/stories/:id` - Get story by ID
- `GET /api/projects/:id/stories` - Get stories for a project
- `POST /api/define-word` - Get word definition in any language with context
- `POST /api/tts` - Generate text-to-speech audio for stories

**Request Validation**
- Zod schema validation for all API inputs
- Type-safe request/response contracts shared between client and server via `shared/schema.ts`

**Streaming Architecture**
- Server-Sent Events (SSE) for real-time story generation feedback
- Chunked responses allow UI to display content as it's generated rather than waiting for completion

### Data Storage Solutions

**Database Strategy**
- PostgreSQL as the primary database (via Neon serverless)
- Drizzle ORM for type-safe database queries and schema management
- Schema-first approach with migrations in `migrations/` directory

**Data Models**
- **Projects Table**: Stores metadata about story projects (title, genre, tone, format, plot, characters)
- **Stories Table**: Stores generated content with version tracking (title, content, word count, version number, language, author name, project relationship)

**In-Memory Fallback**
- `MemStorage` class provides in-memory storage implementation for development
- Implements the same `IStorage` interface as database storage for easy swapping

**Schema Design Decisions**
- UUIDs for primary keys (generated by PostgreSQL)
- Soft versioning system for stories (version number increments on regeneration)
- Timestamp tracking for creation dates
- Nullable fields for optional project metadata

### External Dependencies

**AI Service Integration**
- **OpenAI GPT-4o-mini**: Primary AI model for story generation
- Temperature set to 0.8 for creative, varied outputs
- Dynamic token limits based on requested story length (max 4000 tokens)
- System prompt engineering for consistent, high-quality creative writing
- Format-specific instructions for different output types (short story, screenplay, dialogue, character profile)
- Multilingual prompt support for 20 languages with culturally appropriate content
- Automatic dramatic title generation with emphasis on emotional intensity and impact
- Title extraction using regex pattern matching to separate title from content
- **Google Translate Text-to-Speech**: Free multilingual audio narration
- Supports all 20 languages in the application
- Intelligent text chunking for handling long stories (200 char chunks)
- Audio concatenation for seamless playback of complete narratives
- **Word Definition Service**: Contextual definitions via OpenAI
- Provides concise, language-specific word meanings
- Uses surrounding context for accurate definitions

**Third-Party Services**
- **Neon Database**: Serverless PostgreSQL hosting
- **Google Fonts CDN**: Font delivery for Inter and Merriweather
- **Replit Development Tools**: Vite plugins for error overlay, cartographer, and dev banner (development only)

**Package Dependencies**
- `drizzle-orm` and `drizzle-kit` for database ORM and migrations
- `@neondatabase/serverless` for PostgreSQL connections
- `openai` SDK for AI service integration
- `date-fns` for date formatting utilities
- `zod` for runtime schema validation
- `react-hook-form` with `@hookform/resolvers` for form management
- `vaul` for drawer components
- `embla-carousel-react` for carousel functionality
- `cmdk` for command palette/search functionality

**Development Dependencies**
- TypeScript for type safety across the stack
- ESBuild for server bundling in production
- tsx for running TypeScript directly in development
- Various Replit-specific Vite plugins for enhanced development experience