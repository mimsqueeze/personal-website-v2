export interface EntryLink {
  label: string;
  url: string;
}

export interface CareerEntry {
  role: string;
  organization: string;
  organizationUrl?: string;
  location: string;
  period: string;
  summary: string;
  highlights: string[];
  links?: EntryLink[];
  tags: string[];
}

export interface ResearchPaper {
  venue?: string;
  label: string;
  url: string;
}

export interface ResearchEntry {
  lab: string;
  labUrl?: string;
  advisor?: string;
  role: string;
  period: string;
  summary: string;
  highlights: string[];
  papers?: ResearchPaper[];
  tags: string[];
}

export interface CourseItem {
  name: string;
  level: "MS" | "BS";
}

export interface AwardItem {
  title: string;
  date: string;
  note?: string;
  url?: string;
}

export interface EducationEntry {
  degree: string;
  institution: string;
  period: string;
  detail?: string;
}

export const experienceEntries: CareerEntry[] = [
  {
    role: "Software Engineer",
    organization: "Capital One",
    organizationUrl: "https://www.capitalone.com/",
    location: "McLean, VA",
    period: "August 2026 – Present",
    summary:
      "Software engineer working on Android and digital wallet integrations for the Capital One Mobile Banking App (Google Pay, Apple Pay, PayPal, and Paze). Previously a Software Engineering Intern at Capital One (Summer 2025).",
    highlights: [],
    tags: ["Android", "Mobile Engineering", "Digital Wallets"],
  },
];

export const researchEntries: ResearchEntry[] = [
  {
    lab: "UMD Vision and Learning Lab",
    labUrl: "https://jbhuang0604.github.io/",
    advisor: "Dr. Jia-Bin Huang",
    role: "Research Assistant",
    period: "2025 – 2026",
    summary:
      "Conducted generative modeling research spanning personalized image synthesis and agentic multimodal systems.",
    highlights: [
      "Worked on multi-subject personalization in text-to-image synthesis (CVPR 2026).",
      "Developed agentic planning systems for educational video generation.",
    ],
    papers: [
      {
        venue: "CVPR 2026",
        label: "Read Paper (CVF)",
        url: "https://openaccess.thecvf.com/content/CVPR2026/papers/Phung_UniVerse_A_Unified_Modulation_Framework_for_Segmentation-Free_Disentangled_Multi-Concept_Personalization_CVPR_2026_paper.pdf",
      },
      {
        label: "arXiv",
        url: "https://arxiv.org/pdf/2606.00351",
      },
    ],
    tags: ["Generative Models", "Computer Vision", "Multimodal Agents"],
  },
  {
    lab: "Neuromotor Control and Learning Lab",
    labUrl:
      "https://sph.umd.edu/research-impact/laboratories-projects-and-programs/neuromotor-control-and-learning-laboratory",
    role: "Undergraduate Research Assistant",
    period: "2024 – 2025",
    summary:
      "Explored functional connectivity feature extraction and learning-based methods for classifying mental workload from human electroencephalography (EEG) data.",
    highlights: [
      "Evaluated various EEG functional connectivity methods for multi-class mental workload classification in passive brain-computer interfaces (IEEE EMBC 2024).",
    ],
    papers: [
      {
        venue: "IEEE EMBC 2024",
        label: "Read Paper (IEEE Xplore)",
        url: "https://ieeexplore.ieee.org/abstract/document/10782848",
      },
    ],
    tags: ["Python", "EEG Signal Processing", "Machine Learning"],
  },
];

export const teachingEntry: CareerEntry = {
  role: "Course Instructor & Teaching Assistant",
  organization: "University of Maryland, Department of Computer Science",
  organizationUrl: "https://www.cs.umd.edu/",
  location: "College Park, MD",
  period: "August 2023 – May 2026",
  summary:
    "Taught a computer architecture course for 150+ students and supported core CS and probability courses for over 4,000 students.",
  highlights: [
    "Instructor for CMSC389E (Digital Logic Design Through Minecraft), teaching students digital logic design and CPU architecture by leveraging Minecraft's redstone.",
    "Teaching Assistant for CMSC132 (Object-Oriented Programming), CMSC216 (Computer Systems), CMSC330 (Programming Languages), and STAT410 (Probability Theory).",
    "Taught weekly discussion sections, held office hours, and designed exams and programming coursework.",
  ],
  links: [
    {
      label: "CMSC389E Course Website",
      url: "https://cmsc-389e.github.io/index.html",
    },
    {
      label: "CMSC389E Syllabus",
      url: "https://www.overleaf.com/read/vrmnmgpwcczv#361e64",
    },
    {
      label: "UMD CMNS News Feature",
      url: "https://cmns.umd.edu/news-events/news/minecraft-umd-computer-science-stic",
    },
  ],
  tags: ["Teaching", "Computer Systems", "Digital Logic", "C", "Java", "OCaml", "Rust"],
};

export const education = {
  institution: "University of Maryland, College Park",
  gpa: "4.00 / 4.00",
  undergradGpa: "3.99 / 4.00",
  degrees: [
    {
      degree: "M.S. in Computer Science",
      institution: "University of Maryland",
      period: "May 2026",
      detail: "GPA 4.00 / 4.00",
    },
    {
      degree: "B.S. in Computer Science (Machine Learning Concentration)",
      institution: "University of Maryland",
      period: "May 2025",
      detail: "GPA 3.99 / 4.00",
    },
    {
      degree: "B.S. in Mathematics (Applied Math Concentration)",
      institution: "University of Maryland",
      period: "May 2025",
      detail: "GPA 3.99 / 4.00",
    },
  ] satisfies EducationEntry[],
  coursework: [
    { name: "Multimodal Foundation Models", level: "MS" },
    { name: "Advanced Computer Graphics", level: "MS" },
    { name: "Computational Geometry", level: "MS" },
    { name: "Ramsey Theory", level: "MS" },
    { name: "Computer Vision", level: "BS" },
    { name: "Cryptography", level: "BS" },
    { name: "Graph Theory & Combinatorics", level: "BS" },
    { name: "Real Analysis", level: "BS" },
    { name: "Numerical Optimization", level: "BS" },
  ] satisfies CourseItem[],
  awards: [
    {
      title: "Grant Family Outstanding Achievement Award in Computer Science and Mathematics",
      date: "May 2025",
      note: "1 of 4 inaugural recipients",
      url: "https://www.cs.umd.edu/article/2025/06/four-cs-and-math-double-majors-honored-inaugural-grant-family-award",
    },
    {
      title: "Capital One Bank Dean's Scholarship in Computer Science",
      date: "January 2024 & January 2025",
    },
  ] satisfies AwardItem[],
};
