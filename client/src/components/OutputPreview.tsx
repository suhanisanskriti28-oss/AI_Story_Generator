import { useState, useEffect, useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Download, 
  Copy, 
  RotateCcw, 
  ChevronDown,
  Sparkles,
  Loader2,
  Volume2,
  VolumeX,
  Pause,
  Play,
  Share2
} from "lucide-react";
import InteractiveText from "./InteractiveText";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import type { Story, Project } from "@shared/schema";

interface OutputPreviewProps {
  projectId: string | null;
  storyId: string | null;
  onRegenerate: (projectId: string, storyId: string) => void;
}

export default function OutputPreview({ projectId, storyId, onRegenerate }: OutputPreviewProps) {
  const [copied, setCopied] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [selectedStoryId, setSelectedStoryId] = useState<string | null>(storyId);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const currentStoryIdRef = useRef<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    setSelectedStoryId(storyId);
  }, [storyId]);

  const { data: project } = useQuery<Project>({
    queryKey: ["/api/projects", projectId],
    enabled: !!projectId,
  });

  const { data: story, refetch: refetchStory } = useQuery<Story>({
    queryKey: ["/api/stories", selectedStoryId],
    enabled: !!selectedStoryId,
    queryFn: async () => {
      const response = await fetch(`/api/stories/${selectedStoryId}`);
      if (!response.ok) throw new Error("Failed to fetch story");
      return response.json();
    },
  });

  const { data: versions = [], refetch: refetchVersions } = useQuery<Story[]>({
    queryKey: ["/api/projects", projectId, "stories"],
    enabled: !!projectId,
  });

  const regenerateMutation = useMutation({
    mutationFn: async () => {
      if (!projectId || !project || !story) throw new Error("No project or story available");
      
      const targetLength = Math.max(story.wordCount, 200);
      
      const res = await apiRequest("POST", "/api/regenerate", {
        projectId,
        genre: project.genre || "Fiction",
        tone: project.tone || "Balanced",
        format: project.format || "Short Story",
        length: targetLength,
        plot: project.plot || "Regenerate with variations",
        characters: project.characters,
        language: story.language || "English",
        authorName: story.authorName || "Anonymous",
      });
      return await res.json();
    },
    onSuccess: (data: any) => {
      setSelectedStoryId(data.story.id);
      refetchStory();
      refetchVersions();
      onRegenerate(data.project.id, data.story.id);
      toast({
        title: "Story regenerated!",
        description: `Created version ${data.story.version}`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to regenerate story",
        variant: "destructive",
      });
    },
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

  const handleShareLink = () => {
    if (!story) return;
    const shareUrl = `${window.location.origin}/story/${story.id}`;
    navigator.clipboard.writeText(shareUrl);
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 2000);
    toast({
      title: "Link copied!",
      description: "Share this link to show your story to anyone",
    });
  };

  const handleRegenerate = () => {
    regenerateMutation.mutate();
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

  const handleVersionSelect = (versionStory: Story) => {
    setSelectedStoryId(versionStory.id);
    currentStoryIdRef.current = null;
    setIsLoadingAudio(false);
    setIsPlayingAudio(false);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = "";
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
  };

  const handlePlayAudio = async () => {
    if (!story) return;

    if (isPlayingAudio && audioRef.current) {
      audioRef.current.pause();
      setIsPlayingAudio(false);
      return;
    }

    if (audioRef.current && audioRef.current.src && !audioRef.current.ended && currentStoryIdRef.current === story.id) {
      audioRef.current.play();
      setIsPlayingAudio(true);
      return;
    }

    const requestStoryId = story.id;
    currentStoryIdRef.current = requestStoryId;
    setIsLoadingAudio(true);
    
    try {
      let textToRead = story.content;
      if (story.title) {
        textToRead = `${story.title}. ${story.content}`;
      }

      const res = await apiRequest("POST", "/api/tts", {
        text: textToRead,
        language: story.language || "English",
      });

      if (currentStoryIdRef.current !== requestStoryId) {
        return;
      }

      const audioBlob = await res.blob();
      
      if (currentStoryIdRef.current !== requestStoryId) {
        return;
      }

      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
      }
      
      const audioUrl = URL.createObjectURL(audioBlob);
      audioUrlRef.current = audioUrl;
      
      if (audioRef.current) {
        audioRef.current.src = audioUrl;
        audioRef.current.play();
        setIsPlayingAudio(true);
      } else {
        const audio = new Audio(audioUrl);
        audioRef.current = audio;
        audio.play();
        setIsPlayingAudio(true);
        
        audio.onended = () => {
          setIsPlayingAudio(false);
        };
        
        audio.onerror = () => {
          toast({
            title: "Error",
            description: "Failed to play audio",
            variant: "destructive",
          });
          setIsPlayingAudio(false);
        };
      }
    } catch (error: any) {
      if (currentStoryIdRef.current === requestStoryId) {
        let errorMessage = "Failed to generate audio";
        
        if (error?.message) {
          errorMessage = error.message;
        } else if (typeof error === 'string') {
          errorMessage = error;
        }
        
        toast({
          title: "Audio Generation Failed",
          description: errorMessage,
          variant: "destructive",
        });
      }
    } finally {
      if (currentStoryIdRef.current === requestStoryId) {
        setIsLoadingAudio(false);
      }
    }
  };

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = "";
      }
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
      }
    };
  }, []);

  if (!projectId || !storyId) {
    return (
      <div className="h-full overflow-auto bg-card/50">
        <div className="max-w-3xl mx-auto p-6 flex items-center justify-center h-full">
          <div className="text-center text-muted-foreground">
            <Sparkles className="h-16 w-16 mx-auto mb-4 opacity-50" />
            <p className="text-lg">Generate a story to see the preview here</p>
          </div>
        </div>
      </div>
    );
  }

  if (!story) {
    return (
      <div className="h-full overflow-auto bg-card/50">
        <div className="max-w-3xl mx-auto p-6 flex items-center justify-center h-full">
          <div className="text-center">
            <Loader2 className="h-16 w-16 mx-auto mb-4 animate-spin text-primary" />
            <p className="text-lg font-medium">Generating your story...</p>
            <p className="text-sm text-muted-foreground mt-2">This may take a moment</p>
          </div>
        </div>
      </div>
    );
  }

  const paragraphs = story.content.split('\n\n').filter(p => p.trim());

  return (
    <div className="h-full overflow-auto bg-card/50">
      <div className="max-w-3xl mx-auto p-6 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex-1">
            <h3 className="text-2xl font-bold" data-testid="text-story-title">
              {story.title || "Untitled Story"}
            </h3>
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              {story.authorName && (
                <Badge variant="outline" data-testid="text-author-name">
                  By {story.authorName}
                </Badge>
              )}
              {story.language && story.language !== "English" && (
                <Badge variant="secondary" data-testid="text-language">
                  {story.language}
                </Badge>
              )}
              <span className="text-sm text-muted-foreground">
                {project?.genre} • {story.wordCount} words
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={handlePlayAudio}
              disabled={isLoadingAudio}
              data-testid="button-audio"
              title="Listen to story"
            >
              {isLoadingAudio ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : isPlayingAudio ? (
                <Pause className="h-4 w-4" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleShareLink}
              data-testid="button-share"
              title="Copy shareable link"
            >
              <Share2 className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleCopy}
              data-testid="button-copy"
              title="Copy text"
            >
              <Copy className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleRegenerate}
              disabled={regenerateMutation.isPending}
              data-testid="button-regenerate"
              title="Regenerate story"
            >
              <RotateCcw className={`h-4 w-4 ${regenerateMutation.isPending ? 'animate-spin' : ''}`} />
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" data-testid="button-export">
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
          <div className="flex items-center gap-2 p-3 bg-primary/10 border border-primary/20 rounded-lg">
            <Sparkles className="h-4 w-4 text-primary" />
            <span className="text-sm font-medium">Copied to clipboard!</span>
          </div>
        )}

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Badge>Version {story.version}</Badge>
              <Badge variant="secondary">{project?.format}</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="prose prose-lg max-w-none font-serif text-white">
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

        {versions.length > 1 && (
          <Card>
            <CardHeader>
              <h5 className="font-semibold">Version History</h5>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {versions.map((v, idx) => (
                  <div
                    key={v.id}
                    className={`flex items-center justify-between p-3 rounded-lg hover-elevate cursor-pointer ${
                      v.id === selectedStoryId ? "bg-primary/10 border border-primary/20" : ""
                    }`}
                    onClick={() => handleVersionSelect(v)}
                    data-testid={`version-${v.version}`}
                  >
                    <div>
                      <p className="font-medium text-sm">Version {v.version}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(v.createdAt).toLocaleString()}
                      </p>
                    </div>
                    {v.id === selectedStoryId && <Badge>Active</Badge>}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
