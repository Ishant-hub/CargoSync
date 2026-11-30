/**
 * Distance and Spatial Calculations
 * Provides geodesic (Haversine) calculations with an abstraction layer
 * designed to integrate directly with PostgreSQL + PostGIS ST_Distance when database is active.
 */

export interface GeoPoint {
  latitude: number;
  longitude: number;
}

export interface DistanceCalculator {
  calculateDistanceKm(origin: GeoPoint, destination: GeoPoint): Promise<number> | number;
}

/**
 * Calculates Haversine great-circle distance between two coordinates in kilometers.
 */
export function calculateHaversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  if (lat1 === lat2 && lon1 === lon2) return 0;

  const R = 6371; // Earth radius in km
  const toRad = (deg: number) => deg * (Math.PI / 180);

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;

  // Round to 2 decimal places
  return Math.round(distance * 100) / 100;
}

export class HaversineDistanceCalculator implements DistanceCalculator {
  calculateDistanceKm(origin: GeoPoint, destination: GeoPoint): number {
    return calculateHaversineDistanceKm(
      origin.latitude,
      origin.longitude,
      destination.latitude,
      destination.longitude
    );
  }
}

/**
 * Default distance calculator instance.
 * Swap implementation with PostGisDistanceCalculator when PostGIS DB is active.
 */
export const defaultDistanceCalculator = new HaversineDistanceCalculator();

