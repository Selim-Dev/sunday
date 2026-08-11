/** Client-safe tag constants. Tag color tokens map to the design-system tones. */

export const TAG_COLORS = [
  "midnight",
  "amber",
  "sage",
  "sky",
  "goldenrod",
  "ember",
  "steel",
] as const;
export type TagColor = (typeof TAG_COLORS)[number];
