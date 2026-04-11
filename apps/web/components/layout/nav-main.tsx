"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { HugeiconsIcon } from "@hugeicons/react";

import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@workspace/ui/components/sidebar";

export function NavMain({
  items,
  label,
}: {
  items: {
    title: string;
    url: string;
    icon?: any;
    isActive?: boolean;
  }[];
  label?: string;
}) {
  const pathname = usePathname();

  return (
    <SidebarGroup>
      {label && <SidebarGroupLabel className="text-xs font-mono tracking-wider font-semibold opacity-60 mb-2 px-4 uppercase">{label}</SidebarGroupLabel>}
      <SidebarMenu className="gap-1">
        {items.map((item) => {
          const isActive = pathname === item.url;
          return (
            <SidebarMenuItem key={item.title}>
              <SidebarMenuButton isActive={isActive} tooltip={item.title} className="rounded-lg transition-all active:scale-[0.98] font-medium h-9 px-3">
                <Link href={item.url} className="w-full flex items-center">
                  {item.icon && <HugeiconsIcon icon={item.icon} className="size-4 opacity-70 transition-opacity group-hover:opacity-100" strokeWidth={1.5} />}
                  <span>{item.title}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          );
        })}
      </SidebarMenu>
    </SidebarGroup>
  );
}
