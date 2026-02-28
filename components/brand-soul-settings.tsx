"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";

export function BrandSoulSettings() {
  const [voice, setVoice] = useState("");
  const [values, setValues] = useState("");
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-white">Brand Soul</h1>
        <p className="mt-1 text-[rgb(160,160,170)]">
          Define your brand voice and values. Agents use this to align outputs.
        </p>
      </div>

      <div className="rounded-xl border border-[rgb(55,55,60)] bg-[rgb(22,22,26)] p-6">
        <h3 className="text-sm font-medium text-white">Brand Voice</h3>
        <p className="mt-1 text-xs text-[rgb(160,160,170)]">
          Describe tone, style, and personality (e.g. professional, playful, minimal).
        </p>
        <Textarea
          placeholder="e.g. Professional yet approachable. Clean, minimal language. Avoid jargon..."
          value={voice}
          onChange={(e) => setVoice(e.target.value)}
          className="mt-4 min-h-[100px]"
        />
      </div>

      <div className="rounded-xl border border-[rgb(55,55,60)] bg-[rgb(22,22,26)] p-6">
        <h3 className="text-sm font-medium text-white">Core Values</h3>
        <p className="mt-1 text-xs text-[rgb(160,160,170)]">
          List 3–5 values that define your brand (one per line).
        </p>
        <Textarea
          placeholder="e.g. Transparency, Innovation, Customer-first"
          value={values}
          onChange={(e) => setValues(e.target.value)}
          className="mt-4 min-h-[100px]"
        />
      </div>

      <div className="flex items-center gap-4">
        <Button
          type="button"
          onClick={handleSave}
          className="bg-[rgb(52,211,153)] text-[#161618] hover:bg-[rgb(52,211,153)]/90"
          aria-label="Save brand soul"
        >
          {saved ? "Saved" : "Save Brand Soul"}
        </Button>
        {saved && (
          <Badge variant="outline" className="border-neon-emerald/30 text-neon-emerald">
            Saved
          </Badge>
        )}
      </div>
    </div>
  );
}
