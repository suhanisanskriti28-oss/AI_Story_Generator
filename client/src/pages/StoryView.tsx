import { useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, Sparkles, Copy, Download, ChevronDown } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import type { Story, Project } from "@shared/schema";
import InteractiveText from "@/components/InteractiveText";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function StoryView() {
  const { id } = useParams();
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  const { data: story, isLoading: storyLoading, error: storyError } = useQuery<Story>({
    queryKey: ["/api/stories", id],
    enabled: !!id,
    queryFn: async () => {
      const response = await fetch(`/api/stories/${id}`);
      if (!response.ok) {
        if (response.status === 404) {
          throw new Error("Story not found");
        }
        throw new Error(`Failed to load story (${response.status})`);
      }
      return response.json();
    },
  });

  const { data: project } = useQuery<Project>({
    queryKey: ["/api/projects", story?.projectId],
    enabled: !!story?.projectId,
  });

  const handleCopy = () => {
    if (!story) return;
    let copyContent = story.content;
    if (story.title) {
      copyContent = `${story.title}\n\n${story.authorName ? `By ${story.authorName}\n\n` : ''}${story.content}`;
    }
    navigator.clipboard.writeText(copyContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExport = (format: string) => {
    if (!story) return;
    
    let exportContent = story.content;
    if (story.title) {
      exportContent = `${story.title}\n\n${story.authorName ? `By ${story.authorName}\n\n` : ''}${story.content}`;
    }
    
    const blob = new Blob([exportContent], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const filename = story.title 
      ? `${story.title.toLowerCase().replace(/\s+/g, '-')}.${format}`
      : `story-${story.id}.${format}`;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);

    toast({
      title: "Exported!",
      description: `Story exported as ${format.toUpperCase()}`,
    });
  };

  if (storyLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900">
        <div className="text-center">
          <Loader2 className="h-16 w-16 mx-auto mb-4 animate-spin text-primary" />
          <p className="text-lg font-medium text-white">Loading story...</p>
        </div>
      </div>
    );
  }

  if (storyError || !story) {
    const errorMessage = storyError?.message || "Story not found";
    const isNotFound = errorMessage.includes("not found");
    
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900">
        <Card className="w-full max-w-md mx-4">
          <CardContent className="pt-6">
            <div className="text-center">
              <h1 className="text-2xl font-bold mb-2">
                {isNotFound ? "Story Not Found" : "Error Loading Story"}
              </h1>
              <p className="text-muted-foreground">
                {isNotFound 
                  ? "The story you're looking for doesn't exist or has been removed."
                  : errorMessage
                }
              </p>
              <Button
                variant="outline"
                className="mt-4"
                onClick={() => window.location.href = '/'}
              >
                Go to Homepage
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const paragraphs = story.content.split('\n\n').filter(p => p.trim());

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 relative overflow-hidden">
      <div className="absolute inset-0 opacity-30">
        <div className="stars"></div>
        <div className="stars2"></div>
        <div className="stars3"></div>
      </div>

      <div className="relative z-10 max-w-4xl mx-auto p-6 space-y-4">
        <div className="flex items-start justify-between flex-wrap gap-4 pt-8">
          <div className="flex-1">
            <h1 className="text-4xl font-bold text-white mb-2" data-testid="text-story-title">
              {story.title || "Untitled Story"}
            </h1>
            <div className="flex items-center gap-2 mt-3 flex-wrap">
              {story.authorName && (
                <Badge variant="outline" className="text-white border-white/20" data-testid="text-author-name">
                  By {story.authorName}
                </Badge>
              )}
              {story.language && story.language !== "English" && (
                <Badge variant="secondary" data-testid="text-language">
                  {story.language}
                </Badge>
              )}
              <span className="text-sm text-white/70">
                {project?.genre || "Story"} • {story.wordCount} words
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={handleCopy}
              className="bg-white/10 border-white/20 hover:bg-white/20 text-white"
              data-testid="button-copy"
            >
              <Copy className="h-4 w-4" />
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="bg-white/10 border-white/20 hover:bg-white/20 text-white" data-testid="button-export">
                  <Download className="h-4 w-4 mr-2" />
                  Export
                  <ChevronDown className="h-4 w-4 ml-2" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onClick={() => handleExport("txt")}>
                  Export as TXT
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleExport("md")}>
                  Export as MD
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {copied && (
          <div className="flex items-center gap-2 p-3 bg-primary/20 border border-primary/30 rounded-lg backdrop-blur-sm">
            <Sparkles className="h-4 w-4 text-primary" />
            <span className="text-sm font-medium text-white">Copied to clipboard!</span>
          </div>
        )}

        <Card className="bg-black/20 backdrop-blur-sm border-white/10">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Badge className="bg-white/10 text-white border-white/20">Version {story.version}</Badge>
              {project?.format && <Badge variant="secondary">{project.format}</Badge>}
            </div>
          </CardHeader>
          <CardContent>
            <div className="prose prose-lg max-w-none font-serif">
              {paragraphs.map((paragraph, i) => (
                <p 
                  key={i} 
                  className="mb-4 leading-relaxed text-white"
                  data-testid={`paragraph-${i}`}
                >
                  <InteractiveText text={paragraph} language={story.language} />
                </p>
              ))}
            </div>
          </CardContent>
        </Card>

        <div className="text-center py-4">
          <a 
            href="/" 
            className="text-white/60 hover:text-white text-sm transition-colors"
          >
            Create your own story with StoryForge
          </a>
        </div>
      </div>
    </div>
  );
}
