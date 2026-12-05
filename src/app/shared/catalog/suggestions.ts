export function uniqueSuggestions(...groups: readonly (readonly string[])[]): string[] {
  const unique = new Set<string>();
  for (const group of groups) {
    for (const item of group) {
      const trimmed = item.trim();
      if (trimmed) {
        unique.add(trimmed);
      }
    }
  }
  return [...unique].sort((a, b) => a.localeCompare(b, 'es'));
}
