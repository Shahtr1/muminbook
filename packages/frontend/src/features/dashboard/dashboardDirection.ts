export interface DashboardCoordinates {
  latitude: number;
  longitude: number;
}

// Center of the Kaaba in Makkah, from the coordinates used by the Adhan library.
const kaaba = { latitude: 21.4225241, longitude: 39.8261818 };
const radians = Math.PI / 180;
const earthRadiusKm = 6371.0088;

export function normalizeBearing(bearing: number) {
  return ((bearing % 360) + 360) % 360;
}

export function getQiblaDirection({
  latitude,
  longitude,
}: DashboardCoordinates) {
  const from = latitude * radians;
  const to = kaaba.latitude * radians;
  const difference = (kaaba.longitude - longitude) * radians;
  const east = Math.sin(difference) * Math.cos(to);
  const north =
    Math.cos(from) * Math.sin(to) -
    Math.sin(from) * Math.cos(to) * Math.cos(difference);
  const tangent = Math.hypot(east, north);
  const radial =
    Math.sin(from) * Math.sin(to) +
    Math.cos(from) * Math.cos(to) * Math.cos(difference);
  return {
    // The Kaaba and its antipode have a distance but no unique bearing.
    bearing:
      tangent < 1e-8
        ? undefined
        : normalizeBearing(Math.atan2(east, north) / radians),
    distanceKm: earthRadiusKm * Math.atan2(tangent, radial),
  };
}

export function headingDifference(bearing: number, heading: number) {
  return normalizeBearing(bearing - heading + 180) - 180;
}
