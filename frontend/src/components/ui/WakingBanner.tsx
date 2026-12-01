/** Shown while the free-tier backend cold-starts. */
export function WakingBanner({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <div role="status" className="rounded-lg border border-line bg-seg px-4 py-2 text-[13px] text-fg">
      Waking up the backend (free hosting, up to about a minute)…
    </div>
  );
}
