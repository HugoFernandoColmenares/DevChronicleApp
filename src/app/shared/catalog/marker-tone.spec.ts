import { markerTone } from './marker-tone';

describe('markerTone', () => {
  it('stays on the same highlighter for the same title', () => {
    expect(markerTone('express')).toBe(markerTone('express'));
    expect(['gold', 'rose', 'mint', 'sky']).toContain(markerTone('angular'));
  });
});
