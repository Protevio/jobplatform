import axios from "axios";

interface JSearchJob {
  job_id: string;
  job_title: string;
  employer_name: string;
  employer_logo: string | null;
  job_city: string;
  job_state: string;
  job_country: string;
  job_description: string;
  job_is_remote: boolean;
  job_employment_type: string;
  job_min_salary: number | null;
  job_max_salary: number | null;
  job_salary_currency: string;
  job_required_skills: string[] | null;
  job_highlights?: {
    Qualifications?: string[];
    Responsibilities?: string[];
    Benefits?: string[];
  };
  job_posted_at_datetime_utc: string;
  job_apply_link: string;
  job_experience_in_place_of_education?: boolean;
  job_required_experience?: {
    experience_mentioned: boolean;
    required_experience_in_months: number | null;
  };
}

export interface NormalizedJob {
  externalId: string;
  source: "JSEARCH";
  sourceUrl: string;
  title: string;
  company: string;
  companyLogo: string | null;
  location: string;
  remote: "REMOTE" | "ONSITE" | "HYBRID" | "FLEXIBLE";
  description: string;
  requirements: string[];
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string;
  employmentType: "FULL_TIME" | "PART_TIME" | "CONTRACT" | "INTERNSHIP" | "FREELANCE";
  experienceLevel: "ENTRY" | "MID" | "SENIOR" | "LEAD" | "EXECUTIVE" | null;
  skills: string[];
  benefits: string[];
  postedAt: Date | null;
}

const RAPIDAPI_KEY = process.env.RAPIDAPI_KEY;

export async function searchJobs(params: {
  query: string;
  location?: string;
  page?: number;
  remote?: boolean;
  datePosted?: string;
  employmentType?: string;
}): Promise<{ jobs: NormalizedJob[]; totalResults: number }> {
  if (!RAPIDAPI_KEY) {
    return { jobs: getSampleJobs(), totalResults: 10 };
  }

  try {
    const searchQuery = params.location
      ? `${params.query} in ${params.location}`
      : params.query;

    const response = await axios.get("https://jsearch.p.rapidapi.com/search", {
      headers: {
        "X-RapidAPI-Key": RAPIDAPI_KEY,
        "X-RapidAPI-Host": "jsearch.p.rapidapi.com",
      },
      params: {
        query: searchQuery,
        page: params.page?.toString() || "1",
        num_pages: "1",
        ...(params.remote !== undefined && { remote_jobs_only: params.remote }),
        ...(params.datePosted && { date_posted: params.datePosted }),
        ...(params.employmentType && { employment_types: params.employmentType }),
      },
    });

    const data = response.data;
    const jobs = (data.data || []).map(normalizeJSearchJob);

    return {
      jobs,
      totalResults: data.total || jobs.length,
    };
  } catch (error) {
    console.error("JSearch API error:", error);
    return { jobs: getSampleJobs(), totalResults: 10 };
  }
}

export async function getJobDetails(jobId: string): Promise<NormalizedJob | null> {
  if (!RAPIDAPI_KEY) {
    return getSampleJobs().find((j) => j.externalId === jobId) || null;
  }

  try {
    const response = await axios.get("https://jsearch.p.rapidapi.com/job-details", {
      headers: {
        "X-RapidAPI-Key": RAPIDAPI_KEY,
        "X-RapidAPI-Host": "jsearch.p.rapidapi.com",
      },
      params: { job_id: jobId },
    });

    const data = response.data?.data?.[0];
    return data ? normalizeJSearchJob(data) : null;
  } catch {
    return null;
  }
}

function normalizeJSearchJob(job: JSearchJob): NormalizedJob {
  const location = [job.job_city, job.job_state, job.job_country]
    .filter(Boolean)
    .join(", ");

  return {
    externalId: job.job_id,
    source: "JSEARCH",
    sourceUrl: job.job_apply_link,
    title: job.job_title,
    company: job.employer_name,
    companyLogo: job.employer_logo,
    location: location || "Not specified",
    remote: job.job_is_remote ? "REMOTE" : "ONSITE",
    description: job.job_description || "",
    requirements: job.job_highlights?.Qualifications || [],
    salaryMin: job.job_min_salary ? Math.round(job.job_min_salary) : null,
    salaryMax: job.job_max_salary ? Math.round(job.job_max_salary) : null,
    salaryCurrency: job.job_salary_currency || "USD",
    employmentType: mapEmploymentType(job.job_employment_type),
    experienceLevel: estimateExperienceLevel(job),
    skills: job.job_required_skills || [],
    benefits: job.job_highlights?.Benefits || [],
    postedAt: job.job_posted_at_datetime_utc
      ? new Date(job.job_posted_at_datetime_utc)
      : null,
  };
}

function mapEmploymentType(type: string): NormalizedJob["employmentType"] {
  const t = type?.toUpperCase() || "";
  if (t.includes("FULL")) return "FULL_TIME";
  if (t.includes("PART")) return "PART_TIME";
  if (t.includes("CONTRACT") || t.includes("TEMP")) return "CONTRACT";
  if (t.includes("INTERN")) return "INTERNSHIP";
  return "FULL_TIME";
}

