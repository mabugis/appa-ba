import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const blog = defineCollection({
  loader: glob({
    base: './src/content/blog',
    pattern: '**/index.md',
    generateId: ({ entry }) => entry.replace(/\/index\.md$/i, ''),
  }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    draft: z.boolean().default(false),
  }),
});

const photos = defineCollection({
  loader: glob({ base: './src/content/photos', pattern: '**/*.json' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      image: image(),
      alt: z.string(),
      date: z.coerce.date(),
      location: z.string().optional(),
      tags: z.array(z.string()).default([]),
      raw: z.object({
        camera: z.string().optional(),
        lens: z.string().optional(),
        focalLength: z.string().optional(),
        aperture: z.string().optional(),
        shutter: z.string().optional(),
        iso: z.number().optional(),
        format: z.string().optional(),
        dimensions: z.string().optional(),
      }),
    }),
});

export const collections = { blog, photos };
