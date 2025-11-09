import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Sparkles, Wand2 } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { GenerateStoryRequest } from "@shared/schema";

const genres = [
  "Science Fiction",
  "Fantasy",
  "Mystery",
  "Romance",
  "Thriller",
  "Comedy",
  "Drama",
  "Horror",
];

const tones = ["Light & Humorous", "Dark & Serious", "Inspirational", "Suspenseful", "Romantic"];

const formats = ["Short Story", "Screenplay", "Dialogue", "Character Profile"];

const languages = [
  "English",
  "Hindi",
  "Bengali",
  "Tamil",
  "Telugu",
  "Marathi",
  "Gujarati",
  "Kannada",
  "Malayalam",
  "Punjabi",
  "Urdu",
  "Spanish",
  "French",
  "German",
  "Italian",
  "Portuguese",
  "Russian",
  "Polish",
  "Dutch",
  "Greek",
];

interface PromptBuilderProps {
  onGenerate: (projectId: string, storyId: string) => void;
  template?: any;
  projectId?: string | null;
}

export default function PromptBuilder({ onGenerate, template, projectId }: PromptBuilderProps) {
  const [genre, setGenre] = useState(template?.genre || "");
  const [tone, setTone] = useState(template?.tone || "");
  const [format, setFormat] = useState(template?.format || "");
  const [length, setLength] = useState([2000]);
  const [plot, setPlot] = useState(template?.plotTemplate || "");
  const [characters, setCharacters] = useState(template?.charactersTemplate || "");
  const [language, setLanguage] = useState("English");
  const [authorName, setAuthorName] = useState("");
  const { toast } = useToast();

  useEffect(() => {
    if (template) {
      setGenre(template.genre || "");
      setTone(template.tone || "");
      setFormat(template.format || "");
      setPlot(template.plotTemplate || "");
      setCharacters(template.charactersTemplate || "");
    }
  }, [template]);

  const generateMutation = useMutation({
    mutationFn: async (data: GenerateStoryRequest) => {
      const res = await apiRequest("POST", "/api/generate", data);
      return await res.json();
    },
    onSuccess: (data: any) => {
      onGenerate(data.project.id, data.story.id);
      toast({
        title: "Story generated!",
        description: "Your story has been created successfully.",
      });
      // Invalidate projects cache to refresh sidebar
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to generate story. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleGenerate = () => {
    if (!genre || !tone || !format || !language || !authorName) {
      toast({
        title: "Missing information",
        description: "Please fill in all required fields (genre, tone, format, plot, language, and author name).",
        variant: "destructive",
      });
      return;
    }

    if (!plot || plot.trim().length < 10) {
      toast({
        title: "Plot too short",
        description: "Please provide a plot description of at least 10 characters.",
        variant: "destructive",
      });
      return;
    }

    generateMutation.mutate({
      genre,
      tone,
      format,
      length: length[0],
      plot,
      characters: characters || undefined,
      language,
      authorName,
      projectId: projectId || undefined,
    });
  };

  return (
    <div className="h-full overflow-auto">
      <div className="max-w-4xl mx-auto p-6 space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h2 className="text-3xl font-bold">Create Your Story</h2>
            <p className="text-muted-foreground mt-1">
              Configure your story parameters and let AI bring it to life
            </p>
          </div>
          <Button
            onClick={handleGenerate}
            disabled={generateMutation.isPending}
            size="lg"
            data-testid="button-generate"
          >
            {generateMutation.isPending ? (
              <>
                <Wand2 className="h-5 w-5 mr-2 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Sparkles className="h-5 w-5 mr-2" />
                Generate Story
              </>
            )}
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Story Settings</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="author-name">Author Name *</Label>
                <Input
                  id="author-name"
                  placeholder="Enter your name"
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  data-testid="input-author-name"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="language">Language *</Label>
                <Select value={language} onValueChange={setLanguage}>
                  <SelectTrigger id="language" data-testid="select-language">
                    <SelectValue placeholder="Select language" />
                  </SelectTrigger>
                  <SelectContent>
                    {languages.map((lang) => (
                      <SelectItem key={lang} value={lang}>
                        {lang}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="genre">Genre *</Label>
                <Select value={genre} onValueChange={setGenre}>
                  <SelectTrigger id="genre" data-testid="select-genre">
                    <SelectValue placeholder="Select a genre" />
                  </SelectTrigger>
                  <SelectContent>
                    {genres.map((g) => (
                      <SelectItem key={g} value={g}>
                        {g}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="tone">Tone *</Label>
                <Select value={tone} onValueChange={setTone}>
                  <SelectTrigger id="tone" data-testid="select-tone">
                    <SelectValue placeholder="Select tone" />
                  </SelectTrigger>
                  <SelectContent>
                    {tones.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="format">Output Format *</Label>
                <Select value={format} onValueChange={setFormat}>
                  <SelectTrigger id="format" data-testid="select-format">
                    <SelectValue placeholder="Select format" />
                  </SelectTrigger>
                  <SelectContent>
                    {formats.map((f) => (
                      <SelectItem key={f} value={f}>
                        {f}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="length">Length *</Label>
                <Select 
                  value={length[0].toString()} 
                  onValueChange={(value) => setLength([parseInt(value)])}
                >
                  <SelectTrigger id="length" data-testid="select-length">
                    <SelectValue placeholder="Select word count" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="200">200 words</SelectItem>
                    <SelectItem value="300">300 words</SelectItem>
                    <SelectItem value="500">500 words</SelectItem>
                    <SelectItem value="750">750 words</SelectItem>
                    <SelectItem value="1000">1,000 words</SelectItem>
                    <SelectItem value="1500">1,500 words</SelectItem>
                    <SelectItem value="2000">2,000 words</SelectItem>
                    <SelectItem value="2500">2,500 words</SelectItem>
                    <SelectItem value="3000">3,000 words</SelectItem>
                    <SelectItem value="3500">3,500 words</SelectItem>
                    <SelectItem value="4000">4,000 words</SelectItem>
                    <SelectItem value="4500">4,500 words</SelectItem>
                    <SelectItem value="5000">5,000 words</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="plot">Plot Description *</Label>
              <Textarea
                id="plot"
                placeholder="Describe the main plot points, conflicts, or story arc..."
                value={plot}
                onChange={(e) => setPlot(e.target.value)}
                className="min-h-32"
                data-testid="input-plot"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="characters">Characters (optional)</Label>
              <Input
                id="characters"
                placeholder="e.g., A brave astronaut, a mysterious alien, a witty robot"
                value={characters}
                onChange={(e) => setCharacters(e.target.value)}
                data-testid="input-characters"
              />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
