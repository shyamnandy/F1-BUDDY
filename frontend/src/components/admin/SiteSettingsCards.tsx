/**
 * Site settings (admin), two switches every visitor follows: the in-page logo (sidebar and assistant) and the
 * browser-tab icon. Each saves on its own; the other keeps its value.
 */
import { useQueryClient } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";

import { ApiError, apiPost } from "../../api/client";
import type { FaviconChoice, LogoChoice, SiteSettings } from "../../api/types";
import { SITE_SETTINGS_KEY, useSiteSettings } from "../../hooks/queries";
import { useAdmin } from "../../state/admin";
import { faviconHref } from "../../state/siteSettings";
import { LOGOS } from "../layout/F1Logo";
import { Card } from "../ui/Card";
import { CONNECTION_HINT } from "../ui/ErrorState";
import { SegmentedControl } from "../ui/SegmentedControl";
import { Skeleton } from "../ui/Skeleton";

interface SettingCardProps<T extends string> {
  title: string;
  subtitle: string;
  field: "logo" | "favicon";
  options: { value: T; label: string }[];
  preview: (value: T) => ReactNode;
}

function SettingCard<T extends string>({ title, subtitle, field, options, preview }: SettingCardProps<T>) {
  const { call } = useAdmin();
  const settings = useSiteSettings();
  const queryClient = useQueryClient();
  const [pending, setPending] = useState<T | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const current = settings.data?.[field] as T | undefined;
  const shown = pending ?? current;
  const label = (value: T) => options.find((o) => o.value === value)!.label;

  const choose = async (value: T) => {
    if (pending || value === current) return;
    setPending(value);
    setMessage(null);
    try {
      const saved = await call((token) => apiPost<SiteSettings>("/api/admin/settings", { [field]: value }, token));
      queryClient.setQueryData(SITE_SETTINGS_KEY, saved);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) return;  // signed out: the login form says why
      setMessage(e instanceof ApiError ? e.message : CONNECTION_HINT);
    } finally {
      setPending(null);
    }
  };

  return (
    <Card title={title} subtitle={subtitle} className="min-w-0">
      {shown ? (
        <>
          <SegmentedControl label={title} options={options} value={shown} onChange={(value) => void choose(value)} />
          <div className="mt-3 flex h-28 items-center justify-center gap-4 rounded-lg bg-seg p-3">{preview(shown)}</div>
          <p aria-live="polite" className="mt-2 text-[13px] text-muted">
            {pending ? "Saving…" : `Visitors see: ${label(shown)}.`}
          </p>
        </>
      ) : settings.isError ? (
        <p role="alert" className="text-[14px] text-red">
          {settings.error instanceof ApiError ? settings.error.message : CONNECTION_HINT}
          {" "}The current setting couldn't be read, so it can't be changed from here.
        </p>
      ) : <Skeleton className="h-28" label={`Loading the ${title.toLowerCase()}`} />}
      {message && <p role="alert" className="mt-2 text-[14px] text-red">{message}</p>}
    </Card>
  );
}

const LOGO_OPTIONS: { value: LogoChoice; label: string }[] = [
  { value: "side", label: "Side view" },
  { value: "front", label: "Front view" },
];

export function LogoCard() {
  return (
    <SettingCard title="Site logo" subtitle="The car every visitor sees in the sidebar and the assistant" field="logo"
      options={LOGO_OPTIONS} preview={(logo) => (
        <img src={LOGOS[logo].src} srcSet={LOGOS[logo].srcSet} sizes="240px" alt="" draggable={false}
          className="max-h-full w-auto max-w-[240px] select-none object-contain" />
      )} />
  );
}

const FAVICON_OPTIONS: { value: FaviconChoice; label: string }[] = [
  { value: "orange", label: "Orange" },
  { value: "side", label: "Side view" },
  { value: "front", label: "Front view" },
];

export function TabIconCard() {
  // The icon as the tab shows it (32 px), and larger to judge the detail.
  return (
    <SettingCard title="Tab icon" subtitle="The icon on the browser tab" field="favicon" options={FAVICON_OPTIONS}
      preview={(icon) => (
        <>
          <img src={faviconHref(icon, 192)} alt="" width={80} height={80} draggable={false} className="select-none" />
          <img src={faviconHref(icon, 32)} alt="" width={32} height={32} draggable={false} className="select-none" />
        </>
      )} />
  );
}
