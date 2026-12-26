/**
 * The headings a study material's `level` in resources.yml can put it under, in
 * page order. The Resources page groups by these and the admin offers them as
 * the Level menu, so a level added here reaches both.
 */
export const RESOURCE_LEVELS = [
  { value: 'beginner', label: 'Beginner Friendly' },
  { value: 'advanced', label: 'Advanced' },
] as const
