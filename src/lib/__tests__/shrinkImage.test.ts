import { fitWithin, shrinkImage } from '@/lib/shrinkImage';
import { MAX_UPLOAD_BYTES } from '@/lib/uploadLimits';

const file = (bytes: number, type: string) => {
  const f = new File(['x'], 'photo', { type });
  Object.defineProperty(f, 'size', { value: bytes });
  return f;
};

describe('shrinkImage', () => {
  it('keeps the shape and never enlarges', () => {
    expect(fitWithin(4000, 3000, 2000)).toEqual({ width: 2000, height: 1500 });
    expect(fitWithin(3000, 4000, 2000)).toEqual({ width: 1500, height: 2000 });
    expect(fitWithin(800, 600, 2000)).toEqual({ width: 800, height: 600 });
  });

  it('leaves small photos as they are and refuses large GIF files', async () => {
    const small = file(MAX_UPLOAD_BYTES, 'image/png');
    await expect(shrinkImage(small)).resolves.toBe(small);
    await expect(shrinkImage(file(MAX_UPLOAD_BYTES + 1, 'image/gif'))).rejects.toThrow('GIF');
  });
});
