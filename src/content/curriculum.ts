export type LessonStatus = "planned" | "draft" | "complete";

export type LessonDefinition = {
  id: string;
  slug: string;
  number: string;
  title: string;
  description: string;
  status: LessonStatus;
};

export type ChapterSection = {
  id: string;
  title: string;
  lessons: LessonDefinition[];
};

export const curriculumSections: ChapterSection[] = [
  {
    id: "foundations",
    title: "Foundations",
    lessons: [
      {
        id: "complex-numbers",
        slug: "complex-numbers",
        number: "01",
        title: "Complex Numbers",
        description: "Points, arrows, magnitude, and rotation in the plane.",
        status: "draft",
      },
      {
        id: "analytic-functions",
        slug: "analytic-functions",
        number: "02",
        title: "Analytic Functions",
        description: "Maps that preserve local angle and structure.",
        status: "planned",
      },
      {
        id: "power-series",
        slug: "power-series",
        number: "03",
        title: "Power Series",
        description: "Infinite polynomials and disks of convergence.",
        status: "planned",
      },
      {
        id: "contour-integration",
        slug: "contour-integration",
        number: "04",
        title: "Contour Integration",
        description: "Integrals along paths in the complex plane.",
        status: "planned",
      },
      {
        id: "residue-theorem",
        slug: "residue-theorem",
        number: "05",
        title: "Residue Theorem",
        description: "Extract values from singularities with residues.",
        status: "planned",
      },
    ],
  },
  {
    id: "zeta-journey",
    title: "The Zeta Journey",
    lessons: [
      {
        id: "gamma-function",
        slug: "gamma-function",
        number: "06",
        title: "The Gamma Function",
        description: "Extending factorial into the complex plane.",
        status: "planned",
      },
      {
        id: "zeta-function",
        slug: "zeta-function",
        number: "07",
        title: "The Zeta Function",
        description: "Meet ζ(s) through series and the Euler product.",
        status: "planned",
      },
      {
        id: "analytic-continuation",
        slug: "analytic-continuation",
        number: "08",
        title: "Analytic Continuation",
        description: "Carry ζ beyond the region of absolute convergence.",
        status: "planned",
      },
      {
        id: "functional-equation",
        slug: "functional-equation",
        number: "09",
        title: "Functional Equation",
        description: "The symmetry that relates ζ(s) and ζ(1 − s).",
        status: "planned",
      },
      {
        id: "critical-strip",
        slug: "critical-strip",
        number: "10",
        title: "The Critical Strip",
        description: "Where the nontrivial zeros must live.",
        status: "planned",
      },
      {
        id: "zeros-of-zeta",
        slug: "zeros-of-zeta",
        number: "11",
        title: "Zeros of ζ(s)",
        description: "Trivial zeros, nontrivial zeros, and known facts.",
        status: "planned",
      },
      {
        id: "riemann-hypothesis",
        slug: "riemann-hypothesis",
        number: "12",
        title: "The Riemann Hypothesis",
        description: "The precise claim on the critical line.",
        status: "planned",
      },
    ],
  },
];

export function getAllLessons(): LessonDefinition[] {
  return curriculumSections.flatMap((section) => section.lessons);
}

export function getLessonBySlug(slug: string): LessonDefinition | undefined {
  return getAllLessons().find((lesson) => lesson.slug === slug);
}
