import { file, glob } from "astro/loaders";
import { defineCollection, z } from "astro:content";

const globalData = defineCollection({
  type: "data",
  schema: z.object({
    site: z.object({
      name: z.string(),
      tagline: z.string().optional(),
      title: z.string(),
      description: z.string(),
      email: z.string().email(),
      phone: z.string(),
      whatsapp: z.string().optional(),
      address: z.string().optional(),
      mapUrl: z.string().url().optional(),
    }),
    navigation: z.array(
      z.object({
        label: z.string(),
        href: z.string(),
      })
    ),
    social: z
      .object({
        facebook: z.string().url().optional(),
        twitter: z.string().url().optional(),
        instagram: z.string().url().optional(),
        linkedin: z.string().url().optional(),
      })
      .optional(),
  }),
});

const sections = defineCollection({
  type: "data",
  // loader: file("src/content/site/index.yml"),
  schema: ({ image }) =>
    z.object({
      hero: z
        .object({
          tagline: z.string().optional(),
          title: z.string(),
          subtitle: z.string(),
          primaryCta: z.object({
            text: z.string(),
            href: z.string(),
          }),
          secondaryCta: z.object({
            text: z.string(),
            href: z.string(),
          }),
          assurances: z.array(z.string()),
        })
        .optional(),
      about: z
        .object({
          title: z.string(),
          description: z.array(z.string()),
          image: image().optional(),
          imageAlt: z.string().optional(),
          features: z.array(
            z.object({
              title: z.string(),
              description: z.string(),
            })
          ),
        })
        .optional(),
      treatments: z
        .object({
          title: z.string(),
          lead: z.string(),
          more: z.string(),
        })
        .optional(),
      hospitals: z
        .object({
          // false hides the section everywhere (homepage and treatment pages)
          show: z.boolean().default(true),
          title: z.string(),
          lead: z.string(),
          note: z.string(),
          items: z.array(
            z.object({
              name: z.string(),
              // Official logo file in src/assets/hospitals/, used once the owner supplies it
              logo: image().optional(),
            })
          ),
        })
        .optional(),
      services: z
        .object({
          title: z.string(),
          lead: z.string(),
          commitment: z.string(),
          items: z.array(
            z.object({
              title: z.string(),
              features: z.array(z.string()),
            })
          ),
        })
        .optional(),
      process: z
        .object({
          title: z.string(),
          description: z.string(),
          steps: z.array(
            z.object({
              title: z.string(),
              icon: z.string().optional(),
              description: z.string(),
              tags: z.array(z.string()),
              image: image().optional(),
            })
          ),
          cta: z.object({
            text: z.string(),
            description: z.string(),
          }),
        })
        .optional(),
      faq: z
        .object({
          title: z.string(),
          items: z.array(
            z.object({
              question: z.string(),
              answer: z.string(),
            })
          ),
        })
        .optional(),
      testimonials: z
        .object({
          badge: z.string(),
          title: z.string(),
          description: z.string(),
          items: z.array(
            z.object({
              name: z.string(),
              initials: z.string(),
              treatment: z.string(),
              location: z.string(),
              rating: z.number(),
              quote: z.string(),
              image: image().optional(),
            })
          ),
          stats: z.array(
            z.object({
              value: z.string(),
              label: z.string(),
            })
          ),
        })
        .optional(),
    }),
});

const blog = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/blog" }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      description: z.string(),
      pubDate: z.date(),
      author: z.string().default("HealthShores Team"),
      image: image().optional(),
      tags: z.array(z.string()).default([]),
      draft: z.boolean().default(false),
    }),
});

const treatments = defineCollection({
  loader: file("src/content/treatments.yaml"),
  schema: z.object({
    name: z.string(),
    // Search-result description; at most 155 characters so it isn't cut off
    description: z.string().max(155),
    short: z.string(),
    intro: z.string(),
    procedures: z.array(z.string()),
    reports: z.array(z.string()),
    note: z.string().optional(),
  }),
});

export const collections = {
  treatments: treatments,
  global: globalData,
  sections: sections,
  blog: blog,
};
