import type { LogoChoice } from "../../api/types";
import side160 from "../../assets/logo/f1-logo-160.webp";
import side320 from "../../assets/logo/f1-logo-320.webp";
import side640 from "../../assets/logo/f1-logo-640.webp";
import side1118 from "../../assets/logo/f1-logo-1118.webp";
import front160 from "../../assets/logo/f1-logo-front-160.webp";
import front320 from "../../assets/logo/f1-logo-front-320.webp";
import front640 from "../../assets/logo/f1-logo-front-640.webp";
import front1042 from "../../assets/logo/f1-logo-front-1042.webp";
import { useLogoChoice } from "../../state/siteSettings";

/**
 * F1 Buddy's mark: a liquid-chrome car, cut from its black-background render. The body keeps the render's exact
 * pixels; only the cyan glow around it is see-through, so it blends into whatever sits behind. The admin picks the
 * side view (the default) or the front view for every visitor (Admin page, GET /api/settings). Lossless WebP, cropped
 * to the car, so the width set by `className` is the car's width; `sizes` is the rendered width, for picking the file.
 */
export const LOGOS: Record<LogoChoice, { src: string; srcSet: string; width: number; height: number }> = {
  side: { src: side640, srcSet: `${side160} 160w, ${side320} 320w, ${side640} 640w, ${side1118} 1118w`,
    width: 1118, height: 317 },
  front: { src: front640, srcSet: `${front160} 160w, ${front320} 320w, ${front640} 640w, ${front1042} 1042w`,
    width: 1042, height: 695 },
};

export function F1Logo({ className = "w-36", sizes = "144px" }: { className?: string; sizes?: string }) {
  const logo = LOGOS[useLogoChoice()];
  return (
    <img src={logo.src} srcSet={logo.srcSet} sizes={sizes} width={logo.width} height={logo.height} alt="F1 Buddy"
      draggable={false} decoding="async" className={`h-auto select-none ${className}`} />
  );
}
