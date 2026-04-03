export function makeBallColor(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }

  const hue = hash % 360;
  const saturation = 75;
  const lightness = 58;
  return hslToHexNumber(hue, saturation, lightness);
}

function hslToHexNumber(h: number, s: number, l: number): number {
  const sNorm = s / 100;
  const lNorm = l / 100;

  const c = (1 - Math.abs(2 * lNorm - 1)) * sNorm;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = lNorm - c / 2;

  let rPrime = 0;
  let gPrime = 0;
  let bPrime = 0;

  if (h < 60) {
    rPrime = c;
    gPrime = x;
  } else if (h < 120) {
    rPrime = x;
    gPrime = c;
  } else if (h < 180) {
    gPrime = c;
    bPrime = x;
  } else if (h < 240) {
    gPrime = x;
    bPrime = c;
  } else if (h < 300) {
    rPrime = x;
    bPrime = c;
  } else {
    rPrime = c;
    bPrime = x;
  }

  const r = Math.round((rPrime + m) * 255);
  const g = Math.round((gPrime + m) * 255);
  const b = Math.round((bPrime + m) * 255);

  return (r << 16) | (g << 8) | b;
}

const CIRCLE_FLAGS_BASE_URL = "https://hatscripts.github.io/circle-flags/flags";

export function getCircleFlagCode(countryCode: string, iso2: string): string {
  const overrides: Record<string, string> = {
    ENG: "gb-eng",
    SCO: "gb-sct",
  };
  return overrides[countryCode] ?? iso2.toLowerCase();
}

export function getCircleFlagUrl(countryCode: string, iso2: string): string {
  const code = getCircleFlagCode(countryCode, iso2);
  return `${CIRCLE_FLAGS_BASE_URL}/${code}.svg`;
}
