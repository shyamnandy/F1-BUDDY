/** Site logo (admin): the chrome car every visitor sees in the sidebar and the assistant, side view or front view. */
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { ApiError, apiPost } from "../../api/client";
import type { LogoChoice, SiteSettings } from "../../api/types";
import { SITE_SETTINGS_KEY, useSiteSettings } from "../../hooks/queries";
import { useAdmin } from "../../state/admin";
import { LOGOS } from "../layout/F1Logo";
import { Card } from "../ui/Card";
import { CONNECTION_HINT } from "../ui/ErrorState";
import { SegmentedControl } from "../ui/SegmentedControl";
import { Skeleton } from "../ui/Skeleton";

const OPTIONS: { value: LogoChoice; label: string }[] = [
  { value: "side", label: "Side view" },
  { value: "front", label: "Front view" },
];

export function LogoCard() {
  const { call } = useAdmin();
  const settings = useSiteSettings();
  const queryClient = useQueryClient();
  const [pending, setPending] = useState<LogoChoice | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const current = settings.data?.logo;
  const shown = pending ?? current;

  const choose = async (logo: LogoChoice) => {
    if (pending || logo === current) return;
    setPending(logo);
    setMessage(null);
    try {
      const saved = await call((token) => apiPost<SiteSettings>("/api/admin/settings", { logo }, token));
      queryClient.setQueryData(SITE_SETTINGS_KEY, saved);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) return;  // signed out: the login form says why
      setMessage(e instanceof ApiError ? e.message : CONNECTION_HINT);
    } finally {
      setPending(null);
    }
  };

  return (
    <Card title="Site logo" subtitle="The car every visitor sees in the sidebar and the assistant" className="min-w-0">
      {shown ? (
        <>
          <SegmentedControl label="Site logo" options={OPTIONS} value={shown} onChange={(logo) => void choose(logo)} />
          <div className="mt-3 flex h-28 items-center justify-center rounded-lg bg-seg p-3">
            <img src={LOGOS[shown].src} srcSet={LOGOS[shown].srcSet} sizes="240px" alt="" draggable={false}
              className="max-h-full w-auto max-w-[240px] select-none object-contain" />
          </div>
          <p aria-live="polite" className="mt-2 text-[13px] text-muted">
            {pending ? "Saving…" : `Visitors see the ${shown === "side" ? "side" : "front"} view.`}
          </p>
        </>
      ) : settings.isError ? (
        <p role="alert" className="text-[14px] text-red">
          {settings.error instanceof ApiError ? settings.error.message : CONNECTION_HINT}
          {" "}The current logo couldn't be read, so it can't be changed from here.
        </p>
      ) : <Skeleton className="h-28" label="Loading the site logo" />}
      {message && <p role="alert" className="mt-2 text-[14px] text-red">{message}</p>}
    </Card>
  );
}
