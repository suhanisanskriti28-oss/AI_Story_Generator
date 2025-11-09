import { useState } from "react";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import AppSidebar from "@/components/AppSidebar";
import ThemeToggle from "@/components/ThemeToggle";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sparkles, Film, Heart, Skull, Zap, Laugh, Sword, Search } from "lucide-react";
import { useLocation } from "wouter";

const templates = [
  {
    id: "sci-fi-space",
    title: "Space Exploration",
    genre: "Science Fiction",
    tone: "Inspirational",
    format: "Short Story",
    icon: Zap,
    description: "Journey through the cosmos with brave explorers discovering new worlds",
    plotTemplate: "A crew of astronauts discovers an ancient alien artifact that holds the key to humanity's future. They must decode its secrets before a hostile alien force arrives.",
    charactersTemplate: "Captain Elena Rodriguez - brave leader, Dr. Chen - brilliant scientist, Commander Blake - tactical expert",
  },
  {
    id: "fantasy-quest",
    title: "Epic Quest",
    genre: "Fantasy",
    tone: "Dark & Serious",
    format: "Short Story",
    icon: Sword,
    description: "Embark on a magical journey filled with dragons, wizards, and ancient prophecies",
    plotTemplate: "A young mage must retrieve three legendary artifacts to prevent an ancient evil from awakening. Each artifact is guarded by powerful magical creatures.",
    charactersTemplate: "Aria the Mage - determined protagonist, Thorin - gruff warrior companion, Lysandra - mysterious oracle",
  },
  {
    id: "mystery-detective",
    title: "Detective Mystery",
    genre: "Mystery",
    tone: "Suspenseful",
    format: "Short Story",
    icon: Search,
    description: "Unravel clues and solve crimes in this gripping detective tale",
    plotTemplate: "A renowned detective investigates a series of impossible thefts at a prestigious museum. The thief leaves cryptic clues that point to a deeper conspiracy.",
    charactersTemplate: "Detective Morgan Hayes - brilliant investigator, Officer Sarah Kim - loyal partner, Victor Ashford - enigmatic museum curator",
  },
  {
    id: "romance-modern",
    title: "Modern Romance",
    genre: "Romance",
    tone: "Romantic",
    format: "Short Story",
    icon: Heart,
    description: "Fall in love with stories of connection, passion, and heartfelt moments",
    plotTemplate: "Two rival architects are forced to collaborate on the project of their careers. As they work together, their professional competition transforms into something deeper.",
    charactersTemplate: "Alex Chen - ambitious architect, Jamie Rivera - creative visionary, Marcus - supportive best friend",
  },
  {
    id: "thriller-conspiracy",
    title: "Conspiracy Thriller",
    genre: "Thriller",
    tone: "Suspenseful",
    format: "Short Story",
    icon: Zap,
    description: "Edge-of-your-seat suspense with twists around every corner",
    plotTemplate: "An investigative journalist uncovers evidence of a massive government cover-up. As they dig deeper, they become the target of a shadowy organization that will stop at nothing to protect their secrets.",
    charactersTemplate: "Jordan Maxwell - fearless journalist, Rachel Stone - anonymous whistleblower, Agent Marcus Reeves - conflicted government operative",
  },
  {
    id: "comedy-workplace",
    title: "Workplace Comedy",
    genre: "Comedy",
    tone: "Light & Humorous",
    format: "Dialogue",
    icon: Laugh,
    description: "Lighthearted humor and hilarious situations in everyday life",
    plotTemplate: "A new employee at a quirky tech startup must navigate bizarre office traditions, eccentric coworkers, and a company culture that values 'thinking outside the box' a bit too literally.",
    charactersTemplate: "Sam Johnson - bewildered new hire, Pat the CEO - enthusiastic but clueless, Taylor - sarcastic veteran employee who's seen it all",
  },
  {
    id: "horror-haunted",
    title: "Haunted Mystery",
    genre: "Horror",
    tone: "Dark & Serious",
    format: "Short Story",
    icon: Skull,
    description: "Spine-chilling tales that will keep you up at night",
    plotTemplate: "A paranormal investigator is called to a historic mansion where previous owners have all disappeared under mysterious circumstances. Each night brings more terrifying discoveries about what lurks in the shadows.",
    charactersTemplate: "Dr. Emily Blackwood - skeptical paranormal investigator, Robert Chen - local historian, The Presence - malevolent supernatural entity",
  },
  {
    id: "screenplay-action",
    title: "Action Screenplay",
    genre: "Thriller",
    tone: "Suspenseful",
    format: "Screenplay",
    icon: Film,
    description: "Cinematic action sequences and dramatic confrontations",
    plotTemplate: "A former special ops agent must rescue their partner from a fortified compound controlled by an international crime syndicate. Time is running out as they navigate deadly traps and face overwhelming odds.",
    charactersTemplate: "Jack Morrison - skilled operative with haunted past, Maya Chen - captured partner and tech expert, Viktor Kozlov - ruthless syndicate leader",
  },
];

export default function Templates() {
  const [, setLocation] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");

  const style = {
    "--sidebar-width": "20rem",
    "--sidebar-width-icon": "4rem",
  };

  const filteredTemplates = templates.filter((template) =>
    template.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    template.genre.toLowerCase().includes(searchQuery.toLowerCase()) ||
    template.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const useTemplate = (template: typeof templates[0]) => {
    const { icon, ...templateData } = template;
    localStorage.setItem("selectedTemplate", JSON.stringify(templateData));
    setLocation("/");
  };

  return (
    <SidebarProvider style={style as React.CSSProperties}>
      <div className="flex h-screen w-full">
        <AppSidebar />
        <div className="flex flex-col flex-1 min-w-0">
          <header className="flex items-center justify-between gap-4 p-4 border-b">
            <div className="flex items-center gap-2">
              <SidebarTrigger data-testid="button-sidebar-toggle" />
              <h2 className="font-semibold text-lg">Story Templates</h2>
            </div>
            <ThemeToggle />
          </header>
          <main className="flex-1 overflow-auto p-6">
            <div className="max-w-6xl mx-auto space-y-6">
              <div>
                <h1 className="text-4xl font-bold mb-2">Choose Your Story Template</h1>
                <p className="text-muted-foreground">
                  Start with a pre-configured template or customize it to fit your vision
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredTemplates.map((template) => {
                  const Icon = template.icon;
                  return (
                    <Card
                      key={template.id}
                      className="hover-elevate cursor-pointer transition-all"
                      onClick={() => useTemplate(template)}
                      data-testid={`template-card-${template.id}`}
                    >
                      <CardHeader>
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
                            <Icon className="h-6 w-6 text-primary" />
                          </div>
                          <Badge variant="secondary">{template.genre}</Badge>
                        </div>
                        <CardTitle className="text-xl">{template.title}</CardTitle>
                        <CardDescription>{template.description}</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-3">
                          <div>
                            <p className="text-xs font-medium text-muted-foreground mb-1">Format</p>
                            <Badge>{template.format}</Badge>
                          </div>
                          <div>
                            <p className="text-xs font-medium text-muted-foreground mb-1">Tone</p>
                            <Badge variant="outline">{template.tone}</Badge>
                          </div>
                          <Button className="w-full mt-4" data-testid={`button-use-${template.id}`}>
                            <Sparkles className="h-4 w-4 mr-2" />
                            Use This Template
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
