/**
 * Admin page (phase 8 remaining pages): the page is public, the controls need the admin password. Signed out it shows
 * the sign-in; signed in, replay control, anomaly detection and the replay status. Leaving the page signs out.
 */
import { useEffect, useState } from "react";

import { DetectionCard } from "../components/admin/DetectionCard";
import { LoginCard } from "../components/admin/LoginCard";
import { ReplayControlCard } from "../components/admin/ReplayControlCard";
import { SECONDARY } from "../components/admin/styles";
import { ReplayStatusCard } from "../components/replay/ReplayStatusCard";
import { Cell } from "../components/ui/Cell";
import { Section } from "../components/ui/Section";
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
  if (!token || expiresAt === null) {
    return (
      <Section index="01" eyebrow="Admin" title="Run the replay" compact>
        <Cell wide><LoginCard /></Cell>
      </Section>
    );
  }
  return (
    <>
      <SignedInStrip expiresAt={expiresAt} />
      <Section index="01" eyebrow="Admin" title="Run the replay" compact>
        <Cell wide><ReplayControlCard /></Cell>
      </Section>
      <Section index="02" eyebrow="Pipeline" title="Detection and status">
        <Cell span="s" narrow="s"><DetectionCard /></Cell>
        <Cell span="l" narrow="l"><ReplayStatusCard /></Cell>
      </Section>
    </>
  );
}
