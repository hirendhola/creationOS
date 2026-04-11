"use client";

import { SidebarTrigger } from "@workspace/ui/components/sidebar";
import { Separator } from "@workspace/ui/components/separator";
import { Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@workspace/ui/components/breadcrumb";
import { usePathname } from "next/navigation";

export function Header() {
  const pathname = usePathname();
  const segments = pathname.split('/').filter(Boolean);
  
  // Quick breadcrumb generating logic for demo clarity
  const currentPage = segments[segments.length - 1] || "Dashboard";
  const capitalPage = currentPage.charAt(0).toUpperCase() + currentPage.slice(1);

  return (
    <div className="flex items-center gap-4">
      <SidebarTrigger className="-ml-2 opacity-50 hover:opacity-100 transition-opacity" />
      <Separator orientation="vertical" className="h-4" />
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem className="hidden md:block opacity-60">
            Platform
          </BreadcrumbItem>
          <BreadcrumbSeparator className="hidden md:block" />
          <BreadcrumbItem>
            <BreadcrumbPage className="font-semibold">{capitalPage}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
    </div>
  );
}
