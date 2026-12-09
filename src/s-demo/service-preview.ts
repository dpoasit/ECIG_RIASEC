export function serviceAllocation(selectedId: string | null): { vehicle: 'A' | 'B' | null; helper: 'A' | 'B' | null } {
  if (selectedId === 'split-resources') return { vehicle: 'A', helper: 'B' };
  if (selectedId === 'vehicle-for-b') return { vehicle: 'B', helper: null };
  if (selectedId === 'both-to-a') return { vehicle: 'A', helper: 'A' };
  return { vehicle: null, helper: null };
}
