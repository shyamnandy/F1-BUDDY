/**
 * Admin page (phase 8 remaining pages): the page is public, the controls need the admin password. Signed out it shows
 * the sign-in; signed in, replay control, anomaly detection, the replay status, and the site logo and tab icon.
 * Leaving the page signs out.
 */
import { useEffect, useState } from "react";

import { DetectionCard } from "../components/admin/DetectionCard";
import { LoginCard } from "../components/admin/LoginCard";
import { LogoCard, TabIconCard } from "../components/admin/SiteSettingsCards";
import { ReplayControlCard } from "../components/admin/ReplayControlCard";
import { SECONDARY } from "../components/admin/styles";
import { ReplayStatusCard } from "../components/replay/ReplayStatusCard";
import { Cell } from "../components/ui/Cell";
import { useAdmin } from "../state/admin";

function SignedInStrip({ expiresAt }: { expiresAt: number }) {
  const { signOut } = useAdmin();
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(timer);
  }, []);
  const minutes = Math.max(1, Math.ceil((expiresAt - now) / 60_000));
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-card-line bg-card px-4 py-2 shadow-card col-span-full">
      <p className="tabular text-[14px] text-fg">Signed in · expires in {minutes} min</p>
      <button type="button" onClick={() => signOut()} className={SECONDARY}>Sign out</button>
    </div>
  );
}

export function AdminPage() {
  const { token, expiresAt, signOut } = useAdmin();
  // Leaving the page signs out, so every visit asks for the password again.
  useEffect(() => () => signOut(), [signOut]);
  if (!token || expiresAt === null) return <Cell wide><LoginCard /></Cell>;
  return (
    <>
      <SignedInStrip expiresAt={expiresAt} />
      <Cell wide><ReplayControlCard /></Cell>
      <Cell span="s" narrow="s"><DetectionCard /></Cell>
      <Cell span="l" narrow="l"><ReplayStatusCard /></Cell>
      <Cell span="m" narrow="m"><LogoCard /></Cell>
      <Cell span="m" narrow="m"><TabIconCard /></Cell>
    </>
  );
}
