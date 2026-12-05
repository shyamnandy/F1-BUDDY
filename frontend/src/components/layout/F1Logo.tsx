import logo160 from "../../assets/logo/f1-logo-160.webp";
import logo320 from "../../assets/logo/f1-logo-320.webp";
import logo640 from "../../assets/logo/f1-logo-640.webp";
import logo1118 from "../../assets/logo/f1-logo-1118.webp";

/**
 * F1 Buddy's mark: the liquid-chrome car, cut from its black-background render. The body keeps the render's exact
 * pixels; only the cyan glow around it is see-through, so it blends into whatever sits behind. Lossless WebP, cropped
 * to the car, so the width set by `className` is the car's width. `sizes` is the rendered width, for picking the file.
 */
const SRC_SET = `${logo160} 160w, ${logo320} 320w, ${logo640} 640w, ${logo1118} 1118w`;

export function F1Logo({ className = "w-36", sizes = "144px" }: { className?: string; sizes?: string }) {
  return (
    <img src={logo640} srcSet={SRC_SET} sizes={sizes} width={1118} height={317} alt="F1 Buddy" draggable={false}
      decoding="async" className={`h-auto select-none ${className}`} />
  );
}
