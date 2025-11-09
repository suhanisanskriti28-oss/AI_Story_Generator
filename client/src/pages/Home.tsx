import { useState, useEffect } from "react";
import { useRoute } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import AppSidebar from "@/components/AppSidebar";
import PromptBuilder from "@/components/PromptBuilder";
import OutputPreview from "@/components/OutputPreview";
import ThemeToggle from "@/components/ThemeToggle";
import type { Story } from "@shared/schema";

export default function Home() {
  const [, params] = useRoute("/project/:id");
  const projectIdFromUrl = params?.id;
  
  const [currentProjectId, setCurrentProjectId] = useState<string | null>(projectIdFromUrl || null);
  const [currentStoryId, setCurrentStoryId] = useState<string | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<any>(null);

  const { data: stories } = useQuery<Story[]>({
    queryKey: ["/api/projects", currentProjectId, "stories"],
    enabled: !!currentProjectId,
  });

  useEffect(() => {
    if (projectIdFromUrl) {
      setCurrentProjectId(projectIdFromUrl);
    }
  }, [projectIdFromUrl]);

  useEffect(() => {
    if (stories && stories.length > 0 && !currentStoryId) {
      setCurrentStoryId(stories[0].id);
    }
  }, [stories, currentStoryId]);

  useEffect(() => {
    const template = localStorage.getItem("selectedTemplate");
    if (template) {
      setSelectedTemplate(JSON.parse(template));
      localStorage.removeItem("selectedTemplate");
    }
  }, []);

  const style = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };

  const handleGenerate = (projectId: string, storyId: string) => {
    setCurrentProjectId(projectId);
    setCurrentStoryId(storyId);
  };

  const handleRegenerate = (projectId: string, storyId: string) => {
    setCurrentStoryId(storyId);
  };

  return (
    <SidebarProvider style={style as React.CSSProperties}>
      <div className="flex h-screen w-full">
        <AppSidebar />
        <div className="flex flex-col flex-1 min-w-0">
          <header className="flex items-center justify-between gap-4 p-4 border-b">
            <div className="flex items-center gap-2">
              <SidebarTrigger data-testid="button-sidebar-toggle" />
              <h2 className="font-semibold text-lg">New Project</h2>
            </div>
            <ThemeToggle />
          </header>
          <main className="flex-1 overflow-hidden flex">
            <div className="w-[35%] overflow-hidden">
              <PromptBuilder onGenerate={handleGenerate} template={selectedTemplate} projectId={currentProjectId} />
            </div>
            <div className="w-[65%] border-l overflow-hidden">
              <OutputPreview projectId={currentProjectId} storyId={currentStoryId} onRegenerate={handleRegenerate} />
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
