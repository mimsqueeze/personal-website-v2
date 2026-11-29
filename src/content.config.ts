import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";

export const DOMAIN_TAGS = [
  "ML / AI",
  "Systems",
  "Music Tech",
  "Gaming",
  "Web",
] as const;

const projects = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/projects" }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      tagline: z.string(),
      summary: z.string(),
      date: z.string(),
      status: z.enum(["active", "completed", "archived"]).default("completed"),
      stack: z.array(z.string()),
      domainTags: z.array(z.enum(DOMAIN_TAGS)),
      featuredOnWork: z.boolean().default(false),
      workOrder: z.number().optional(),
      repoUrl: z.string().url().optional(),
      demoUrl: z.string().url().optional(),
      paperUrl: z.string().url().optional(),
      coverImage: image().optional(),
      coverGif: z.string().optional(),
      coverFit: z.enum(["cover", "contain", "contain-padded"]).default("cover"),
      coverBg: z.string().optional(),
      coverAlt: z.string().optional(),
    }),
});

export const collections = { projects };
