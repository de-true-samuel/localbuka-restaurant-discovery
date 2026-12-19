import { haversineDistanceKm } from '../src/utils/geo';

describe('FR-B4: haversineDistanceKm', () => {
  it('returns 0 for identical coordinates', () => {
    expect(haversineDistanceKm(6.5095, 3.3711, 6.5095, 3.3711)).toBe(0);
  });

  it('computes accurate Lagos distances rounded to 1 decimal place', () => {
    // Yaba (6.5095, 3.3711) -> Lekki Phase 1 (6.4474, 3.4723) is ~13.1 km
    const yabaToLekki = haversineDistanceKm(6.5095, 3.3711, 6.4474, 3.4723);
    expect(yabaToLekki).toBeGreaterThanOrEqual(12.8);
    expect(yabaToLekki).toBeLessThanOrEqual(13.5);
    expect(Number.isInteger(yabaToLekki * 10)).toBe(true);

    // Symmetric
    expect(haversineDistanceKm(6.4474, 3.4723, 6.5095, 3.3711)).toBe(yabaToLekki);
  });

  it('computes longer inter-city distance (Lagos to Abuja)', () => {
    const lagosToAbuja = haversineDistanceKm(6.5244, 3.3792, 9.0765, 7.3986);
    expect(lagosToAbuja).toBeGreaterThan(500);
    expect(lagosToAbuja).toBeLessThan(560);
  });
});
