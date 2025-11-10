"use client";

import { useEffect, useState } from "react";

import { initializeTemplates } from "@/lib/local-storage";
import { SearchBar } from "./search-bar";
import { IconNavigation } from "./icon-navigation";
import { ProjectsSection } from "./projects-section";
import { TemplatesSection } from "./templates-section";

export default function Home() {
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    // Initialize templates on mount (no auto-redirect)
    initializeTemplates();
  }, []);

  const handleSearch = (query: string) => {
    setSearchQuery(query);
  };

  return (
    <div className="flex flex-col space-y-0 max-w-screen-xl mx-auto pb-10">
      {/* Hero Section with Search */}
      <div className="pt-12 pb-6">
        <h1 className="text-center text-4xl md:text-5xl font-bold mb-3 bg-gradient-to-r from-[#2e62cb] via-[#0073ff] to-[#3faff5] bg-clip-text text-transparent">
          오늘은 무엇을 만들어 볼까요?
        </h1>
        <p className="text-center text-muted-foreground mb-8 text-sm md:text-base">
          Turn inspiration into design in no time. Simply upload an image and let AI do the rest.
        </p>
        <SearchBar onSearch={handleSearch} />
      </div>

      {/* Icon Navigation */}
      <IconNavigation />

      {/* Templates & Projects */}
      <div className="space-y-8 mt-8">
        <TemplatesSection searchQuery={searchQuery} />
        <ProjectsSection />
      </div>
    </div>
  );
};

