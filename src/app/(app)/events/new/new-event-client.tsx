"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { MuseumEventIntakeForm } from "@/components/events/museum-event-intake-form";
import { apiCreateEvent, type CreateEventApiBody } from "@/lib/events-api-client";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export function NewEventClient() {
  const router = useRouter();

  const handleCreate = useCallback(
    async (body: CreateEventApiBody) => {
      const event = await apiCreateEvent(body);
      router.push(`/events/${event.id}`);
    },
    [router]
  );

  return (
    <div className="max-w-3xl">
      <Link
        href="/dashboard"
        className="mb-6 inline-flex items-center gap-2 text-sm text-harley-text-muted transition-colors hover:text-harley-orange"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Dashboard
      </Link>
      <MuseumEventIntakeForm
        onSubmit={handleCreate}
        onCancel={() => router.push("/dashboard")}
      />
    </div>
  );
}
