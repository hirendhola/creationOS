"use client";

import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Folder01Icon,
  DashboardSquare01Icon,
  Video02Icon,
  FilterIcon,
  UserGroupIcon,
  Briefcase02Icon,
  Megaphone01Icon,
  PieChartIcon,
  Settings02Icon
} from "@hugeicons/core-free-icons";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from "@workspace/ui/components/sidebar";
import { NavMain } from "./nav-main";
import { NavUser } from "./nav-user";

const navigationData = {
  user: {
    name: "User",
    email: "user@creationos.com",
    avatar: "/avatars/user.jpg",
  },
  navMain: [
    {
      title: "Dashboard",
      url: "/dashboard",
      icon: DashboardSquare01Icon,
      isActive: true,
    },
    {
      title: "Campaigns",
      url: "/dashboard/campaigns",
      icon: Megaphone01Icon,
    },
    {
      title: "Videos & Generation",
      url: "/dashboard/videos",
      icon: Video02Icon,
    },
    {
      title: "Scripts & AI",
      url: "/dashboard/scripts",
      icon: Folder01Icon,
    },
    {
      title: "Analytics",
      url: "/dashboard/analytics",
      icon: PieChartIcon,
    },
  ],
  settings: [
    {
      title: "Workspace Settings",
      url: "/dashboard/settings",
      icon: Settings02Icon,
    },
    {
      title: "Team Members",
      url: "/dashboard/members",
      icon: UserGroupIcon,
    },
    {
      title: "Brand Kit",
      url: "/dashboard/brand-kit",
      icon: FilterIcon,
    },
    {
      title: "Billing & Plans",
      url: "/dashboard/billing",
      icon: Briefcase02Icon,
    },
  ],
};

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader className="py-4">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" className="flex items-center gap-3 w-full">
              <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-[inset_0_1px_rgba(255,255,255,0.2)]">
                <HugeiconsIcon icon={FilterIcon} className="size-4" strokeWidth={1.5} />
              </div>
              <div className="flex flex-col gap-0.5 leading-none">
                <span className="font-semibold tracking-tight text-foreground">CreationOS</span>
                <span className="text-xs text-muted-foreground font-mono">WORKSPACE</span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      
      <SidebarContent className="px-2 pt-4">
        <NavMain items={navigationData.navMain} label="Platform" />
        <NavMain items={navigationData.settings} label="Organization" />
      </SidebarContent>
      
      <SidebarFooter className="py-4">
        <NavUser user={navigationData.user} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
