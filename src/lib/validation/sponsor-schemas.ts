import { z } from "zod";
import { SPONSOR_STATUSES, type SponsorStatus } from "@/types/database";
import { BUDGET_AMOUNT_MAX } from "@/lib/validation/api-schemas";

const STATUS_VALUES = SPONSOR_STATUSES.map((status) => status.value) as [
  SponsorStatus,
  ...SponsorStatus[],
];

export const sponsorWriteSchema = z
  .object({
    name: z.string().trim().min(1).max(200),
    status: z.enum(STATUS_VALUES),
    value: z.number().finite().min(0).max(BUDGET_AMOUNT_MAX),
    contact_name: z.string().trim().max(200).default(""),
    notes: z.string().trim().max(5000).default(""),
    event_id: z.string().uuid().nullable().optional(),
    event_role: z.string().trim().max(120).optional(),
  })
  .strict();
