import Anthropic from "@anthropic-ai/sdk";

export interface TailorResult {
  tailoredSummary: string;
  tailoredSkills: string[];
  tailoredExperience: string;
  suggestions: Array<{
    section: string;
    original: string;
    modified: string;
    reason: string;
  }>;
  matchScore: number;
  keywords: string[];
}

const client = process.env.ANTHROPIC_API_KEY
  ? new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
  : null;

export async function tailorResume(
  resumeText: string,
  jobTitle: string,
  jobDescription: string,
  jobSkills: string[],
  jobRequirements: string[]
): Promise<TailorResult> {
  if (!client) {
    return generateFallbackTailorResult(resumeText, jobSkills);
  }

  const message = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 4096,
    messages: [
      {
        role: "user",
        content: `You are a professional resume tailoring assistant. Analyze the resume and job posting below, then provide specific modifications to make the resume a stronger match.

RESUME TEXT:
${resumeText}

JOB TITLE: ${jobTitle}

JOB DESCRIPTION:
${jobDescription}

REQUIRED SKILLS: ${jobSkills.join(", ")}

REQUIREMENTS: ${jobRequirements.join("; ")}

Respond with ONLY valid JSON in this exact format:
{
  "tailoredSummary": "A rewritten professional summary (2-3 sentences) optimized for this specific job",
  "tailoredSkills": ["list", "of", "skills", "reordered", "with", "missing", "relevant", "skills", "added"],
  "tailoredExperience": "Key experience bullet points rewritten to emphasize relevant achievements",
  "suggestions": [
    {
      "section": "Summary|Skills|Experience|Education",
      "original": "original text from resume",
      "modified": "suggested replacement text",
      "reason": "why this change improves the match"
    }
  ],
  "matchScore": 85,
  "keywords": ["important", "keywords", "from", "job", "posting", "to", "include"]
}`,
      },
    ],
  });

  try {
    const content = message.content[0];
    if (content.type !== "text") throw new Error("Unexpected response type");

    const jsonMatch = content.text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("No JSON found in response");

    return JSON.parse(jsonMatch[0]) as TailorResult;
  } catch {
    return generateFallbackTailorResult(resumeText, jobSkills);
  }
}

function generateFallbackTailorResult(
  resumeText: string,
  jobSkills: string[]
): TailorResult {
  const resumeWords = resumeText.toLowerCase().split(/\s+/);
  const matchedSkills = jobSkills.filter((skill) =>
    resumeWords.some((w) => w.includes(skill.toLowerCase()))
  );
  const missingSkills = jobSkills.filter(
    (skill) => !resumeWords.some((w) => w.includes(skill.toLowerCase()))
  );

  return {
    tailoredSummary:
      "Configure your ANTHROPIC_API_KEY environment variable to enable AI-powered resume tailoring.",
    tailoredSkills: [...matchedSkills, ...missingSkills],
    tailoredExperience: resumeText.slice(0, 500),
    suggestions: [
      {
        section: "Skills",
        original: matchedSkills.join(", ") || "Current skills",
        modified: [...matchedSkills, ...missingSkills].join(", "),
        reason: `Add missing keywords: ${missingSkills.join(", ") || "none"}`,
      },
    ],
    matchScore: Math.round((matchedSkills.length / Math.max(jobSkills.length, 1)) * 100),
    keywords: jobSkills,
  };
}
