interface UserProfile {
  skills: string[];
  yearsExperience?: number | null;
  desiredRole?: string | null;
  location?: string | null;
  remotePreference?: string | null;
  desiredSalaryMin?: number | null;
  desiredSalaryMax?: number | null;
}

interface JobData {
  title: string;
  skills: string[];
  requirements: string[];
  experienceLevel?: string | null;
  location: string;
  remote: string;
  salaryMin?: number | null;
  salaryMax?: number | null;
}

export interface MatchResult {
  score: number;
  breakdown: {
    skillMatch: number;
    experienceMatch: number;
    locationMatch: number;
    salaryMatch: number;
  };
}

export function calculateMatchScore(user: UserProfile, job: JobData): MatchResult {
  const skillMatch = calculateSkillMatch(user.skills, job.skills, job.requirements);
  const experienceMatch = calculateExperienceMatch(user.yearsExperience, job.experienceLevel);
  const locationMatch = calculateLocationMatch(user.location, user.remotePreference, job.location, job.remote);
  const salaryMatch = calculateSalaryMatch(user.desiredSalaryMin, user.desiredSalaryMax, job.salaryMin, job.salaryMax);

  const score = Math.round(
    skillMatch * 0.4 +
    experienceMatch * 0.2 +
    locationMatch * 0.2 +
    salaryMatch * 0.2
  );

  return {
    score: Math.min(100, Math.max(0, score)),
    breakdown: {
      skillMatch: Math.round(skillMatch),
      experienceMatch: Math.round(experienceMatch),
      locationMatch: Math.round(locationMatch),
      salaryMatch: Math.round(salaryMatch),
    },
  };
}

function calculateSkillMatch(userSkills: string[], jobSkills: string[], requirements: string[]): number {
  if (userSkills.length === 0) return 50; // No skills data, neutral score

  const normalizedUserSkills = new Set(userSkills.map((s) => s.toLowerCase()));

  // Combine job skills and extracted skills from requirements
  const allJobSkills = new Set([
    ...jobSkills.map((s) => s.toLowerCase()),
    ...extractSkillsFromText(requirements.join(" ")),
  ]);

  if (allJobSkills.size === 0) return 60; // No job skills specified, slightly positive

  const intersection = [...normalizedUserSkills].filter((s) => allJobSkills.has(s));
  const union = new Set([...normalizedUserSkills, ...allJobSkills]);

  // Jaccard similarity scaled to 100
  const jaccard = intersection.length / union.size;
  // Also consider coverage: what % of job skills does user have
  const coverage = intersection.length / allJobSkills.size;

  return (jaccard * 40 + coverage * 60);
}

function calculateExperienceMatch(userYears?: number | null, jobLevel?: string | null): number {
  if (!userYears || !jobLevel) return 70; // No data, neutral-positive

  const levelYears: Record<string, [number, number]> = {
    ENTRY: [0, 2],
    MID: [2, 5],
    SENIOR: [5, 10],
    LEAD: [8, 15],
    EXECUTIVE: [12, 30],
  };

  const range = levelYears[jobLevel];
  if (!range) return 70;

  if (userYears >= range[0] && userYears <= range[1]) return 100;
  if (userYears > range[1]) return 80; // Overqualified
  // Under-qualified
  const gap = range[0] - userYears;
  return Math.max(20, 100 - gap * 20);
}

function calculateLocationMatch(
  userLocation?: string | null,
  userRemotePref?: string | null,
  jobLocation?: string,
  jobRemote?: string
): number {
  // If job is remote and user wants remote, perfect match
  if (jobRemote === "REMOTE" && (userRemotePref === "REMOTE" || userRemotePref === "FLEXIBLE")) {
    return 100;
  }

  // If user wants remote but job is onsite
  if (userRemotePref === "REMOTE" && jobRemote === "ONSITE") return 30;

  // Location comparison
  if (userLocation && jobLocation) {
    const userLoc = userLocation.toLowerCase();
    const jobLoc = jobLocation.toLowerCase();

    if (jobLoc.includes(userLoc) || userLoc.includes(jobLoc)) return 100;

    // Same state/region check
    const userParts = userLoc.split(",").map((s) => s.trim());
    const jobParts = jobLoc.split(",").map((s) => s.trim());
    const commonParts = userParts.filter((p) => jobParts.some((jp) => jp.includes(p) || p.includes(jp)));
    if (commonParts.length > 0) return 70;
  }

  return 60; // Default neutral
}

function calculateSalaryMatch(
  userMin?: number | null,
  userMax?: number | null,
  jobMin?: number | null,
  jobMax?: number | null
): number {
  // No salary data
  if ((!userMin && !userMax) || (!jobMin && !jobMax)) return 70;

  const uMin = userMin || 0;
  const uMax = userMax || Infinity;
  const jMin = jobMin || 0;
  const jMax = jobMax || Infinity;

  // Check overlap
  const overlapMin = Math.max(uMin, jMin);
  const overlapMax = Math.min(uMax, jMax);

  if (overlapMin <= overlapMax) {
    // There is overlap
    const overlapRange = overlapMax - overlapMin;
    const userRange = uMax === Infinity ? overlapRange : uMax - uMin;
    const coverage = userRange > 0 ? overlapRange / userRange : 1;
    return Math.round(60 + coverage * 40);
  }

  // No overlap — how far apart
  const gap = jMax < uMin ? uMin - jMax : jMin - uMax;
  const reference = uMin || jMin || 50000;
  const gapPercent = gap / reference;

  return Math.max(10, Math.round(70 * (1 - gapPercent)));
}

function extractSkillsFromText(text: string): string[] {
  const commonSkills = [
    "javascript", "typescript", "python", "java", "react", "node.js", "sql",
    "aws", "docker", "kubernetes", "git", "css", "html", "angular", "vue",
    "mongodb", "postgresql", "redis", "graphql", "rest", "agile", "scrum",
  ];
  const lower = text.toLowerCase();
  return commonSkills.filter((skill) => lower.includes(skill));
}
