// The facts in details.yaml must have exactly these fields: `astro check` and the build stop if one is missing or
// misspelt.
import { defineCollection } from 'astro:content';
import { file } from 'astro/loaders';
import { z } from 'astro/zod';

const open = z.strictObject({ opens: z.string(), closes: z.string() });

const details = defineCollection({
  loader: file('src/content/details.yaml'),
  schema: z.strictObject({
    company: z.string(),
    orgNumber: z.string(),
    place: z.string(),
    email: z.email(),
    phone: z.string(),
    hours: z.strictObject({ weekdays: open, saturday: open }),
  }),
});

export const collections = { details };
