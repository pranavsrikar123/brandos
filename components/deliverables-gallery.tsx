"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Copy, Check, Download, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export interface WireframeData {
  hero?: { headline?: string; subheadline?: string; ctaText?: string };
  socialProof?: { metric?: string; description?: string }[];
  features?: { title?: string; description?: string }[];
  finalCta?: { headline?: string; buttonText?: string };
}

export interface DeliverablesData {
  taglines: string[];
  logoSvg: string;
  wireframe: WireframeData;
}

export interface DeliverablesGalleryProps {
  deliverables: DeliverablesData | null;
  loading?: boolean;
}

function TaglineCard({ tagline, index }: { tagline: string; index: number }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(tagline);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className={cn(
        "flex items-center justify-between gap-4 rounded-lg border px-4 py-3 transition-colors",
        index === 0
          ? "border-[rgb(52,211,153)]/40 bg-[rgb(28,28,32)]"
          : "border-[rgb(55,55,60)] bg-[rgb(25,25,28)]"
      )}
    >
      <div className="flex min-w-0 items-center gap-2">
        {index === 0 && (
          <Badge className="shrink-0 border-[rgb(52,211,153)]/50 bg-[rgb(52,211,153)]/10 text-[rgb(52,211,153)] text-[10px]">
            Recommended
          </Badge>
        )}
        <span className="truncate text-sm text-white">{tagline}</span>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={copy}
        aria-label="Copy tagline"
        className="h-7 w-7 shrink-0 p-0"
      >
        {copied ? (
          <Check className="h-3.5 w-3.5 text-[rgb(52,211,153)]" aria-hidden />
        ) : (
          <Copy className="h-3.5 w-3.5 text-[rgb(160,160,170)]" aria-hidden />
        )}
      </Button>
    </div>
  );
}

