import fs from "fs";
import pdf from "pdf-parse";

const COMMON_SKILLS = [
  "JavaScript", "TypeScript", "Python", "Java", "C#", "C++", "Go", "Rust", "Ruby", "PHP",
  "Swift", "Kotlin", "Scala", "R", "MATLAB", "SQL", "HTML", "CSS", "Sass", "LESS",
  "React", "Next.js", "Vue", "Angular", "Svelte", "Node.js", "Express", "Django", "Flask",
  "Spring", "Laravel", "Rails", "ASP.NET", ".NET", "FastAPI", "NestJS", "Remix",
  "PostgreSQL", "MySQL", "MongoDB", "Redis", "Elasticsearch", "DynamoDB", "SQLite",
  "Firebase", "Supabase", "Prisma", "GraphQL", "REST", "gRPC",
  "AWS", "Azure", "GCP", "Docker", "Kubernetes", "Terraform", "CI/CD", "Jenkins",
  "GitHub Actions", "GitLab CI", "CircleCI", "Ansible", "Puppet",
  "Git", "Linux", "Bash", "PowerShell", "Nginx", "Apache",
  "TailwindCSS", "Bootstrap", "Material UI", "Chakra UI", "Styled Components",
  "Jest", "Cypress", "Playwright", "Selenium", "Mocha", "Pytest",
  "Figma", "Sketch", "Adobe XD", "Photoshop", "Illustrator",
  "Agile", "Scrum", "Kanban", "Jira", "Confluence", "Notion",
  "Machine Learning", "Deep Learning", "TensorFlow", "PyTorch", "NLP",
  "Data Analysis", "Pandas", "NumPy", "Tableau", "Power BI", "Excel",
  "Product Management", "Project Management", "Leadership", "Communication",
  "Problem Solving", "Critical Thinking", "Teamwork", "Time Management",
  "Sales", "Marketing", "SEO", "Google Analytics", "HubSpot", "Salesforce",
  "Accounting", "Financial Analysis", "Budgeting", "Forecasting",
  "Customer Service", "Technical Support", "Documentation", "Technical Writing",
];

export async function parseResume(filePath: string) {
  const buffer = fs.readFileSync(filePath);
  const data = await pdf(buffer);
  const rawText = data.text;

  const skills = extractSkills(rawText);

  return {
    rawText,
    skills,
    parsedContent: {
      pages: data.numpages,
      textLength: rawText.length,
    },
  };
}

function extractSkills(text: string): string[] {
  const normalizedText = text.toLowerCase();
  const found: string[] = [];

  for (const skill of COMMON_SKILLS) {
    const pattern = skill.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`\\b${pattern}\\b`, "i");
    if (regex.test(normalizedText)) {
      found.push(skill);
    }
  }

  return [...new Set(found)];
}
