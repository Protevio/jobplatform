import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/shared/page-header";
import { ResumeUpload } from "@/components/resume/resume-upload";
import { ResumeCard } from "@/components/resume/resume-card";
import { FileText } from "lucide-react";

export const metadata = { title: "Resume" };

export default async function ResumePage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const resumes = await db.resume.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Resume"
        description="Upload and manage your resumes"
      />

      <ResumeUpload />

      {resumes.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-12 text-center">
          <FileText className="mb-3 h-10 w-10 text-muted-foreground/40" />
          <p className="text-sm font-medium text-muted-foreground">
            No resumes uploaded yet
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Upload your resume above to get started
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {resumes.map((resume) => (
            <ResumeCard key={resume.id} resume={resume} />
          ))}
        </div>
      )}
    </div>
  );
}
