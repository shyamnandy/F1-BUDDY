import { F1Logo } from "../layout/F1Logo";

/**
 * The car in the middle of the empty chat (spec §7.7). The render is liquid chrome with a cyan glow, made for a dark
 * surface: on the cream card it stands on a soft espresso stage (a radial pool fading out, a warm floor shadow under
 * the wheels) so the chrome reads as lit, not pasted on. The dark theme needs no stage.
 */
export function LogoStage({ className = "" }: { className?: string }) {
  return (
    <div data-testid="logo-stage"
      className={`logo-stage relative flex w-full max-w-sm items-center justify-center px-6 py-10 dark:bg-none ${className}`}>
      <F1Logo className="relative w-[86%]" sizes="330px" />
      <span aria-hidden="true"
        className="absolute bottom-[34%] left-1/2 h-3 w-[62%] -translate-x-1/2 rounded-[50%] bg-[#1a120d]/45 blur-md dark:bg-black/50" />
    </div>
  );
}
