import { Book, FileText, Sparkles, FolderOpen } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
} from "@/components/ui/sidebar";
import { useQuery } from "@tanstack/react-query";
import type { Project } from "@shared/schema";
import { formatDistanceToNow } from "date-fns";

const menuItems = [
  { title: "New Project", icon: Sparkles, url: "/" },
  { title: "Templates", icon: FileText, url: "/templates" },
];

export default function AppSidebar() {
  const { data: projects = [] } = useQuery<Project[]>({
    queryKey: ["/api/projects"],
  });

  const recentProjects = projects.slice(0, 5);

  return (
    <Sidebar>
      <SidebarHeader className="p-6 pb-4">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center">
            <Sparkles className="h-5 w-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="font-bold text-lg">StoryForge</h1>
            <p className="text-xs text-muted-foreground">Because Every Thought Deserves a Story</p>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Menu</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <a href={item.url} data-testid={`link-${item.title.toLowerCase().replace(' ', '-')}`}>
                      <item.icon className="h-4 w-4" />
                      <span>{item.title}</span>
                    </a>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {recentProjects.length > 0 && (
          <SidebarGroup>
            <SidebarGroupLabel>Recent Projects</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {recentProjects.map((project) => (
                  <SidebarMenuItem key={project.id}>
                    <SidebarMenuButton asChild>
                      <a href={`/project/${project.id}`} data-testid={`link-project-${project.id}`}>
                        <FolderOpen className="h-4 w-4" />
                        <div className="flex flex-col overflow-hidden">
                          <span className="text-sm truncate">{project.title}</span>
                          <span className="text-xs text-muted-foreground">
                            {formatDistanceToNow(new Date(project.createdAt), { addSuffix: true })}
                          </span>
                        </div>
                      </a>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>
      <SidebarFooter className="p-4">
        <div className="p-3 rounded-lg bg-muted">
          <p className="text-xs text-muted-foreground">Projects</p>
          <p className="text-lg font-bold">{projects.length}</p>
          <p className="text-xs text-muted-foreground mt-1">Total stories created</p>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
