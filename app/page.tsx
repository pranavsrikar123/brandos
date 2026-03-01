"use client";

import { useState } from "react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { CommandCenter } from "@/components/command-center";
import { AgentMarketplace } from "@/components/agent-marketplace";
import { DeliverablesGallery, type DeliverablesData } from "@/components/deliverables-gallery";
import { BrandSoulSettings } from "@/components/brand-soul-settings";
import { LayoutDashboard, Store, Package, Heart } from "lucide-react";

export default function Home() {
  const [tab, setTab] = useState("command");
  const [deliverables, setDeliverables] = useState<DeliverablesData | null>(null);
  const [deliverablesLoading, setDeliverablesLoading] = useState(false);

  return (
    <div className="min-h-screen bg-[#161618]">
      <header className="sticky top-0 z-50 border-b border-[rgb(55,55,60)] bg-[#161618]/95 backdrop-blur supports-[backdrop-filter]:bg-[#161618]/80">
        <div className="container mx-auto flex h-14 items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[rgb(52,211,153)]/20 text-[rgb(52,211,153)]">
              <LayoutDashboard className="h-4 w-4" aria-hidden />
            </div>
            <span className="font-semibold text-white">BrandOS</span>
          </div>
          <nav className="flex items-center gap-1">
            <Tabs value={tab} onValueChange={setTab}>
              <TabsList className="h-10 bg-transparent p-0">
                <TabsTrigger value="command" className="gap-2">
                  <LayoutDashboard className="h-3.5 w-3.5" />
                  Command Center
                </TabsTrigger>
                <TabsTrigger value="marketplace" className="gap-2">
                  <Store className="h-3.5 w-3.5" />
                  Marketplace
                </TabsTrigger>
                <TabsTrigger value="deliverables" className="gap-2">
                  <Package className="h-3.5 w-3.5" />
                  Deliverables
                </TabsTrigger>
                <TabsTrigger value="brand" className="gap-2">
                  <Heart className="h-3.5 w-3.5" />
                  Brand Soul
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </nav>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <Tabs value={tab} onValueChange={setTab}>
          <TabsContent value="command" className="mt-0">
            <CommandCenter
              onSprintStart={() => {
                setDeliverables(null);
                setDeliverablesLoading(false);
              }}
              onDeliverablesStart={() => {
                setDeliverables(null);
                setDeliverablesLoading(true);
              }}
              onDeliverables={(data) => {
                setDeliverables(data);
                setDeliverablesLoading(false);
              }}
              onViewDeliverables={() => setTab("deliverables")}
            />
          </TabsContent>
          <TabsContent value="marketplace" className="mt-0">
            <AgentMarketplace />
          </TabsContent>
          <TabsContent value="deliverables" className="mt-0">
            <DeliverablesGallery
              deliverables={deliverables}
              loading={deliverablesLoading}
            />
          </TabsContent>
          <TabsContent value="brand" className="mt-0">
            <BrandSoulSettings />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
