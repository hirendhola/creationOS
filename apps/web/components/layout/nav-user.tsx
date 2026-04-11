"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import {
  TickDouble02Icon,
  Notification02Icon,
  ArrowUpDownIcon,
  CreditCardIcon,
  Logout01Icon,
  SparklesIcon,
} from "@hugeicons/core-free-icons";

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@workspace/ui/components/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@workspace/ui/components/sidebar";

export function NavUser({
  user,
}: {
  user: {
    name: string;
    email: string;
    avatar: string;
  };
}) {
  const { isMobile } = useSidebar();

  const handleLogout = async () => {
    // API logic to be integrated here via tanstack mutation or window.location redirect
    window.location.href = "/login";
  };

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger>
            <SidebarMenuButton
              size="lg"
              className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground rounded-lg transition-transform active:scale-[0.98]"
            >
              <Avatar className="h-8 w-8 rounded-lg shadow-sm">
                <AvatarImage src={user.avatar} alt={user.name} />
                <AvatarFallback className="rounded-lg bg-neutral-200 dark:bg-neutral-800 text-xs font-semibold">{user.name.slice(0, 2).toUpperCase()}</AvatarFallback>
              </Avatar>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-semibold">{user.name}</span>
                <span className="truncate text-xs opacity-70">{user.email}</span>
              </div>
              <HugeiconsIcon icon={ArrowUpDownIcon} strokeWidth={1.5} className="ml-auto size-4 opacity-50" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-[--radix-dropdown-menu-trigger-width] min-w-56 rounded-xl border border-border shadow-md"
            side={isMobile ? "bottom" : "right"}
            align="end"
            sideOffset={4}
          >
            <DropdownMenuLabel className="p-0 font-normal">
              <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                <Avatar className="h-8 w-8 rounded-lg">
                  <AvatarImage src={user.avatar} alt={user.name} />
                  <AvatarFallback className="rounded-lg bg-neutral-200 dark:bg-neutral-800 font-semibold">{user.name.slice(0, 2).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-semibold">{user.name}</span>
                  <span className="truncate text-xs opacity-70">{user.email}</span>
                </div>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem className="cursor-pointer gap-2 focus:bg-indigo-50 dark:focus:bg-indigo-950/30">
                <HugeiconsIcon icon={SparklesIcon} strokeWidth={1.5} className="size-4" />
                Upgrade to Pro
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem className="cursor-pointer gap-2">
                <HugeiconsIcon icon={TickDouble02Icon} strokeWidth={1.5} className="size-4" />
                Account
              </DropdownMenuItem>
              <DropdownMenuItem className="cursor-pointer gap-2">
                <HugeiconsIcon icon={CreditCardIcon} strokeWidth={1.5} className="size-4" />
                Billing
              </DropdownMenuItem>
              <DropdownMenuItem className="cursor-pointer gap-2">
                <HugeiconsIcon icon={Notification02Icon} strokeWidth={1.5} className="size-4" />
                Notifications
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout} className="cursor-pointer text-red-600 focus:bg-red-50 dark:focus:bg-red-950/20 gap-2 font-medium">
              <HugeiconsIcon icon={Logout01Icon} strokeWidth={1.5} className="size-4" />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
