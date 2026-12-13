"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { formatUsd } from "@/lib/format-currency";
import type { SponsorWithEvents } from "@/lib/sponsors";
import type { Event, SponsorStatus } from "@/types/database";
import { SPONSOR_STATUSES } from "@/types/database";

type Draft = {
  id?: string;
  name: string;
  status: SponsorStatus;
  value: string;
  contact_name: string;
  notes: string;
  event_id: string;
  event_role: string;
};

const emptyDraft: Draft = {
  name: "",
  status: "prospect",
  value: "",
  contact_name: "",
  notes: "",
  event_id: "",
  event_role: "",
};

export function SponsorshipsPageClient({
  sponsors,
  events,
  schemaReady,
  canManage,
}: {
  sponsors: SponsorWithEvents[];
  events: Pick<Event, "id" | "name" | "date">[];
  schemaReady: boolean;
  canManage: boolean;
}) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function save() {
    if (!draft) return;
    setSaving(true);
    setError("");
    const body = {
      name: draft.name.trim(),
      status: draft.status,
      value: Number(draft.value || 0),
      contact_name: draft.contact_name.trim(),
      notes: draft.notes.trim(),
      event_id: draft.event_id || null,
      event_role: draft.event_role.trim(),
    };
    const res = await fetch(draft.id ? `/api/sponsors/${draft.id}` : "/api/sponsors", {
      method: draft.id ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setSaving(false);
    if (!res.ok) {
      const payload = (await res.json().catch(() => null)) as { error?: string } | null;
      setError(payload?.error ?? "Could not save that sponsor.");
      return;
    }
    setDraft(null);
    router.refresh();
  }

  async function remove(id: string) {
    if (!confirm("Remove this sponsor and its event links?")) return;
    const res = await fetch(`/api/sponsors/${id}`, { method: "DELETE" });
    if (!res.ok) {
      setError("Could not delete that sponsor.");
      return;
    }
    router.refresh();
  }

  const total = sponsors
    .filter((sponsor) => sponsor.status !== "prospect")
    .reduce((sum, sponsor) => sum + sponsor.value, 0);

  return (
    <div className="space-y-8">
      <PageHeader
        kicker="Partnerships"
        title="Sponsorships"
        description="Prospects, active partners, and renewals, with the public events they support."
        actions={
          canManage && schemaReady ? (
            <Button type="button" onClick={() => setDraft(emptyDraft)}>
              Add sponsor
            </Button>
          ) : null
        }
      />

      {!schemaReady ? (
        <Card padding="lg">
          <p className="text-sm text-harley-text">
            Sponsorship tables are not in this Supabase project yet. Run{" "}
            <span className="font-mono text-harley-orange">supabase-migration-museum-events-os.sql</span>{" "}
            in the SQL editor, then refresh.
          </p>
        </Card>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-3">
        <Card padding="md">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-harley-text-muted">Partners</p>
          <p className="metric-value mt-1 font-display-heading text-2xl text-harley-text">{sponsors.length}</p>
        </Card>
        <Card padding="md">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-harley-text-muted">Active + renewal value</p>
          <p className="metric-value mt-1 font-display-heading text-2xl text-harley-text">{formatUsd(total)}</p>
        </Card>
        <Card padding="md">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-harley-text-muted">Linked events</p>
          <p className="metric-value mt-1 font-display-heading text-2xl text-harley-text">
            {sponsors.reduce((sum, sponsor) => sum + sponsor.events.length, 0)}
          </p>
        </Card>
      </div>

      {draft ? (
        <Card padding="lg" className="space-y-4">
          <h2 className="font-display-heading text-lg font-semibold">{draft.id ? "Edit sponsor" : "New sponsor"}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Name" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
            <Select
              label="Status"
              value={draft.status}
              onChange={(e) => setDraft({ ...draft, status: e.target.value as SponsorStatus })}
              options={SPONSOR_STATUSES}
            />
            <Input
              label="Value ($)"
              type="number"
              min={0}
              value={draft.value}
              onChange={(e) => setDraft({ ...draft, value: e.target.value })}
            />
            <Input
              label="Contact"
              value={draft.contact_name}
              onChange={(e) => setDraft({ ...draft, contact_name: e.target.value })}
            />
            <Select
              label="Linked event"
              value={draft.event_id}
              onChange={(e) => setDraft({ ...draft, event_id: e.target.value })}
              options={[{ value: "", label: "None" }, ...events.map((event) => ({ value: event.id, label: event.name }))]}
            />
            <Input
              label="Role on that event"
              value={draft.event_role}
              onChange={(e) => setDraft({ ...draft, event_role: e.target.value })}
              placeholder="Title, presenting, fleet"
            />
          </div>
          <Textarea label="Notes" value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} rows={3} />
          {error ? <p className="text-sm text-harley-danger">{error}</p> : null}
          <div className="flex gap-2">
            <Button type="button" onClick={() => void save()} disabled={saving || !draft.name.trim()}>
              {saving ? "Saving…" : "Save"}
            </Button>
            <Button type="button" variant="secondary" onClick={() => setDraft(null)}>
              Cancel
            </Button>
          </div>
        </Card>
      ) : null}

      {schemaReady && sponsors.length === 0 && !draft ? (
        <Card padding="lg" className="border-dashed">
          <p className="font-display-heading text-lg font-semibold text-harley-text">
            No partners on the books yet
          </p>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-harley-text-muted">
            Add a title sponsor for a public night, or a renewal for the demo fleet. Each card
            shows status, value, and the museum events they support.
          </p>
        </Card>
      ) : null}

      <div className="grid gap-3 lg:grid-cols-2">
        {sponsors.map((sponsor) => {
          const statusLabel =
            SPONSOR_STATUSES.find((status) => status.value === sponsor.status)?.label ??
            sponsor.status;
          const statusClass =
            sponsor.status === "active"
              ? "bg-harley-success/15 text-harley-success"
              : sponsor.status === "renewal"
                ? "bg-museum-brass/15 text-museum-brass"
                : "bg-surface-base text-harley-text-muted";
          return (
          <Card key={sponsor.id} padding="lg" variant="glass">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display-heading text-lg font-semibold text-harley-text">{sponsor.name}</h2>
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.08em] ${statusClass}`}>
                    {statusLabel}
                  </span>
                </div>
                <p className="metric-value mt-2 font-display-heading text-2xl text-harley-text">
                  {formatUsd(sponsor.value)}
                </p>
                {sponsor.contact_name ? (
                  <p className="mt-1 text-sm text-harley-text-muted">{sponsor.contact_name}</p>
                ) : null}
                {sponsor.notes ? <p className="mt-2 max-w-xl text-sm leading-relaxed text-harley-text-muted">{sponsor.notes}</p> : null}
              </div>
              {canManage ? (
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      setDraft({
                        id: sponsor.id,
                        name: sponsor.name,
                        status: sponsor.status,
                        value: String(sponsor.value),
                        contact_name: sponsor.contact_name,
                        notes: sponsor.notes,
                        event_id: sponsor.events[0]?.event_id ?? "",
                        event_role: sponsor.events[0]?.role ?? "",
                      })
                    }
                  >
                    Edit
                  </Button>
                  <Button type="button" variant="danger" size="sm" onClick={() => void remove(sponsor.id)}>
                    Delete
                  </Button>
                </div>
              ) : null}
            </div>
            {sponsor.events.length > 0 ? (
              <ul className="mt-4 flex flex-wrap gap-2">
                {sponsor.events.map((event) => (
                  <li key={event.event_id} className="rounded-full border border-border-subtle px-2.5 py-1 text-xs text-harley-text-muted">
                    {event.event_name}
                    {event.role ? ` · ${event.role}` : ""}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-xs text-harley-text-muted">Not linked to an event yet.</p>
            )}
          </Card>
          );
        })}
      </div>
    </div>
  );
}
