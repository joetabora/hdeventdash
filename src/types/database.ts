export type UserRole = "admin" | "manager" | "staff";

export interface Organization {
  id: string;
  name: string;
  created_at: string;
  /** Default SPM / art request form URL (per-event override in playbook_marketing). */
  marketing_art_form_url?: string | null;
}

export interface OrganizationMember {
  id: string;
  organization_id: string;
  user_id: string;
  created_at: string;
}

export interface UserRoleRecord {
  id: string;
  user_id: string;
  organization_id: string;
  role: UserRole;
  created_at: string;
}

export type EventStatus =
  | "idea"
  | "planning"
  | "in_progress"
  | "ready_for_execution"
  | "live_event"
  | "completed";

export const EVENT_STATUSES: { value: EventStatus; label: string }[] = [
  { value: "idea", label: "Idea" },
  { value: "planning", label: "Planning" },
  { value: "in_progress", label: "In Progress" },
  { value: "ready_for_execution", label: "Ready for Execution" },
  { value: "live_event", label: "Live Event" },
  { value: "completed", label: "Completed" },
];

export type EventType =
  | "ride"
  | "open_house"
  | "demo_day"
  | "community"
  | "sales_promo"
  | "fundraiser"
  | "other";

export const EVENT_TYPES: { value: EventType; label: string }[] = [
  { value: "ride", label: "Group ride" },
  { value: "open_house", label: "Open house" },
  { value: "demo_day", label: "Demo / test ride day" },
  { value: "community", label: "Community / charity" },
  { value: "sales_promo", label: "Sales / promo event" },
  { value: "fundraiser", label: "Fundraiser" },
  { value: "other", label: "Other" },
];

/** Museum programming track. Independent of analytics `event_type`. */
export type EventTrack = "public" | "private";

export const EVENT_TRACKS: {
  value: EventTrack;
  label: string;
  hint: string;
}[] = [
  {
    value: "public",
    label: "Public / Consumer",
    hint: "Bike nights, demo rides, festivals, riding experiences, community activations",
  },
  {
    value: "private",
    label: "Private / 1903",
    hint: "Weddings, corporate meetings, social gatherings, client rentals",
  },
];

export type SponsorStatus = "prospect" | "active" | "renewal";

export const SPONSOR_STATUSES: { value: SponsorStatus; label: string }[] = [
  { value: "prospect", label: "Prospect" },
  { value: "active", label: "Active" },
  { value: "renewal", label: "Renewal" },
];

