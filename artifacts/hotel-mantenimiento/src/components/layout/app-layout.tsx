import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { 
  LayoutDashboard, 
  Wrench, 
  History, 
  DoorClosed, 
  Users, 
  Settings, 
  FileText,
  Hotel
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarProvider,
  SidebarInset,
} from "@/components/ui/sidebar";

const NAV_ITEMS = [
  { title: "Dashboard", href: "/", icon: LayoutDashboard },
  { title: "Mantenimientos", href: "/mantenimientos", icon: Wrench },
  { title: "Historial", href: "/historial", icon: History },
  { title: "Habitaciones", href: "/habitaciones", icon: DoorClosed },
  { title: "Empleados", href: "/empleados", icon: Users },
  { title: "Catálogo Maestra", href: "/catalogo", icon: Settings },
  { title: "Reportes", href: "/reportes", icon: FileText },
];

export default function AppLayout({ children }: { children: ReactNode }) {
  const [location] = useLocation();

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background">
        <Sidebar className="border-r border-sidebar-border" variant="inset">
          <SidebarHeader className="px-6 py-6 border-b border-sidebar-border bg-sidebar">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground shadow-sm">
                <Hotel className="h-5 w-5" />
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-bold leading-tight text-sidebar-foreground">Mantenimiento</span>
                <span className="text-xs text-sidebar-foreground/70">Hotel Manager</span>
              </div>
            </div>
          </SidebarHeader>
          <SidebarContent className="px-4 py-4">
            <SidebarGroup>
              <SidebarGroupLabel className="text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/60 mb-2">
                Navegación
              </SidebarGroupLabel>
              <SidebarMenu>
                {NAV_ITEMS.map((item) => (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      asChild
                      isActive={location === item.href || (item.href !== "/" && location.startsWith(item.href))}
                      className="font-medium"
                    >
                      <Link href={item.href} className="flex items-center gap-3">
                        <item.icon className="h-4 w-4" />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>
        <SidebarInset className="flex-1 flex flex-col min-w-0 bg-background overflow-hidden">
          <main className="flex-1 overflow-auto">
            {children}
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
