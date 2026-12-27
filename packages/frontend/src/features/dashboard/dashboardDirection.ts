export interface DashboardCoordinates {
  latitude: number;
  longitude: number;
}

// Center of the Kaaba in Makkah, from the coordinates used by the Adhan library.
const kaaba = { latitude: 21.4225241, longitude: 39.8261818 };
const radians = Math.PI / 180;

export function normalizeBearing(bearing: number) {
  return ((bearing % 360) + 360) % 360;
}

export function getQiblaBearing({ latitude, longitude }: DashboardCoordinates) {
  const from = latitude * radians;
  const to = kaaba.latitude * radians;
  const difference = (kaaba.longitude - longitude) * radians;
  const east = Math.sin(difference) * Math.cos(to);
  const north =
    Math.cos(from) * Math.sin(to) -
    Math.sin(from) * Math.cos(to) * Math.cos(difference);
  // A location at the destination or its antipode has no unique direction.
  if (Math.hypot(east, north) < 1e-8) return undefined;
  return normalizeBearing(Math.atan2(east, north) / radians);
}

export function headingDifference(bearing: number, heading: number) {
  return normalizeBearing(bearing - heading + 180) - 180;
}