export interface Sponsor {
  id: string;
  organization_id: string;
  name: string;
  status: SponsorStatus;
  /** Annual or event commitment in USD. */
  value: number;
  contact_name: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface SponsorEventLink {
  event_id: string;
  event_name: string;
  role: string;
}

export interface Event {
  id: string;
  organization_id: string;
  name: string;
  date: string;
  /** Display-only venue label */
  location: string;
  /** Canonical venue key for budgets, filters, and caps */
  location_key: string;
  owner: string;
  status: EventStatus;
  description: string;
  onedrive_link: string | null;
  is_live_mode: boolean;
  created_at: string;
  updated_at: string;
  user_id: string;
  attendance: number | null;
  recap_notes: string | null;
  /** Planning scratch pad (meeting notes, ideas while coordinating). */
  planning_notes?: string | null;
  sales_estimate: number | null;
  is_archived: boolean;
  /** ROI / outcome tracking (null/omitted until migration applied) */
  roi_leads_generated?: number | null;
  roi_bikes_sold?: number | null;
  roi_service_revenue?: number | null;
  roi_motorclothes_revenue?: number | null;
  roi_bike_sales_revenue?: number | null;
  roi_event_cost?: number | null;
  /** Analytics segment (optional until migration) */
  event_type?: EventType | null;
  /** Public consumer vs private 1903 programming (optional until migration). */
  event_track?: EventTrack | null;
  /** Planned / actual spend (optional until budgets migration) */
  planned_budget?: number | null;
  actual_budget?: number | null;
  /** Event Purpose & Goals (playbook) */
  event_goals?: string | null;
  /** Core Activities from Event Framework (playbook) */
  core_activities?: string | null;
  /** Giveaway description (playbook promotions) */
  giveaway_description?: string | null;
  /** Link to giveaway/QR site (e.g. Mixer) */
  giveaway_link?: string | null;
  /** RSVP incentive description */
  rsvp_incentive?: string | null;
  /** Link to RSVP site */
  rsvp_link?: string | null;
  /** Whether this event includes a swap meet section */
  has_swap_meet?: boolean;
  /** Event start / end time (display; free text). */
  event_time_start?: string | null;
  event_time_end?: string | null;
  /**
   * Full-playbook workflow payload (pre-event flags, framework costs, copy prompts, materials grid, roles).
   */
  playbook_workflow?: unknown | null;
  playbook_marketing?: unknown | null;
  /** Playbook phase. Optional until the lifecycle migration is applied. */
  lifecycle_phase?: string | null;
  /** Weekly leadership signal set by the event team. */
  weekly_status?: "green" | "yellow" | "red" | null;
  projected_attendance?: number | null;
  /** Phase 1 concept captured on the museum intake form. */
  concept_theme?: string | null;
  target_audience?: string | null;
  intended_experience?: string | null;
  primary_objectives?: string | null;
  museum_goal_alignment?: string | null;
  /** Phase 2 sponsorship or revenue target. */
  sponsorship_target?: number | null;
  contingency_amount?: number | null;
  expense_plan?: {
    entertainment?: number | null;
    production?: number | null;
    marketing?: number | null;
    food_beverage?: number | null;
    staffing?: number | null;
    contingency?: number | null;
    sponsorship_offset?: number | null;
  } | null;
  eval_sponsorship?: string | null;
  eval_guest_feedback?: string | null;
  eval_lessons?: string | null;
  /** Hosted registration (public RSVP page at /e/<public_slug>). */
  registration_enabled?: boolean;
  /** Max total attendees (sum of party sizes); null = unlimited. */
  registration_capacity?: number | null;
  public_slug?: string | null;
}

export type RegistrationStatus = "registered" | "checked_in" | "cancelled";

/** Attendee RSVP captured on the public event page. */
export interface EventRegistration {
  id: string;
  event_id: string;
  name: string;
  email: string;
  phone: string;
  party_size: number;
  status: RegistrationStatus;
  confirmation_code: string;
  checked_in_at: string | null;
  created_at: string;
  updated_at: string;
}

/** Org cap for a calendar month and location_key (matches event.location_key). */
export interface MonthlyBudget {
  id: string;
  organization_id: string;
  /** First day of month, e.g. 2025-03-01 */
  month: string;
  /** Display-only label for this cap */
  location: string;
  /** Canonical venue key (same normalization as events.location_key) */
  location_key: string;
  budget_amount: number;
  created_at: string;
  updated_at: string;
}

export interface ChecklistItem {
  id: string;
  event_id: string;
  section: string;
  label: string;
  is_checked: boolean;
  assignee: string | null;
  comment: string | null;
  /** Optional estimated spend for this line item (managers); counts toward monthly venue cap with planned_budget. */
  estimated_cost: number | null;
  sort_order: number;
  created_at: string;
  /** Playbook milestone fields. Optional until the lifecycle migration is applied. */
  milestone_status?: "not_started" | "in_progress" | "complete" | "blocked" | null;
  owner_role?: string | null;
  deadline?: string | null;
  offset_days?: number | null;
  is_approval?: boolean | null;
  is_checkpoint?: boolean | null;
  signed_off_by?: string | null;
  signed_off_at?: string | null;
}

export type DocumentTag =
  | "contract"
  | "invoice"
  | "flyer"
  | "photo"
  | "receipt"
  | "w9"
  | "liability_waiver"
  | "layout"
  | "other";

export const DOCUMENT_TAGS: { value: DocumentTag; label: string }[] = [
  { value: "contract", label: "Contract" },
  { value: "invoice", label: "Invoice" },
  { value: "flyer", label: "Flyer" },
  { value: "photo", label: "Photo" },
  { value: "receipt", label: "Receipt" },
  { value: "w9", label: "W-9" },
  { value: "liability_waiver", label: "Liability Waiver" },
  { value: "layout", label: "Layout / Floor Plan" },
  { value: "other", label: "Other" },
];

export interface EventDocument {
  id: string;
  event_id: string;
  file_name: string;
  file_path: string;
  file_size: number;
  tag: DocumentTag;
  uploaded_by: string;
  created_at: string;
}

export interface EventComment {
  id: string;
  event_id: string;
  user_id: string;
  user_email: string;
  content: string;
  created_at: string;
}

export type MediaTag = "social_media" | "recap" | "marketing_asset";

export const MEDIA_TAGS: { value: MediaTag; label: string }[] = [
  { value: "social_media", label: "Social Media" },
  { value: "recap", label: "Recap" },
  { value: "marketing_asset", label: "Marketing Asset" },
];

export interface EventMedia {
  id: string;
  event_id: string;
  file_name: string;
  file_path: string;
  file_size: number;
  file_type: string;
  tag: MediaTag;
  uploaded_by: string;
  created_at: string;
}

export type OpsFeedEntryType =
  | "note"
  | "idea"
  | "call"
  | "vendor"
  | "sponsor"
  | "reminder"
  | "issue"
  | "improvement"
  | "staffing"
  | "marketing"
  | "social";

export const OPS_FEED_ENTRY_TYPES: { value: OpsFeedEntryType; label: string }[] =
  [
    { value: "note", label: "Note" },
    { value: "idea", label: "Idea" },
    { value: "call", label: "Phone call" },
    { value: "vendor", label: "Vendor" },
    { value: "sponsor", label: "Sponsor" },
    { value: "reminder", label: "Reminder" },
    { value: "issue", label: "Issue" },
    { value: "improvement", label: "Improvement" },
    { value: "staffing", label: "Staffing" },
    { value: "marketing", label: "Marketing" },
    { value: "social", label: "Social media" },
  ];

export type OpsFeedPriority = "low" | "normal" | "high" | "urgent";

export const OPS_FEED_PRIORITIES: { value: OpsFeedPriority; label: string }[] = [
  { value: "low", label: "Low" },
  { value: "normal", label: "Normal" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
];

export type OpsFeedEntryStatus = "active" | "archived" | "resolved";

export const OPS_FEED_ENTRY_STATUSES: {
  value: OpsFeedEntryStatus;
  label: string;
}[] = [
  { value: "active", label: "Active" },
  { value: "archived", label: "Archived" },
  { value: "resolved", label: "Resolved" },
];

export interface OpsFeedEntry {
  id: string;
  organization_id: string;
  created_at: string;
  updated_at: string;
  title: string;
  content: string;
  entry_type: OpsFeedEntryType;
  priority: OpsFeedPriority;
  tags: string[];
  event_id: string | null;
  created_by: string;
  created_by_email: string;
  status: OpsFeedEntryStatus;
}

/** Entry with optional joined event summary (list views). */
export interface OpsFeedEntryWithEvent extends OpsFeedEntry {
  event?: { id: string; name: string; date: string } | null;
}

export type VendorParticipationStatus =
  | "invited"
  | "confirmed"
  | "participated"
  | "declined"
  | "cancelled";

export const VENDOR_PARTICIPATION_STATUSES: {
  value: VendorParticipationStatus;
  label: string;
}[] = [
  { value: "invited", label: "Invited" },
  { value: "confirmed", label: "Confirmed" },
  { value: "participated", label: "Participated" },
  { value: "declined", label: "Declined" },
  { value: "cancelled", label: "Cancelled" },
];

export const VENDOR_CATEGORY_PRESETS = [
  "Food Truck",
  "Entertainment / Band",
  "Merchandise Vendor",
  "Charity / Nonprofit",
  "Other",
] as const;

/** Organization vendor directory entry */
export interface Vendor {
  id: string;
  organization_id: string;
  name: string;
  contact_name: string;
  email: string;
  phone: string;
  website: string;
  category: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

/** Link between an event and a vendor (row kept for participation history when detached). */
export interface EventVendor {
  id: string;
  event_id: string;
  vendor_id: string;
  role: string;
  participation_status: VendorParticipationStatus;
  notes: string;
  agreed_fee: number | null;
  fee_notes: string;
  detached_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface EventVendorWithVendor extends EventVendor {
  vendor: Vendor;
}

export interface EventVendorWithEvent extends EventVendor {
  event: Pick<Event, "id" | "name" | "date" | "status" | "location">;
}

export type SwapMeetSpotSize = "10x10" | "10x20";

export const SWAP_MEET_SPOT_SIZES: { value: SwapMeetSpotSize; label: string }[] = [
  { value: "10x10", label: "10×10" },
  { value: "10x20", label: "10×20" },
];

export interface SwapMeetSpot {
  id: string;
  event_id: string;
  name: string;
  phone: string;
  email: string;
  spot_size: SwapMeetSpotSize;
  waiver_file_path: string | null;
  waiver_file_name: string | null;
  created_at: string;
}

export const CHECKLIST_SECTIONS = [
  "Pre-Event Preparation",
  "Checklist / Materials",
  "Event Week Flow",
  "Post-Event Follow-Up",
  "Roles & Responsibilities",
  "Metrics for Success",
] as const;

export type ChecklistSection = (typeof CHECKLIST_SECTIONS)[number];

export const DEFAULT_CHECKLIST_ITEMS: Record<ChecklistSection, string[]> = {
  "Pre-Event Preparation": [
    "Finalize theme & core activities",
    "Secure outside vendors (food truck, band, charity, etc.)",
    "Entertainment/Music booked",
    "Catering/food vendor confirmed",
    "Merchant vendor confirmed",
    "Decor/Misc materials sourced",
    "Permits/approvals submitted (food, music, raffles)",
    "Request marketing assets from Chryssi/SPM (dates, details, media types)",
    "Flyer created (print & digital)",
    "Social media graphics created (FB/IG, stories, reels)",
    "CRM email segment prepared",
    "Website event listing updated with SEO description",
    "Event → Website: proofread summary, SEO title, and meta description in the page builder",
    "Event → Website: upload hero/web banners and verify mobile + desktop layouts",
    "Event → Website: publish (or schedule) and copy the final public URL into Marketing & publish",
    "Event → Facebook: create the FB event with correct date, time, and address",
    "Event → Facebook: add cover + key graphics; pin essentials in discussion if needed",
    "Share event details with team managers",
    "Assign staff roles (grill, games, raffles, etc.)",
    "Create layout (indoor/outdoor) and present to managers",
  ],
  "Checklist / Materials": [
    "Tent",
    "Tables",
    "Tablecloths",
    "Chairs",
    "FB graphic (1200×1200) posted",
    "IG graphic (1080×1920) posted",
    "Web banner",
    "Email graphic",
    "Email script",
    "Phone script",
    "Text script",
    "Text blast sent",
    "Motorcycle staged",
    "Flyers printed",
    "Bounce back cash",
    "Giveaway keyword set up",
    "Giveaway item",
    "Other swag",
    "iPad",
    "Poster sign/holder",
    "Guitar",
    "Balloons",
    "Flags",
  ],
  "Event Week Flow": [
    "Monday: Post 'This Week at HD' teaser on socials",
    "Tuesday: Send CRM email blast",
    "Tuesday: Place catering/DoorDash orders",
    "Wednesday: Push mid-week teaser ('3 Days Away!')",
    "Friday: 'Happening Tomorrow' post + reminder email",
    "Friday: Confirm vendors and deliveries",
    "Friday: Prepare prize, table & signage",
    "Saturday setup: Tents",
    "Saturday setup: Grill",
    "Saturday setup: Tables & signage",
    "Saturday setup: Prize entry station",
    "Saturday: Staff reminders sent",
    "Saturday: Capture photo/video content",
  ],
  "Post-Event Follow-Up": [
    "Within 24h: Post event photos/videos ('Thanks for riding out!')",
    "Within 24h: Collect raffle entries & track leads in CRM",
    "Within 3 days: Send follow-up email (thanks + promote next event)",
    "Manager meeting: Share recap (attendance, leads, sales impact)",
  ],
  "Roles & Responsibilities": [
    "Marketing lead assigned",
    "Sales team roles assigned",
    "Service team roles assigned",
    "MotorClothes team roles assigned",
    "GM/Owner briefed",
    "Volunteers/charities confirmed",
  ],
  "Metrics for Success": [
    "Event attendance (foot traffic) recorded",
    "Leads captured (entries/keywords collected)",
    "Sales lift tracked (MotorClothes, Parts, Sales during event)",
    "Social media engagement reviewed (reach, comments, shares)",
    "Customer feedback collected",
  ],
};
