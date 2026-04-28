// Hubli, Karnataka default
export const HUBLI = { lat: 15.3647, lng: 75.124 };

export function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// Naive EXIF GPS parser for JPEGs. Returns null when no GPS data found.
// Browser-side, no deps.
export async function readExifGps(file: File): Promise<{ lat: number; lng: number } | null> {
  try {
    const buf = await file.arrayBuffer();
    const view = new DataView(buf);
    if (view.getUint16(0) !== 0xffd8) return null; // not JPEG
    let offset = 2;
    const length = view.byteLength;
    while (offset < length) {
      const marker = view.getUint16(offset);
      offset += 2;
      if (marker === 0xffe1) {
        // APP1
        const size = view.getUint16(offset);
        if (view.getUint32(offset + 2) !== 0x45786966) return null; // "Exif"
        const tiffOffset = offset + 8;
        const little = view.getUint16(tiffOffset) === 0x4949;
        const get16 = (o: number) => view.getUint16(o, little);
        const get32 = (o: number) => view.getUint32(o, little);
        const ifd0 = tiffOffset + get32(tiffOffset + 4);
        const entries = get16(ifd0);
        let gpsIfd = 0;
        for (let i = 0; i < entries; i++) {
          const e = ifd0 + 2 + i * 12;
          if (get16(e) === 0x8825) {
            gpsIfd = tiffOffset + get32(e + 8);
            break;
          }
        }
        if (!gpsIfd) return null;
        const gpsEntries = get16(gpsIfd);
        let latRef = "N", lngRef = "E";
        let lat: number[] | null = null;
        let lng: number[] | null = null;
        const readRational = (e: number): number[] => {
          const count = get32(e + 4);
          const valOff = tiffOffset + get32(e + 8);
          const arr: number[] = [];
          for (let j = 0; j < count; j++) {
            const num = get32(valOff + j * 8);
            const den = get32(valOff + j * 8 + 4);
            arr.push(den === 0 ? 0 : num / den);
          }
          return arr;
        };
        for (let i = 0; i < gpsEntries; i++) {
          const e = gpsIfd + 2 + i * 12;
          const tag = get16(e);
          if (tag === 1) latRef = String.fromCharCode(view.getUint8(e + 8));
          if (tag === 3) lngRef = String.fromCharCode(view.getUint8(e + 8));
          if (tag === 2) lat = readRational(e);
          if (tag === 4) lng = readRational(e);
        }
        if (!lat || !lng) return null;
        const toDeg = (a: number[], ref: string) => {
          const d = a[0] + a[1] / 60 + a[2] / 3600;
          return ref === "S" || ref === "W" ? -d : d;
        };
        return { lat: toDeg(lat, latRef), lng: toDeg(lng, lngRef) };
      } else if ((marker & 0xff00) !== 0xff00) {
        break;
      } else {
        offset += view.getUint16(offset);
      }
    }
    return null;
  } catch {
    return null;
  }
}
