import { CertificateResource, QuizConfig } from "../contracts";

export const QUIZ_CONFIG: QuizConfig = {
  passPercentage: 80,
  questionsPerAttempt: 8,
};

export { TRACKS } from "@devpulse/curriculum";

// SECURITY (Phase 5 / D6): QUIZ_BANKS is NO LONGER re-exported here. The
// answer keys live only in @devpulse/curriculum and must be importable ONLY
// by the mock adapter (excluded from production hybrid bundles by build-time
// dead-code elimination, verified by scripts/check-production-bundle.mjs).
// Anything importing mock-data (certificates, contracts tests, storybook)
// must never pull the keys in transitively.

export const CERTIFICATES: CertificateResource[] = [
  {
    id: "cert-1",
    title: "Meta Front-End Developer Professional Certificate",
    provider: "Meta (Coursera)",
    category: "Web",
    difficulty: "intermediate",
    estimatedTime: "7 months (6 hrs/wk)",
    cost: "Audit Free",
    pairedModuleSlug: "react",
    pairedModuleTitle: "Track 1: React Deep Dive & Internals",
    url: "https://www.coursera.org/professional-certificates/meta-front-end-developer",
    description: "Industry-standard curriculum covering React, UX principles, JavaScript frameworks, version control, and coding interview preparation.",
    skills: ["React", "JavaScript", "CSS Architecture", "Git", "Jest"],
  },
  {
    id: "cert-2",
    title: "freeCodeCamp Responsive Web Design Certification",
    provider: "freeCodeCamp",
    category: "Web",
    difficulty: "beginner",
    estimatedTime: "300 hours",
    cost: "Free",
    pairedModuleSlug: "html-css-js",
    pairedModuleTitle: "Track 1: HTML/CSS/JS Architecture",
    url: "https://www.freecodecamp.org/learn/2022/responsive-web-design/",
    description: "100% free verified credential testing mastery of HTML5, CSS Flexbox, CSS Grid, media queries, accessibility, and responsive typography.",
    skills: ["HTML5", "CSS3", "Flexbox", "Grid", "Web Accessibility"],
  },
  {
    id: "cert-3",
    title: "Linux Foundation: Git for Distributed Software Development",
    provider: "The Linux Foundation (edX)",
    category: "Git",
    difficulty: "beginner",
    estimatedTime: "4 weeks (2-3 hrs/wk)",
    cost: "Audit Free",
    pairedModuleSlug: "git-basics",
    pairedModuleTitle: "Track 0: Git Basics & Object Model",
    url: "https://www.edx.org/learn/git/the-linux-foundation-git-for-distributed-software-development",
    description: "Authoritative Git training from the custodians of Linux. Covers distributed architecture, plumbing commands, branch surgery, and team remotes.",
    skills: ["Git DAG", "Rebase", "Merge Conflicts", "Open Source Contribution"],
  },
  {
    id: "cert-4",
    title: "Ethereum Developer Bootcamp & SpeedRunEthereum",
    provider: "BuidlGuidl / Austin Griffith",
    category: "Blockchain",
    difficulty: "advanced",
    estimatedTime: "60 hours",
    cost: "Free",
    pairedModuleSlug: "solidity-fundamentals",
    pairedModuleTitle: "Track 2: Solidity Fundamentals & Patterns",
    url: "https://speedrunethereum.com",
    description: "Hands-on challenge-driven path building real Ethereum smart contracts, multi-sig wallets, staking apps, and DEX liquidity pools on testnets.",
    skills: ["Solidity", "Hardhat", "Ethers.js", "Smart Contracts", "DeFi"],
  },
  {
    id: "cert-5",
    title: "PostgreSQL Associate Certification (EnterpriseDB / Open Credential)",
    provider: "EnterpriseDB",
    category: "Cloud",
    difficulty: "intermediate",
    estimatedTime: "40 hours",
    cost: "Free Verification",
    pairedModuleSlug: "databases-and-postgresql",
    pairedModuleTitle: "Track 1: Databases & PostgreSQL",
    url: "https://www.enterprisedb.com/training",
    description: "Validates relational database modeling, index selection strategies, VACUUM maintenance, ACID transactions, and query optimization.",
    skills: ["PostgreSQL", "SQL Tuning", "Indexing", "ACID", "Transactions"],
  },
  {
    id: "cert-6",
    title: "Stanford CS 251: Cryptocurrencies and Blockchain Technologies",
    provider: "Stanford Online",
    category: "Blockchain",
    difficulty: "advanced",
    estimatedTime: "12 weeks",
    cost: "Free",
    pairedModuleSlug: "blockchain-concepts",
    pairedModuleTitle: "Track 2: Blockchain Concepts & Consensus",
    url: "https://cs251.stanford.edu",
    description: "Graduate-level curriculum on zero-knowledge proofs, consensus mechanisms, EVM formal verification, and algorithmic economics.",
    skills: ["Cryptography", "Consensus", "EVM", "Zero Knowledge", "Protocol Design"],
  },
  {
    id: "cert-7",
    title: "OWASP Web Security Testing Guide (WSTG) Practitioner",
    provider: "OWASP Foundation",
    category: "Security",
    difficulty: "intermediate",
    estimatedTime: "50 hours",
    cost: "Free",
    pairedModuleSlug: "cors-and-web-security",
    pairedModuleTitle: "Track 1: CORS & Web Security",
    url: "https://owasp.org/www-project-web-security-testing-guide/",
    description: "Comprehensive guide and certification for auditing modern web security: CORS vulnerabilities, CSRF, CSP bypasses, and XSS.",
    skills: ["CORS", "CSP", "Penetration Testing", "XSS Prevention", "OAuth2"],
  },
  {
    id: "cert-8",
    title: "DeepLearning.AI: Prompt Engineering & LLM App Development",
    provider: "DeepLearning.AI",
    category: "AI",
    difficulty: "intermediate",
    estimatedTime: "2 weeks",
    cost: "Free",
    pairedModuleSlug: "apis-and-rest",
    pairedModuleTitle: "Track 1: APIs & RESTful Design",
    url: "https://www.deeplearning.ai/short-courses/",
    description: "Learn to build production-grade full-stack AI applications with LangChain, structured outputs, function calling, and vector databases.",
    skills: ["AI Engineering", "Function Calling", "Embeddings", "RAG", "Python/TS"],
  },
];

// NOTE: there is intentionally NO shared MOCK_USER here. Profiles are
// created per authenticated session (freshUserProfile) and progress is
// stored per user id — guests and new signups never inherit demo progress,
// streaks, badges or quiz scores.

