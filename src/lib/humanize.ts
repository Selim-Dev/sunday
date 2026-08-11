/** "coldCall" → "Cold Call", "proposalSubmitted" → "Proposal Submitted". */
export function humanize(value: string): string {
  return value
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/^./, (c) => c.toUpperCase());
}
