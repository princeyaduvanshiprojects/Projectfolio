export const DEFAULT_ACADEMIC_PROGRAMS = [
  "B.Tech",
  "B.E.",
  "M.Tech",
  "M.E.",
  "Diploma Engineering",
  "BCA",
  "MCA",
  "B.Sc. Computer Science",
  "B.Sc. Information Technology",
  "B.Sc. Data Science",
  "B.Sc. Artificial Intelligence",
  "B.Sc. Cybersecurity",
  "Other Technology / Engineering Program",
] as const;

export const ACADEMIC_YEARS = [
  "1st Year",
  "2nd Year",
  "3rd Year",
  "4th Year",
  "5th Year",
  "Postgraduate",
  "Graduate / Alumni",
] as const;

export const PROJECT_TYPES = [
  "Academic Project",
  "Mini Project",
  "Major Project",
  "Hackathon Project",
  "Ideathon Project",
  "Research Project",
  "Personal Project",
  "Startup Prototype",
  "Open Source Project",
  "Team Project",
  "Other",
] as const;

export const PROJECT_STATUSES = [
  "Idea",
  "In Development",
  "Prototype",
  "Completed",
  "Looking for Contributors",
  "Open Source",
  "Archived",
] as const;

export const PROJECT_VISIBILITIES = [
  { value: "public", label: "Public", description: "Visible in Explore and public pages." },
  { value: "unlisted", label: "Unlisted", description: "Accessible by direct link only." },
  { value: "private", label: "Private", description: "Visible only to you." },
] as const;

export const CONTRIBUTOR_ROLES = [
  "Project Lead",
  "Frontend Developer",
  "Backend Developer",
  "Full-Stack Developer",
  "UI/UX Designer",
  "Researcher",
  "Data Scientist",
  "Machine Learning Engineer",
  "AI Engineer",
  "Hardware Engineer",
  "IoT Developer",
  "Cybersecurity Researcher",
  "Documentation",
  "Testing and QA",
  "Marketing",
  "Other",
] as const;

export const TECHNICAL_REVIEW_CRITERIA = [
  "Code Quality",
  "Architecture",
  "Implementation",
  "Performance",
  "Security",
  "Maintainability",
  "Documentation",
] as const;

export const COMMUNITY_REVIEW_CRITERIA = [
  "Innovation",
  "Usefulness",
  "Problem Solving",
  "User Experience",
  "Presentation",
  "Overall Impression",
] as const;

export const REPORT_REASONS = [
  "Spam or self-promotion",
  "Plagiarism or stolen project",
  "Harassment or abusive language",
  "Inappropriate or unsafe content",
  "False contributor claim",
  "Misleading information",
  "Other",
] as const;

export const DEFAULT_CATEGORIES = [
  {
    name: "AI & Machine Learning",
    slug: "ai-machine-learning",
    description: "LLMs, computer vision, NLP, reinforcement learning, and applied AI builds.",
  },
  {
    name: "Web Development",
    slug: "web-development",
    description: "Full-stack web apps, SaaS prototypes, developer tools, and APIs.",
  },
  {
    name: "App Development",
    slug: "app-development",
    description: "Android, iOS, Flutter, React Native, and cross-platform student apps.",
  },
  {
    name: "Data Science",
    slug: "data-science",
    description: "Analytics platforms, geospatial modeling, visualizations, and forecasting.",
  },
  {
    name: "Cybersecurity",
    slug: "cybersecurity",
    description: "Threat detection, cryptography, network analysis, and security research.",
  },
  {
    name: "IoT & Robotics",
    slug: "iot-robotics",
    description: "Autonomous rovers, smart sensors, embedded systems, and ROS builds.",
  },
  {
    name: "Electronics",
    slug: "electronics",
    description: "PCB design, VLSI, microcontrollers, power systems, and signal processing.",
  },
  {
    name: "Research & Innovation",
    slug: "research-innovation",
    description: "Academic papers, lab experiments, novel algorithms, and prototypes.",
  },
  {
    name: "Other Technical Domains",
    slug: "other-technical-domains",
    description: "Cloud infrastructure, game engines, AR/VR, blockchain, and interdisciplinary builds.",
  },
] as const;

export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];
export const MAX_VIDEO_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB
export const PAGE_SIZE = 12;
