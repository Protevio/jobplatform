"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, useCallback } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Search, MapPin, X } from "lucide-react";

const REMOTE_OPTIONS = ["Remote", "Hybrid", "On-site"];
const TYPE_OPTIONS = ["Full-time", "Part-time", "Contract", "Internship"];

export function JobFilters() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [location, setLocation] = useState(searchParams.get("location") || "");

  const activeRemote = searchParams.get("remote");
  const activeType = searchParams.get("type");

  const updateParams = useCallback(
    (updates: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (value === null) {
          params.delete(key);
        } else {
          params.set(key, value);
        }
      }
      router.push(`/jobs?${params.toString()}`);
    },
    [router, searchParams]
  );

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    updateParams({
      q: query || null,
      location: location || null,
    });
  }

  function toggleFilter(key: string, value: string) {
    const current = searchParams.get(key);
    updateParams({ [key]: current === value ? null : value });
  }

  const hasFilters = activeRemote || activeType;

  return (
    <div className="space-y-4">
      <form onSubmit={handleSearch} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Job title, skills, or company..."
            className="pl-9"
          />
        </div>
        <div className="relative w-48">
          <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Location..."
            className="pl-9"
          />
        </div>
        <Button type="submit">Search</Button>
      </form>

      <div className="flex flex-wrap items-center gap-2">
        {REMOTE_OPTIONS.map((opt) => (
          <Badge
            key={opt}
            variant={activeRemote === opt.toLowerCase() ? "default" : "outline"}
            className="cursor-pointer"
            onClick={() => toggleFilter("remote", opt.toLowerCase())}
          >
            {opt}
          </Badge>
        ))}
        <span className="text-muted-foreground">|</span>
        {TYPE_OPTIONS.map((opt) => (
          <Badge
            key={opt}
            variant={
              activeType === opt.toLowerCase().replace("-", "_")
                ? "default"
                : "outline"
            }
            className="cursor-pointer"
            onClick={() =>
              toggleFilter("type", opt.toLowerCase().replace("-", "_"))
            }
          >
            {opt}
          </Badge>
        ))}
        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            className="h-6 text-xs"
            onClick={() => updateParams({ remote: null, type: null })}
          >
            <X className="mr-1 h-3 w-3" /> Clear
          </Button>
        )}
      </div>
    </div>
  );
}
