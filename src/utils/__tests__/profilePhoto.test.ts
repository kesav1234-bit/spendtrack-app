import { describe, expect, it } from 'vitest';
import { getProfilePhotoSourceCrop } from '../profilePhoto';

describe('profile photo crop selection', () => {
  it('centers a square crop inside a landscape image at the default zoom', () => {
    expect(
      getProfilePhotoSourceCrop(1200, 800, { zoom: 1, x: 0.5, y: 0.5 })
    ).toEqual({ x: 200, y: 0, size: 800 });
  });

  it('applies zoom and alignment to select a custom portion', () => {
    expect(
      getProfilePhotoSourceCrop(1200, 800, { zoom: 2, x: 1, y: 1 })
    ).toEqual({ x: 800, y: 400, size: 400 });
  });
});
