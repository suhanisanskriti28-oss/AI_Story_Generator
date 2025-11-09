# Design Guidelines: AI Story & Script Generation Platform

## Design Approach

**Selected Approach:** Reference-Based Design inspired by Notion (content organization) + Linear (clean interface) + ChatGPT (AI interaction patterns)

**Rationale:** This creative tool requires an inspiring, sophisticated interface that balances complex functionality with creative freedom. The application handles both structured input (prompts, parameters) and freeform output (stories, scripts), demanding a hybrid approach that feels both professional and creatively empowering.

## Core Design Elements

### Typography System

**Font Stack:**
- Primary: Inter (via Google Fonts CDN) - Interface text, forms, buttons
- Secondary: Merriweather (via Google Fonts CDN) - Generated story/script content display

**Hierarchy:**
- Hero/Page Titles: text-4xl to text-5xl, font-bold (Inter)
- Section Headers: text-2xl to text-3xl, font-semibold (Inter)
- Generated Content Titles: text-xl, font-bold (Merriweather)
- Body Text (Interface): text-base, font-normal (Inter)
- Generated Content: text-lg, font-normal, leading-relaxed (Merriweather)
- Labels/Metadata: text-sm, font-medium (Inter)
- Helper Text: text-xs to text-sm, font-normal (Inter)

### Layout System

**Spacing Primitives:** Use Tailwind units of 2, 4, 6, 8, 12, 16 for consistency
- Micro spacing (inside components): p-2, p-4, gap-2
- Standard spacing (between elements): p-6, p-8, gap-4, gap-6
- Section spacing: py-12, py-16
- Container padding: px-6 (mobile), px-8 (desktop)

**Container Strategy:**
- Max-width content: max-w-7xl mx-auto
- Form sections: max-w-4xl
- Generated text preview: max-w-3xl (optimal reading width)
- Full-width dashboard grid: w-full

### Application Structure

**Layout Pattern:** Three-panel productivity layout
1. **Left Sidebar (Navigation):** w-64, fixed position
   - Logo/branding at top
   - Navigation: New Project, My Stories, Templates, Settings
   - Recent projects list
   - Storage usage indicator at bottom

2. **Center Panel (Input/Control):** flex-1, scrollable
   - Prompt configuration forms
   - Parameter controls (dropdowns, sliders, text inputs)
   - Generation controls (Generate, Regenerate buttons)
   - Character consistency tracker

3. **Right Panel (Output/Preview):** w-1/2 to w-2/3, scrollable
   - Generated content display with rich formatting
   - Inline editing capabilities
   - Export options
   - Version history

### Component Library

**Forms & Inputs:**
- Text inputs: Subtle border (border-2), rounded-lg, p-3, focus state with ring
- Dropdowns: Custom styled selects with chevron icons (Heroicons)
- Multi-select tags: Pill-style chips with x-close buttons
- Sliders: Range inputs for length/complexity controls
- Radio groups: Card-style selection for genre/format choices
- Text areas: Expanded for plot/character descriptions, min-h-32

**Interactive Elements:**
- Primary CTA buttons: Large (px-6 py-3), rounded-lg, font-semibold, with subtle shadow
- Secondary buttons: Outlined style, same sizing
- Icon buttons: Square aspect ratio (w-10 h-10), rounded-md
- Button groups: Segmented controls for format switching
- Loading states: Skeleton screens and pulse animations during generation

**Content Display:**
- Generated text cards: Rounded-xl, p-8, shadow-sm, with toolbar overlay
- Character profile cards: Grid layout, rounded-lg, p-6, with avatar placeholder
- Template cards: 2-3 column grid (grid-cols-1 md:grid-cols-2 lg:grid-cols-3), with genre icon, title, description
- Version history timeline: Vertical list with connection lines, timestamps

**Navigation:**
- Top bar: Breadcrumb navigation, project title (editable), action buttons (Save, Export)
- Sidebar navigation: Icon + label format, active state highlighting
- Tab navigation: For switching between Story/Script/Dialogue/Character modes

**Feedback & Status:**
- Toast notifications: Top-right positioned, slide-in animation, auto-dismiss
- Progress indicators: Linear progress bar during generation
- Token/credit counter: Persistent display in top bar
- Validation messages: Inline below form fields

**Icons:**
Use Heroicons (outline style) via CDN for:
- Navigation icons (DocumentText, Sparkles, Folder, Cog)
- Action icons (Plus, ArrowPath, Download, Pencil)
- Status icons (Check, XMark, ExclamationTriangle)
- Genre icons (Film, Book, ChatBubble, User)

### Images

**Hero Section:** No traditional hero image needed
**Interface Images:**
- Genre template cards: Illustration placeholders (600x400px) representing each genre aesthetic
- Empty states: Friendly illustrations when no content exists (400x300px centered)
- Character avatars: Circular placeholders (w-16 h-16 to w-24 h-24)

**Image Implementation:**
- Use subtle background patterns/gradients in empty states instead of large photos
- Template thumbnails use abstract genre-appropriate illustrations
- Focus on clean, functional interface over decorative imagery

### Key Interaction Patterns

**Generation Flow:**
1. Step-by-step prompt builder with progressive disclosure
2. Real-time parameter preview ("Your story will be approximately X words")
3. Generation triggers full-screen modal with animated progress
4. Output streams into preview panel with typewriter effect (subtle)

**Editing Experience:**
- Click-to-edit inline text editing on generated content
- Section regeneration: Hover over paragraph shows "Regenerate this section" button
- Split-screen comparison when iterating on versions
- Drag-to-reorder scenes/chapters in outline view

**Organization:**
- Card-grid view for saved projects (masonry layout)
- List view with sortable columns (date, genre, word count)
- Quick filters and search bar with tag filtering
- Project folders with nested structure

This design creates a professional, creativity-focused environment that handles complex AI interactions while maintaining clarity and user confidence throughout the generation process.