import { describe, expect, it } from 'vitest';
import { experimentPreview } from '../i-demo/experiment-preview';
import { serviceAllocation } from '../s-demo/service-preview';
describe('option previews follow stable IDs, not presentation order', () => {
  it('computes all experiment outcomes without answer feedback', () => {
    expect(experimentPreview('reagent-a')).toEqual({ph:'6.9',temperature:34});
    expect(experimentPreview('reagent-b')).toEqual({ph:'8.0',temperature:45});
    expect(experimentPreview('reagent-c')).toEqual({ph:'5.8',temperature:30});
    expect(experimentPreview(null)).toBeNull();
  });
  it('does not invent allocations and shows both resources for the same person', () => {
    expect(serviceAllocation('vehicle-for-b')).toEqual({vehicle:'B',helper:null});
    expect(serviceAllocation('split-resources')).toEqual({vehicle:'A',helper:'B'});
    expect(serviceAllocation('both-to-a')).toEqual({vehicle:'A',helper:'A'});
    expect(serviceAllocation(null)).toEqual({vehicle:null,helper:null});
  });
});
