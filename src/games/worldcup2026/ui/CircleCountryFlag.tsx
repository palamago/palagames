import { COUNTRY_CODE_TO_ISO2 } from "@/games/worldcup2026/data/countries";
import { getCircleFlagUrl } from "@/games/worldcup2026/engine/ballTextures";

type CircleCountryFlagProps = {
  countryCode: string;
  className?: string;
};

export function CircleCountryFlag({ countryCode, className = "" }: CircleCountryFlagProps) {
  const iso = COUNTRY_CODE_TO_ISO2[countryCode] ?? "UN";
  const src = getCircleFlagUrl(countryCode, iso);
  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      decoding="async"
      className={`shrink-0 rounded-full object-cover ring-1 ring-white/15 ${className}`.trim()}
    />
  );
}