function LogoSection({ svg }: { svg: string }) {
  const download = () => {
    const blob = new Blob([svg], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "logo.svg";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col items-center gap-6 rounded-xl border border-[rgb(55,55,60)] bg-[rgb(18,18,20)] p-8">
      <div
        className="overflow-hidden rounded-lg"
        dangerouslySetInnerHTML={{ __html: svg }}
      />
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={download}
        className="gap-2 border-[rgb(55,55,60)] text-[rgb(160,160,170)] hover:text-white"
      >
        <Download className="h-3.5 w-3.5" aria-hidden />
        Download SVG
      </Button>
    </div>
  );
}

function WireframePreview({ wireframe }: { wireframe: WireframeData }) {
  const hero = wireframe.hero ?? {};
  const socialProof = (wireframe.socialProof ?? []).slice(0, 3);
  const features = (wireframe.features ?? []).slice(0, 4);
  const finalCta = wireframe.finalCta ?? {};

  return (
    <div className="overflow-hidden rounded-xl border border-[rgb(55,55,60)]">
      {/* Browser chrome */}
      <div className="flex items-center gap-1.5 border-b border-[rgb(55,55,60)] bg-[rgb(28,28,32)] px-4 py-2.5">
        <div className="h-2.5 w-2.5 rounded-full bg-[rgb(244,63,94)]" />
        <div className="h-2.5 w-2.5 rounded-full bg-[rgb(245,158,11)]" />
        <div className="h-2.5 w-2.5 rounded-full bg-[rgb(52,211,153)]" />
        <div className="ml-4 flex-1 rounded bg-[rgb(35,35,38)] px-3 py-0.5 text-xs text-[rgb(100,100,110)]">
          landing.brandos.io
        </div>
      </div>

      {/* Page preview — light background to simulate a real webpage */}
      <div className="max-h-[520px] overflow-y-auto bg-[#f8f8fa]">
        {/* Hero */}
        <section className="border-b border-gray-200 px-8 py-10 text-center">
          <h1 className="text-xl font-bold leading-tight text-gray-900">
            {hero.headline ?? "Your Headline Here"}
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            {hero.subheadline ?? "A compelling subheadline goes here."}
          </p>
          <button className="mt-5 rounded-lg bg-[rgb(52,211,153)] px-6 py-2 text-xs font-semibold text-[#161618]">
            {hero.ctaText ?? "Get Started"}
          </button>
        </section>

        {/* Social Proof */}
        {socialProof.length > 0 && (
          <section className="border-b border-gray-200 px-8 py-6">
            <div className="grid grid-cols-3 gap-4 text-center">
              {socialProof.map((item, i) => (
                <div key={i}>
                  <p className="text-lg font-bold text-gray-900">
                    {item.metric}
                  </p>
                  <p className="text-xs text-gray-400">{item.description}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Features */}
        {features.length > 0 && (
          <section className="border-b border-gray-200 px-8 py-6">
            <p className="mb-4 text-center text-[10px] font-semibold uppercase tracking-widest text-gray-400">
              Features
            </p>
            <div className="grid grid-cols-2 gap-3">
              {features.map((feat, i) => (
                <div
                  key={i}
                  className="rounded-lg border border-gray-200 bg-white p-3"
                >
                  <p className="text-xs font-semibold text-gray-900">
                    {feat.title}
                  </p>
                  <p className="mt-0.5 text-xs text-gray-400">
                    {feat.description}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Final CTA */}
        {(finalCta.headline || finalCta.buttonText) && (
          <section className="bg-gray-50 px-8 py-10 text-center">
            <h2 className="text-base font-bold text-gray-900">
              {finalCta.headline ?? "Ready to get started?"}
            </h2>
            <button className="mt-4 rounded-lg bg-[rgb(52,211,153)] px-6 py-2 text-xs font-semibold text-[#161618]">
              {finalCta.buttonText ?? "Start Now"}
            </button>
          </section>
        )}
      </div>
    </div>
  );
}

export function DeliverablesGallery({
  deliverables,
  loading,
}: DeliverablesGalleryProps) {
  const [activeTab, setActiveTab] = useState("taglines");

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-white">
            Deliverables Gallery
          </h1>
          <p className="mt-1 text-[rgb(160,160,170)]">
            Generating your deliverables...
          </p>
        </div>
        <div className="flex items-center justify-center rounded-xl border border-[rgb(55,55,60)] bg-[rgb(22,22,26)] py-24">
          <div className="flex flex-col items-center gap-3">
            <Loader2
              className="h-8 w-8 animate-spin text-[rgb(52,211,153)]"
              aria-hidden
            />
            <p className="text-sm text-[rgb(160,160,170)]">
              Compiling deliverables with AI...
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!deliverables) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-white">
            Deliverables Gallery
          </h1>
          <p className="mt-1 text-[rgb(160,160,170)]">
            Outputs from your completed sprints. Run a sprint to see results
            here.
          </p>
        </div>
        <div className="flex items-center justify-center rounded-xl border border-dashed border-[rgb(55,55,60)] bg-[rgb(22,22,26)] py-24">
          <p className="text-[rgb(100,100,110)]">
            No deliverables yet — run a sprint first.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-white">
          Deliverables Gallery
        </h1>
        <p className="mt-1 text-[rgb(160,160,170)]">
          AI-generated outputs from your latest sprint.
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="taglines">Taglines</TabsTrigger>
          <TabsTrigger value="logo">Logo Concept</TabsTrigger>
          <TabsTrigger value="wireframe">Wireframe</TabsTrigger>
        </TabsList>

        <TabsContent value="taglines">
          <div className="rounded-xl border border-[rgb(55,55,60)] bg-[rgb(22,22,26)] p-6">
            <h2 className="text-sm font-medium text-white">Brand Taglines</h2>
            <p className="mt-1 text-xs text-[rgb(160,160,170)]">
              Generated by Copy-Agent. Click the copy icon to use any tagline.
            </p>
            <div className="mt-4 space-y-2">
              {deliverables.taglines.map((t, i) => (
                <TaglineCard key={i} tagline={t} index={i} />
              ))}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="logo">
          <div className="rounded-xl border border-[rgb(55,55,60)] bg-[rgb(22,22,26)] p-6">
            <h2 className="text-sm font-medium text-white">Logo Concept</h2>
            <p className="mt-1 text-xs text-[rgb(160,160,170)]">
              Generated by Design-Agent. SVG format, scalable to any size.
            </p>
            <div className="mt-4">
              <LogoSection svg={deliverables.logoSvg} />
            </div>
          </div>
        </TabsContent>

        <TabsContent value="wireframe">
          <div className="rounded-xl border border-[rgb(55,55,60)] bg-[rgb(22,22,26)] p-6">
            <h2 className="text-sm font-medium text-white">
              Landing Page Wireframe
            </h2>
            <p className="mt-1 text-xs text-[rgb(160,160,170)]">
              Generated by Funnel-Agent. Preview of the proposed landing page
              structure.
            </p>
            <div className="mt-4">
              <WireframePreview wireframe={deliverables.wireframe} />
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
