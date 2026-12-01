import { describe, it, expect } from 'vitest';
import { encodeShareData, decodeShareData, SHARE_LIMITS } from '../shareUtils';

describe('shareUtils', () => {
  it('roundtrips cart items and budget through encode/decode', async () => {
    const input = {
      budget: 30000,
      items: [
        {
          title: 'イヤホン',
          price: 12990,
          quantity: 1,
          shipping: 0,
          points: 130,
          url: 'https://www.amazon.co.jp/dp/B0SAMPLE',
          imageUrl: '',
          included: false,
        },
      ],
    };

    const encoded = await encodeShareData(input);
    const decoded = await decodeShareData(encoded);

    expect(decoded.budget).toBe(30000);
    expect(decoded.items).toHaveLength(1);
    expect(decoded.items[0].title).toBe('イヤホン');
    expect(decoded.items[0].price).toBe(12990);
    expect(decoded.items[0].points).toBe(130);
    expect(decoded.items[0].included).toBe(false);
    expect(decoded.items[0].siteInfo.siteName).toBe('Amazon');
    expect(decoded.target).toBe('cart');
  });

  it('roundtrips compare list with target: compare and strips budget', async () => {
    const encoded = await encodeShareData({
      target: 'compare',
      budget: 50000,
      items: [
        {
          title: '比較商品A',
          price: 8000,
          quantity: 1,
          shipping: 500,
          points: 80,
          url: 'https://item.rakuten.co.jp/shop/a/',
          imageUrl: '',
        },
      ],
    });

    const decoded = await decodeShareData(encoded);
    expect(decoded.target).toBe('compare');
    expect(decoded.budget).toBeNull();
    expect(decoded.items).toHaveLength(1);
    expect(decoded.items[0].title).toBe('比較商品A');
    expect(decoded.items[0].siteInfo.siteName).toBe('楽天');
  });

  it('rejects oversized or malformed share parameters', async () => {
    const oversized = 'z' + 'A'.repeat(SHARE_LIMITS.MAX_ENCODED_LENGTH + 1);
    await expect(decodeShareData(oversized)).rejects.toThrow();
    await expect(decodeShareData('xInvalid')).rejects.toThrow();
  });
});
