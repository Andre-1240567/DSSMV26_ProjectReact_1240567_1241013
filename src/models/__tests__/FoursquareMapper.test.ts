import { buildNativeMapsUrl, buildWebMapsUrl } from '../DirectionsLinks';
import { distanceInMeters, formatDistance, FoursquareMapper } from '../FoursquareMapper';

const ISEP = { latitude: 41.178, longitude: -8.608 };

// Trimmed from a real Foursquare Places API response near ISEP (Porto).
const response = {
  results: [
    {
      fsq_place_id: '4bf00a74c601a593c930c3d1',
      name: 'Cinemas NOS Alameda Shop & Spot',
      latitude: 41.163569691364614,
      longitude: -8.583889958655925,
      distance: 2576,
      location: {
        address: 'C. C. Alameda Shop & Spot',
        locality: 'Porto',
        formatted_address: 'C. C. Alameda Shop & Spot (R. dos Campeões Europeus de Viena, 28-198), 4350-149 Porto',
      },
      rating: null,
    },
    {
      fsq_place_id: '64c4258b9dd53e6875657fe3',
      name: 'Cinema Indie',
      latitude: 41.156907,
      longitude: -8.606902,
      distance: 2345,
      location: { locality: 'Porto' },
    },
    { fsq_place_id: 'no-coords', name: 'Sem coordenadas' },
    { name: 'Sem id', latitude: 41, longitude: -8 },
  ],
};

describe('FoursquareMapper (US5 AC03)', () => {
  it('maps valid places to cinemas sorted by distance', () => {
    const cinemas = FoursquareMapper.toCinemas(response, ISEP);
    expect(cinemas.map((c) => c.id)).toEqual(['64c4258b9dd53e6875657fe3', '4bf00a74c601a593c930c3d1']);
    expect(cinemas[1]).toEqual({
      id: '4bf00a74c601a593c930c3d1',
      name: 'Cinemas NOS Alameda Shop & Spot',
      address: 'C. C. Alameda Shop & Spot (R. dos Campeões Europeus de Viena, 28-198), 4350-149 Porto',
      latitude: 41.163569691364614,
      longitude: -8.583889958655925,
      distanceMeters: 2576,
      rating: undefined,
    });
  });

  it('builds a fallback address and handles empty responses', () => {
    expect(FoursquareMapper.toCinemas(response, ISEP)[0].address).toBe('Porto');
    expect(FoursquareMapper.toCinema({ fsq_place_id: 'x', name: 'X', latitude: 1, longitude: 1 }, ISEP)?.address).toBe(
      'Morada indisponível'
    );
    expect(FoursquareMapper.toCinemas({}, ISEP)).toEqual([]);
  });

  it('computes the distance when Foursquare omits it', () => {
    const cinema = FoursquareMapper.toCinema(
      { fsq_place_id: 'x', name: 'X', latitude: 41.163569691364614, longitude: -8.583889958655925 },
      ISEP
    );
    expect(cinema?.distanceMeters).toBeGreaterThan(2400);
    expect(cinema?.distanceMeters).toBeLessThan(2700);
  });

  it('computes great-circle distances', () => {
    expect(distanceInMeters(ISEP, ISEP)).toBe(0);
    // Porto to Lisbon is roughly 274 km in a straight line.
    const portoLisbon = distanceInMeters({ latitude: 41.1496, longitude: -8.611 }, { latitude: 38.7223, longitude: -9.1393 });
    expect(portoLisbon).toBeGreaterThan(270_000);
    expect(portoLisbon).toBeLessThan(280_000);
  });

  it('formats distances in pt-PT', () => {
    expect(formatDistance(850.4)).toBe('850 m');
    expect(formatDistance(2345)).toBe('2,3 km');
  });
});

describe('DirectionsLinks (US5 AC06)', () => {
  const cinema = {
    id: '1',
    name: 'Cinemas NOS',
    address: 'Porto',
    latitude: 41.1635,
    longitude: -8.5838,
  };

  it('builds native maps URLs per platform', () => {
    expect(buildNativeMapsUrl(cinema, 'android')).toBe('geo:41.1635,-8.5838?q=41.1635,-8.5838(Cinemas%20NOS)');
    expect(buildNativeMapsUrl(cinema, 'ios')).toBe('maps://?daddr=41.1635,-8.5838&q=Cinemas%20NOS');
  });

  it('builds the Google Maps web fallback', () => {
    expect(buildWebMapsUrl(cinema)).toBe('https://www.google.com/maps/search/?api=1&query=41.1635,-8.5838');
  });
});
