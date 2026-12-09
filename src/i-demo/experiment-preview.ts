export function experimentPreview(selectedId: string | null) {
  const changes: Record<string, [number, number]> = {
    'reagent-a': [1.5, 8], 'reagent-b': [2.6, 19], 'reagent-c': [0.4, 4],
  };
  const delta = selectedId ? changes[selectedId] : null;
  return delta ? { ph: (5.4 + delta[0]).toFixed(1), temperature: 26 + delta[1] } : null;
}
