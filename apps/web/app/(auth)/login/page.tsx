"use client";

import { useState } from "react";
import Link from "next/link";
import { useLogin } from "@/hooks/api/use-auth";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@workspace/ui/components/card";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { Label } from "@workspace/ui/components/label";
import { HugeiconsIcon } from "@hugeicons/react";
import { Loading02Icon } from "@hugeicons/core-free-icons";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { mutate: login, isPending } = useLogin();

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    login({ email, password });
  };

  return (
    <Card className="rounded-[1.5rem] border-border/60 shadow-sm">
      <CardHeader className="text-center pb-2">
        <CardTitle className="text-2xl font-semibold tracking-tight">Sign in to workspace</CardTitle>
        <CardDescription className="text-muted-foreground">Welcome back to CreationOS.</CardDescription>
      </CardHeader>
      <CardContent className="pt-4">
        <form onSubmit={handleLogin} className="flex flex-col gap-6">
          <div className="flex flex-col gap-4">
            <div className="grid gap-2">
              <Label htmlFor="email" className="text-xs uppercase tracking-widest opacity-70">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="name@agency.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11 rounded-lg"
              />
            </div>
            <div className="grid gap-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-xs uppercase tracking-widest opacity-70">Password</Label>
                <Link href="/forgot-password" className="text-xs text-muted-foreground hover:text-foreground hover:underline transition-colors">
                  Forgot password?
                </Link>
              </div>
              <Input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-11 rounded-lg"
              />
            </div>
          </div>
          
          <Button type="submit" disabled={isPending} className="w-full h-11 rounded-lg font-medium shadow-sm transition-transform active:scale-[0.98]">
            {isPending ? (
              <HugeiconsIcon icon={Loading02Icon} className="size-4 animate-spin" strokeWidth={2} />
            ) : (
              "Sign In"
            )}
          </Button>

          <div className="text-center text-sm text-muted-foreground">
            Don't have a workspace?{" "}
            <Link href="/register" className="font-medium text-foreground hover:underline">
              Create one
            </Link>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
