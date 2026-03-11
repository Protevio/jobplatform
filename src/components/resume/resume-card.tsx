"use client";

import { FileText, Star, Trash2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { setDefaultResume, deleteResume } from "@/lib/actions/resume";
import { formatDate } from "@/lib/format";
import { useState } from "react";
import { useRouter } from "next/navigation";

interface ResumeCardProps {
  resume: {
    id: string;
    fileName: string;
    fileSize: number;
    isDefault: boolean;
    skills: string[];
    createdAt: Date;
  };
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function ResumeCard({ resume }: ResumeCardProps) {
  const router = useRouter();
  const [loading, setLoading] = useState<string | null>(null);

  async function handleSetDefault() {
    setLoading("default");
    await setDefaultResume(resume.id);
    setLoading(null);
    router.refresh();
  }

  async function handleDelete() {
    setLoading("delete");
    await deleteResume(resume.id);
    setLoading(null);
    router.refresh();
  }

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-start gap-4">
          <div className="rounded-lg bg-primary/10 p-3">
            <FileText className="h-6 w-6 text-primary" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h3 className="truncate text-sm font-medium">{resume.fileName}</h3>
              {resume.isDefault && (
                <Badge variant="secondary" className="shrink-0 bg-primary/10 text-primary">
                  Default
                </Badge>
              )}
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {formatFileSize(resume.fileSize)} &middot; {formatDate(resume.createdAt)}
            </p>
            {resume.skills.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {resume.skills.slice(0, 8).map((skill) => (
                  <Badge key={skill} variant="outline" className="text-xs font-normal">
                    {skill}
                  </Badge>
                ))}
                {resume.skills.length > 8 && (
                  <Badge variant="outline" className="text-xs font-normal text-muted-foreground">
                    +{resume.skills.length - 8} more
                  </Badge>
                )}
              </div>
            )}
          </div>
          <div className="flex shrink-0 gap-1">
            {!resume.isDefault && (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={handleSetDefault}
                disabled={loading !== null}
                title="Set as default"
              >
                {loading === "default" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Star className="h-4 w-4" />
                )}
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-destructive hover:text-destructive"
              onClick={handleDelete}
              disabled={loading !== null}
              title="Delete resume"
            >
              {loading === "delete" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4" />
              )}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
