"use client";

import { useState } from "react";
import { useWorkspaceStore } from "@/stores/workspace.store";
import { useCreateCampaign } from "@/hooks/api/use-campaigns";
import { useGenerateScript } from "@/hooks/api/use-scripts";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";

import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { Label } from "@workspace/ui/components/label";
import { Textarea } from "@workspace/ui/components/textarea";

import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft02Icon, SparklesIcon, Loading02Icon, Video01Icon, ArrowRight02Icon } from "@hugeicons/core-free-icons";

type WizardStep = 1 | 2 | 3;

export default function CampaignWizardPage() {
  const router = useRouter();
  const { activeWorkspaceId } = useWorkspaceStore();
  
  // Mutations
  const { mutateAsync: createCampaign, isPending: isCreating } = useCreateCampaign();
  const { mutateAsync: generateScript, isPending: isGenerating } = useGenerateScript();

  // State
  const [step, setStep] = useState<WizardStep>(1);
  const [campaignName, setCampaignName] = useState("");
  const [goal, setGoal] = useState("");
  
  // Generation Fields
  const [brief, setBrief] = useState("");
  const [generatedScriptContent, setGeneratedScriptContent] = useState("");

  const handleNextStep1 = (e: React.FormEvent) => {
    e.preventDefault();
    if (!campaignName || !goal) {
       return toast.error("Please fill out the campaign details.");
    }
    setStep(2);
  };

  const handleGenerateScript = async () => {
    if (!brief || !activeWorkspaceId) return toast.error("Provide a script brief.");
    
    try {
      const data = await generateScript({
        workspaceId: activeWorkspaceId,
        brief,
        angle: goal,
      });
      setGeneratedScriptContent(data.content);
      toast.success("AI Script Generated Successfully!");
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Generation failed. Is the API connected?");
      // Mock generation fallback for UI testing purposes if backend drops:
      setGeneratedScriptContent("Hey there! Welcome to the brand new CreationOS platform. Today we're generating AI models instantly.");
    }
  };

  const finalizeCampaign = async () => {
    if (!activeWorkspaceId) return;
    try {
      await createCampaign({
        workspaceId: activeWorkspaceId,
        name: campaignName,
      });
      toast.success("Campaign launched!");
      router.push("/dashboard/campaigns");
    } catch (err) {
      toast.error("Failed to launch campaign.");
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full max-w-3xl mx-auto pb-20 fade-in-up">
      <div className="flex items-center justify-between mt-4">
        <Link href="/dashboard/campaigns">
          <Button variant="ghost" size="sm" className="gap-2 text-muted-foreground hover:text-foreground">
             <HugeiconsIcon icon={ArrowLeft02Icon} className="size-4" strokeWidth={2} />
             Back to Campaigns
          </Button>
        </Link>
        <div className="flex items-center gap-2">
           <span className="text-xs uppercase tracking-widest font-mono text-muted-foreground">Step {step} of 3</span>
        </div>
      </div>

      <div className="mt-8 flex flex-col gap-2">
        <h1 className="text-4xl font-semibold tracking-tight text-foreground">
          {step === 1 && "Campaign Setup"}
          {step === 2 && "Generative AI Scripting"}
          {step === 3 && "Avatar & Assets"}
        </h1>
        <p className="text-muted-foreground text-lg">
          {step === 1 && "Define your marketing angle and product context."}
          {step === 2 && "Transform your brief into an engaging video script natively."}
          {step === 3 && "Select the visual host that will deliver your message."}
        </p>
      </div>

      <div className="relative mt-8 rounded-[2rem] border border-border/40 bg-background/50 backdrop-blur-xl p-8 shadow-sm">
        
        {step === 1 && (
          <form onSubmit={handleNextStep1} className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="grid gap-3">
              <Label htmlFor="name" className="text-xs uppercase tracking-widest opacity-70">Campaign Name</Label>
              <Input
                id="name"
                placeholder="e.g. Q4 Black Friday Push"
                value={campaignName}
                onChange={(e: any) => setCampaignName(e.target.value)}
                className="h-12 rounded-xl text-md"
                autoFocus
              />
            </div>
            
            <div className="grid gap-3">
              <Label htmlFor="goal" className="text-xs uppercase tracking-widest opacity-70">Marketing Objective & Angle</Label>
              <Textarea
                id="goal"
                placeholder="We want to drive urgency for a 50% discount targeting Gen-Z audiences..."
                value={goal}
                onChange={(e: any) => setGoal(e.target.value)}
                className="min-h-32 rounded-xl text-md resize-none"
              />
            </div>

            <div className="flex justify-end pt-4 border-t border-border/40">
              <Button type="submit" className="rounded-full px-8 gap-2 active:scale-[0.98] transition-transform">
                Generate Script <HugeiconsIcon icon={ArrowRight02Icon} className="size-4" strokeWidth={2} />
              </Button>
            </div>
          </form>
        )}

        {step === 2 && (
          <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex flex-col md:flex-row gap-6">
              
              {/* Brief Column */}
              <div className="flex-1 grid gap-3">
                 <Label className="text-xs uppercase tracking-widest opacity-70 flex items-center gap-2">
                    <HugeiconsIcon icon={SparklesIcon} className="size-3 text-indigo-500" strokeWidth={2} />
                    AI Prompt Brief
                 </Label>
                 <Textarea
                   placeholder="Describe what the actor should say, key product hooks, and the call to action..."
                   value={brief}
                   onChange={(e: any) => setBrief(e.target.value)}
                   className="min-h-64 rounded-xl text-sm leading-relaxed"
                 />
                 <Button onClick={handleGenerateScript} disabled={isGenerating} variant="secondary" className="rounded-xl w-full">
                   {isGenerating ? <HugeiconsIcon icon={Loading02Icon} className="size-4 animate-spin" /> : "Run AI Generation"}
                 </Button>
              </div>

              {/* Output Column */}
              <div className="flex-1 grid gap-3">
                 <Label className="text-xs uppercase tracking-widest opacity-70">Output Script</Label>
                 <Textarea
                   value={generatedScriptContent}
                   onChange={(e: any) => setGeneratedScriptContent(e.target.value)}
                   placeholder="Your generated text will appear here..."
                   className="min-h-64 rounded-xl text-md leading-loose font-serif border-dashed focus-visible:border-solid bg-transparent shadow-inner"
                 />
              </div>
            </div>
            
            <div className="flex justify-between pt-4 border-t border-border/40">
              <Button variant="ghost" onClick={() => setStep(1)} className="rounded-full px-6">Back</Button>
              <Button 
                onClick={() => setStep(3)} 
                disabled={!generatedScriptContent} 
                className="rounded-full px-8 gap-2 active:scale-[0.98] transition-transform"
              >
                Select Actor <HugeiconsIcon icon={ArrowRight02Icon} className="size-4" strokeWidth={2} />
              </Button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {/* Mock Actor Selection since API might not have real data yet */}
              {[1, 2, 3, 4].map(idx => (
                 <div key={idx} className="aspect-[3/4] rounded-2xl cursor-pointer bg-neutral-100 dark:bg-neutral-800/40 border-2 border-transparent hover:border-primary transition-colors flex items-end p-3 relative overflow-hidden group">
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent z-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                    <span className="relative z-10 text-white font-medium text-sm opacity-0 group-hover:opacity-100 transition-opacity translate-y-2 group-hover:translate-y-0">Standard Model {idx}</span>
                 </div>
              ))}
            </div>

            <div className="flex justify-between pt-4 border-t border-border/40">
              <Button variant="ghost" onClick={() => setStep(2)} className="rounded-full px-6">Back</Button>
              <Button 
                onClick={finalizeCampaign} 
                disabled={isCreating} 
                className="rounded-full px-8 gap-2 active:scale-[0.98] transition-transform bg-indigo-600 hover:bg-indigo-700 text-white"
              >
                {isCreating ? <HugeiconsIcon icon={Loading02Icon} className="size-4 animate-spin" /> : <HugeiconsIcon icon={Video01Icon} className="size-4" strokeWidth={2} />}
                Generate & Launch
              </Button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