function estimateExperienceLevel(job: JSearchJob): NormalizedJob["experienceLevel"] {
  const months = job.job_required_experience?.required_experience_in_months;
  if (months === null || months === undefined) return null;
  if (months <= 24) return "ENTRY";
  if (months <= 60) return "MID";
  if (months <= 120) return "SENIOR";
  return "LEAD";
}

function getSampleJobs(): NormalizedJob[] {
  return [
    {
      externalId: "sample-1",
      source: "JSEARCH",
      sourceUrl: "#",
      title: "Senior Frontend Developer",
      company: "TechCorp",
      companyLogo: null,
      location: "San Francisco, CA",
      remote: "HYBRID",
      description: "We're looking for a Senior Frontend Developer to join our team and build world-class web applications using React, TypeScript, and modern web technologies. You'll work closely with our design and backend teams to deliver exceptional user experiences.\n\nResponsibilities:\n- Build and maintain complex web applications\n- Collaborate with designers and backend engineers\n- Mentor junior developers\n- Participate in code reviews and architectural decisions",
      requirements: ["5+ years of React experience", "TypeScript proficiency", "Experience with Next.js", "Strong CSS skills"],
      salaryMin: 140000,
      salaryMax: 190000,
      salaryCurrency: "USD",
      employmentType: "FULL_TIME",
      experienceLevel: "SENIOR",
      skills: ["React", "TypeScript", "Next.js", "CSS", "JavaScript", "Git", "REST", "GraphQL"],
      benefits: ["Health insurance", "401k matching", "Remote flexibility", "Learning budget"],
      postedAt: new Date(Date.now() - 2 * 86400000),
    },
    {
      externalId: "sample-2",
      source: "JSEARCH",
      sourceUrl: "#",
      title: "Full Stack Engineer",
      company: "StartupXYZ",
      companyLogo: null,
      location: "New York, NY",
      remote: "REMOTE",
      description: "Join our fast-growing startup as a Full Stack Engineer. You'll have the opportunity to work on all parts of our platform, from frontend interfaces to backend services and database design.",
      requirements: ["3+ years full-stack experience", "Node.js and React", "SQL databases", "Cloud services (AWS/GCP)"],
      salaryMin: 120000,
      salaryMax: 160000,
      salaryCurrency: "USD",
      employmentType: "FULL_TIME",
      experienceLevel: "MID",
      skills: ["React", "Node.js", "PostgreSQL", "AWS", "TypeScript", "Docker"],
      benefits: ["Equity", "Unlimited PTO", "Remote-first"],
      postedAt: new Date(Date.now() - 1 * 86400000),
    },
    {
      externalId: "sample-3",
      source: "JSEARCH",
      sourceUrl: "#",
      title: "Data Scientist",
      company: "DataDriven Inc",
      companyLogo: null,
      location: "Boston, MA",
      remote: "ONSITE",
      description: "We're seeking a Data Scientist to analyze large datasets and build predictive models that drive business decisions. You'll work with cross-functional teams to identify opportunities for data-driven improvements.",
      requirements: ["MS in Statistics or related field", "Python proficiency", "Experience with ML frameworks", "SQL expertise"],
      salaryMin: 110000,
      salaryMax: 150000,
      salaryCurrency: "USD",
      employmentType: "FULL_TIME",
      experienceLevel: "MID",
      skills: ["Python", "Machine Learning", "SQL", "Pandas", "TensorFlow", "Data Analysis"],
      benefits: ["Health insurance", "Conference budget", "Gym membership"],
      postedAt: new Date(Date.now() - 3 * 86400000),
    },
    {
      externalId: "sample-4",
      source: "JSEARCH",
      sourceUrl: "#",
      title: "DevOps Engineer",
      company: "CloudScale",
      companyLogo: null,
      location: "Austin, TX",
      remote: "REMOTE",
      description: "Looking for an experienced DevOps Engineer to manage our cloud infrastructure and CI/CD pipelines. You'll ensure high availability and scalability of our production systems.",
      requirements: ["AWS/GCP experience", "Kubernetes", "Terraform", "CI/CD pipelines"],
      salaryMin: 130000,
      salaryMax: 175000,
      salaryCurrency: "USD",
      employmentType: "FULL_TIME",
      experienceLevel: "SENIOR",
      skills: ["AWS", "Kubernetes", "Docker", "Terraform", "Jenkins", "Linux", "Python"],
      benefits: ["Stock options", "Remote-first", "Learning stipend"],
      postedAt: new Date(Date.now() - 5 * 86400000),
    },
    {
      externalId: "sample-5",
      source: "JSEARCH",
      sourceUrl: "#",
      title: "Product Designer",
      company: "DesignCo",
      companyLogo: null,
      location: "Los Angeles, CA",
      remote: "HYBRID",
      description: "Join our design team as a Product Designer. You'll create intuitive, beautiful experiences for our SaaS platform, working from research through to final UI implementation.",
      requirements: ["3+ years product design", "Figma proficiency", "User research experience", "Design system experience"],
      salaryMin: 100000,
      salaryMax: 140000,
      salaryCurrency: "USD",
      employmentType: "FULL_TIME",
      experienceLevel: "MID",
      skills: ["Figma", "Adobe XD", "Prototyping", "User Research", "CSS", "HTML"],
      benefits: ["Creative freedom", "Flexible hours", "Health insurance"],
      postedAt: new Date(Date.now() - 1 * 86400000),
    },
    {
      externalId: "sample-6",
      source: "JSEARCH",
      sourceUrl: "#",
      title: "Junior Software Developer",
      company: "LearnTech",
      companyLogo: null,
      location: "Chicago, IL",
      remote: "ONSITE",
      description: "Great opportunity for a junior developer to grow their career. You'll work alongside senior engineers on our education platform, building features that help millions of students learn.",
      requirements: ["CS degree or bootcamp", "Basic JavaScript/Python", "Eager to learn", "Team player"],
      salaryMin: 65000,
      salaryMax: 85000,
      salaryCurrency: "USD",
      employmentType: "FULL_TIME",
      experienceLevel: "ENTRY",
      skills: ["JavaScript", "Python", "HTML", "CSS", "Git"],
      benefits: ["Mentorship program", "Education budget", "Career growth"],
      postedAt: new Date(Date.now() - 2 * 86400000),
    },
    {
      externalId: "sample-7",
      source: "JSEARCH",
      sourceUrl: "#",
      title: "Marketing Manager",
      company: "GrowthCo",
      companyLogo: null,
      location: "Miami, FL",
      remote: "REMOTE",
      description: "We need a Marketing Manager to lead our digital marketing efforts. You'll develop and execute marketing strategies across multiple channels to drive brand awareness and customer acquisition.",
      requirements: ["5+ years marketing experience", "Digital marketing expertise", "Analytics skills", "Team management"],
      salaryMin: 90000,
      salaryMax: 120000,
      salaryCurrency: "USD",
      employmentType: "FULL_TIME",
      experienceLevel: "SENIOR",
      skills: ["Marketing", "SEO", "Google Analytics", "HubSpot", "Content Strategy", "Social Media"],
      benefits: ["Performance bonus", "Remote work", "Professional development"],
      postedAt: new Date(Date.now() - 4 * 86400000),
    },
    {
      externalId: "sample-8",
      source: "JSEARCH",
      sourceUrl: "#",
      title: "Backend Engineer (Python)",
      company: "FinTech Solutions",
      companyLogo: null,
      location: "Seattle, WA",
      remote: "HYBRID",
      description: "Build robust backend services for our financial technology platform. You'll design APIs, optimize database queries, and ensure the reliability of systems that handle millions of transactions.",
      requirements: ["4+ years Python experience", "Django or FastAPI", "PostgreSQL", "API design"],
      salaryMin: 135000,
      salaryMax: 180000,
      salaryCurrency: "USD",
      employmentType: "FULL_TIME",
      experienceLevel: "SENIOR",
      skills: ["Python", "Django", "FastAPI", "PostgreSQL", "Redis", "Docker", "AWS"],
      benefits: ["Competitive equity", "Health & dental", "401k match"],
      postedAt: new Date(Date.now() - 1 * 86400000),
    },
    {
      externalId: "sample-9",
      source: "JSEARCH",
      sourceUrl: "#",
      title: "UX Researcher",
      company: "UserFirst",
      companyLogo: null,
      location: "Denver, CO",
      remote: "REMOTE",
      description: "Lead user research initiatives to inform product decisions. You'll plan and conduct research studies, synthesize findings, and present actionable insights to product and design teams.",
      requirements: ["3+ years UX research", "Mixed methods research", "Strong communication", "Research tools proficiency"],
      salaryMin: 95000,
      salaryMax: 130000,
      salaryCurrency: "USD",
      employmentType: "FULL_TIME",
      experienceLevel: "MID",
      skills: ["User Research", "Usability Testing", "Data Analysis", "Figma", "Survey Design"],
      benefits: ["Research conference budget", "Remote-first", "Flexible schedule"],
      postedAt: new Date(Date.now() - 6 * 86400000),
    },
    {
      externalId: "sample-10",
      source: "JSEARCH",
      sourceUrl: "#",
      title: "Project Manager",
      company: "ConsultPro",
      companyLogo: null,
      location: "Washington, DC",
      remote: "ONSITE",
      description: "Manage complex technology projects for our enterprise clients. You'll oversee project timelines, budgets, and stakeholder communications while ensuring successful delivery.",
      requirements: ["PMP certification preferred", "5+ years PM experience", "Agile/Scrum", "Stakeholder management"],
      salaryMin: 100000,
      salaryMax: 135000,
      salaryCurrency: "USD",
      employmentType: "FULL_TIME",
      experienceLevel: "SENIOR",
      skills: ["Project Management", "Agile", "Scrum", "Jira", "Stakeholder Management", "Budgeting"],
      benefits: ["Professional development", "Health insurance", "Bonus program"],
      postedAt: new Date(Date.now() - 3 * 86400000),
    },
  ];
}
