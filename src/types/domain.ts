// types/domain.ts
// Canonical frontend domain entities aligned to the backend schema.
// Endpoint-specific JSON projections live in api.ts, catalog.ts, and intake.ts.
// Keep domain entities distinct from request DTOs and route-specific response shapes.

// Serialization: Decimal → string, BigInt → string, DateTime → ISO string.

// ============================================================
// ENUMS (verbatim backend casing)
// ============================================================

export type ProgramStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";
export type CourseStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";
export type CourseLevel = "BEGINNER" | "INTERMEDIATE" | "ADVANCED" | "PROFESSIONAL";

/** Lowercase on the backend — do not uppercase. */
export type Role = "student" | "instructor" | "admin" | "superadmin" | "support";

export type VideoProvider = "BUNNY" | "AWS" | "CLOUDFLARE" | "MUX";
export type VideoStatus = "QUEUED" | "PROCESSING" | "UPLOADED" | "READY" | "FAILED";
export type TopicContentType = "VIDEO" | "ARTICLE" | "FILE" | "URL" | "PDF";
export type ResourceType = "FILE" | "PDF" | "EXCEL" | "WORD" | "TEMPLATE" | "LINK";
export type ResourceStatus = "QUEUED" | "PROCESSING" | "READY" | "FAILED";
export type TopicResourceStatus = ResourceStatus;
export type CohortCompletionPolicy = "READ_ONLY" | "ACTIVE" | "CLOSED";
export type LearningAttemptStatus = "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED" | "ABANDONED";

export type EnrollmentStatus = "ACTIVE" | "EXPIRED" | "SUSPENDED" | "REVOKED";
/** How the enrollment was CREATED. Renewals do not change this. */
export type EnrollmentSource = "PURCHASE" | "ADMIN_GRANT" | "COHORT_SEAT";

export type PaymentStatus = "PENDING" | "PAID" | "FAILED" | "REFUNDED";
export type PaymentGateway = "PAYSTACK" | "FLUTTERWAVE" | "STRIPE";

export type StudentStatus = "ACTIVE" | "SUSPENDED" | "ALUMNI" | "WITHDRAWN";
export type StudentRegistrationSource = "MANUAL" | "CSV_IMPORT" | "APPLICATION";

export type LearningMode = "ONLINE" | "PHYSICAL" | "HYBRID";
export type CohortStatus = "DRAFT" | "UPCOMING" | "ACTIVE" | "COMPLETED" | "ARCHIVED" | "CANCELLED";
export type CohortMemberStatus = "ACTIVE" | "SUSPENDED" | "EXPIRED" | "REMOVED" | "COMPLETED";
export type CohortMemberSource = "PURCHASE" | "ADMIN" | "IMPORT";

export type ApplicantStatus = "PENDING" | "REVIEWED" | "APPROVED" | "REJECTED";

export type AnnouncementAudience = "ALL_STUDENTS" | "TARGETED";
export type AnnouncementStatus =
  | "DRAFT"
  | "SCHEDULED"
  | "PUBLISHING"
  | "PUBLISHED"
  | "FAILED"
  | "CANCELLED";

export type NotificationType =
  | "STUDENT_REGISTERED"
  | "ENROLLMENT_GRANTED"
  | "ANNOUNCEMENT"
  | "LIVE_SESSION_SCHEDULED"
  | "LIVE_SESSION_UPDATED"
  | "LIVE_SESSION_REMINDER"
  | "LIVE_SESSION_CANCELLED"
  | "SEAT_CONFIRMED"
  | "ACCESS_ENDING_SOON"
  | "SYSTEM";

export type DeliveryChannel = "EMAIL";
export type DeliveryStatus = "PENDING" | "SENT" | "DELIVERED" | "BOUNCED" | "FAILED";

export type LiveSessionProvider =
  | "ZOOM"
  | "GOOGLE_MEET"
  | "MICROSOFT_TEAMS"
  | "JITSI"
  | "LIVEKIT"
  | "OTHER";

export type LiveSessionStatus = "SCHEDULED" | "LIVE" | "ENDED" | "CANCELLED";
export type LiveSessionDeliveryMode = "ONLINE" | "PHYSICAL" | "HYBRID";
export type RecordingSource = "ZOOM_IMPORT" | "LIVEKIT_EGRESS" | "MANUAL_UPLOAD";
export type ChatMessageType = "TEXT" | "IMAGE" | "SYSTEM";

export type AttendanceOutcome =
  | "PRESENT"
  | "LATE"
  | "LEFT_EARLY"
  | "ABSENT"
  | "EXCUSED"
  | "UNVERIFIED";
export type AttendanceRecordState = "PROVISIONAL" | "FINALIZED" | "REOPENED";
export type AttendanceEventType =
  | "CHECK_IN"
  | "CHECK_OUT"
  | "PROVIDER_JOIN"
  | "PROVIDER_LEAVE"
  | "MANUAL_PRESENT"
  | "MANUAL_ABSENT"
  | "AUTOMATED_RECONCILIATION"
  | "ADMIN_CORRECTION";
export type AttendanceEvidenceSource = "QR" | "MANUAL_SHEET" | "PROVIDER" | "SYSTEM" | "ADMIN";
export type AttendanceRequestStatus = "PENDING" | "APPROVED" | "REJECTED" | "WITHDRAWN";

// ============================================================
// IDENTITY / SESSION
// ============================================================

export type InstructorSummary = {
  id: string;
  name: string | null;
  profileImage: string | null;
};

/**
 * Role is account type only. Registered student =
 * studentProfile?.status === "ACTIVE" (never infer from role alone).
 */
export interface SessionUser {
  id: string;
  name: string | null;
  email: string;
  role: Role;
  emailVerified: boolean;
  profileImage: string | null;
  studentProfile?: { status: StudentStatus | "PENDING" | "REJECTED" } | null;
}

// ============================================================
// STUDENT
// ============================================================

export interface StudentProfile {
  id: string;
  userId: string;
  studentCode: string | null;
  status: StudentStatus;
  statusReason: string | null;
  statusChangedAt: string | null;
  registrationSource: StudentRegistrationSource;
  registeredById: string | null;
  registeredAt: string;
  applicantId: string | null;
  importBatchId: string | null;
  createdAt: string;
  updatedAt: string;
}

// ============================================================
// PROGRAM
// ============================================================

export interface Program {
  id: string;
  title: string;
  description: string;
  image: string | null;
  slug: string;
  status: ProgramStatus;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProgramWithCount extends Program {
  _count: { courses: number };
}

/** Join row. Order by `position`, never by array index. */
export interface ProgramCourse {
  position: number;
  course: Pick<
    Course,
    "id" | "title" | "slug" | "thumbnail" | "status" | "level" | "totalDurationSeconds"
  > & {
    pricings: Array<{
      id: string;
      name: string | null;
      price: string;
      currency: string;
      isFree: boolean;
      accessDurationDays: number | null;
    }>;
  };
}

export interface ProgramDetail
  extends Pick<Program, "id" | "title" | "slug" | "description" | "image" | "status" | "createdAt" | "updatedAt"> {
  courses: ProgramCourse[];
}

// ============================================================
// COURSE
// ============================================================

/**
 * No programId/program — ProgramCourse is the only Program ↔ Course link.
 */
export interface Course {
  id: string;
  title: string;
  slug: string;
  code: string;
  description: string;
  thumbnail: string | null;
  videoPreview: string | null;
  level: CourseLevel;
  tags: string[];
  status: CourseStatus;
  issuesCertificate: boolean;
  instructorId: string | null;
  /** Denormalized SUM(Module.totalDurationSeconds). Read only. */
  totalDurationSeconds: number;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CourseWithInstructor extends Course {
  instructor: InstructorSummary | null;
}

export interface CourseWithModules extends CourseWithInstructor {
  modules: ModuleWithTopics[];
}

export interface CourseWithPricing extends CourseWithInstructor {
  pricings: CoursePricing[];
}

// ============================================================
// COURSE PRICING
// ============================================================

/**
 * accessDurationDays is the only duration source of truth.
 * null = lifetime. bonusDays is free extra days on top (0 = none).
 */
export interface CoursePricing {
  id: string;
  courseId: string;
  name: string | null;
  /** Decimal as string — Number(price) only for arithmetic. */
  price: string;
  isFree: boolean;
  currency: string;
  accessDurationDays: number | null;
  bonusDays: number;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
}

// ============================================================
// CURRICULUM
// ============================================================

export interface Module {
  id: string;
  title: string;
  description: string | null;
  slug: string;
  courseId: string;
  position: number;
  totalDurationSeconds: number;
  views: number;
  completions: number;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface ModuleWithTopics extends Module {
  topics: TopicWithRelations[];
}

export interface Topic {
  id: string;
  title: string;
  contentType: TopicContentType;
  contentBody: string | null;
  contentUrl: string | null;
  slug: string;
  moduleId: string;
  position: number;
  durationSeconds: number;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface TopicWithRelations extends Topic {
  videoAsset: VideoAsset | null;
  resources: TopicResource[];
}

// ============================================================
// VIDEO / RESOURCES
// ============================================================

export interface VideoAssetProviderData {
  bucket?: string;
  region?: string;
  playbackIds?: string[];
  libraryId?: string;
  streamUid?: string;
  [key: string]: unknown;
}

export interface VideoAsset {
  id: string;
  topicId: string;
  provider: VideoProvider;
  providerAssetId: string | null;
  status: VideoStatus;
  durationSeconds: number | null;
  thumbnailUrl: string | null;
  fileSizeBytes: string | null;
  width: number | null;
  height: number | null;
  providerData: VideoAssetProviderData | null;
  retryCount: number;
  lastError: string | null;
  readyAt: string | null;
  createdAt: string;
  updatedAt: string;
  // No playbackUrl — resolved dynamically server-side.
}

export interface TopicResource {
  id: string;
  topicId: string;
  type: ResourceType;
  title: string;
  storageKey: string | null;
  url: string | null;
  mimeType: string | null;
  status: TopicResourceStatus;
  retryCount: number;
  lastError: string | null;
  readyAt: string | null;
  sizeBytes: number | null;
  position: number;
  createdAt: string;
  updatedAt: string;
}

// ============================================================
// ENROLLMENT / PROGRESS
// ============================================================

/**
 * Access state only. Payment state lives on Order/Payment.
 * Evaluate access with status + startedAt + expiresAt (hasActiveAccess).
 */
export interface Enrollment {
  id: string;
  userId: string;
  courseId: string;
  /** Null for ADMIN_GRANT and typically COHORT_SEAT. */
  pricingId: string | null;
  source: EnrollmentSource;
  grantedById: string | null;
  grantReason: string | null;
  /** Set when source = COHORT_SEAT. */
  cohortId: string | null;
  orderItemId: string | null;
  orderId: string | null;
  status: EnrollmentStatus;
  startedAt: string;
  /** null = lifetime. */
  expiresAt: string | null;
  completedAt: string | null;
  progressPercentage: number;
}

/** List/detail responses should include this computed flag from the API. */
export type EnrollmentWithAccess = Enrollment & { hasAccess: boolean };

/** Exact learner list projection from enrollment.repo.ts. */
export interface EnrollmentListItem {
  id: string;
  courseId: string;
  source: EnrollmentSource;
  status: EnrollmentStatus;
  startedAt: string;
  expiresAt: string | null;
  completedAt: string | null;
  progressPercentage: number;
  hasAccess: boolean;
  course: Pick<Course, "id" | "title" | "slug" | "thumbnail">;
  pricing: Pick<CoursePricing, "id" | "name" | "accessDurationDays"> | null;
}

export interface EnrollmentWithCourse extends EnrollmentWithAccess {
  course: CourseWithInstructor;
  pricing: CoursePricing | null;
}

export interface EnrollmentWithProgress extends EnrollmentWithCourse {
  certificate: Certificate[];
  progressRecords: Progress[];
}

export type WatchedRange = [start: number, end: number];

export interface LearningAttempt {
  id: string;
  enrollmentId: string;
  cohortId: string | null;
  status: LearningAttemptStatus;
  startedAt: string | null;
  completedAt: string | null;
  isLegacy: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Progress {
  id: string;
  enrollmentId: string;
  topicId: string;
  attemptId: string | null;
  completed: boolean;
  watchedSeconds: number | null;
  watchedRanges: WatchedRange[] | null;
  lastWatchedAt: string | null;
  duration: number | null;
  updatedAt: string;
}

// ============================================================
// COHORT / SEATS
// ============================================================

export interface Cohort {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  centre: string | null;
  status: CohortStatus;
  startsAt: string | null;
  endsAt: string | null;
  /** null = unlimited. */
  capacity: number | null;
  createdById: string;
  deletedAt: string | null;
  completionPolicy: CohortCompletionPolicy;
  createdAt: string;
  updatedAt: string;
}

export interface CohortCourse {
  id: string;
  cohortId: string;
  courseId: string;
  createdAt: string;
  course?: Pick<Course, "id" | "title" | "slug" | "thumbnail">;
}

export interface CohortInstructor {
  id: string;
  cohortId: string;
  userId: string;
  createdAt: string;
}

/**
 * Live/community access ends at expiresAt (usually cohort end).
 * Bundled content can outlive this via Enrollment COHORT_SEAT + bonus.
 */
export interface CohortMember {
  id: string;
  cohortId: string;
  userId: string;
  status: CohortMemberStatus;
  source: CohortMemberSource;
  joinedAt: string;
  leftAt: string | null;
  expiresAt: string | null;
  orderItemId: string | null;
  chatMutedUntil: string | null;
}

export type CohortMemberWithAccess = CohortMember & { hasAccess: boolean };

/** Purchasable seat. Sold through OrderItem like CoursePricing. */
export interface CohortOffer {
  id: string;
  cohortId: string;
  name: string;
  price: string;
  currency: string;
  includesCourseAccess: boolean;
  bonusDays: number;
  opensAt: string | null;
  closesAt: string | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
  cohort?: Pick<
    Cohort,
    "id" | "name" | "slug" | "status" | "startsAt" | "endsAt" | "capacity" | "centre"
  >;
}

// ============================================================
// ORDERS / PAYMENTS / CART
// ============================================================

export interface Order {
  id: string;
  /** Required — no guest checkout. */
  userId: string;
  idempotencyKey: string | null;
  email: string | null;
  name: string | null;
  phone: string | null;
  totalAmount: string;
  isFreeOrder: boolean;
  currency: string;
  status: PaymentStatus;
  createdAt: string;
  updatedAt: string;
  expiresAt: string | null;
}

/**
 * Exactly one of pricingId | cohortOfferId.
 * bonusDays is a snapshot from the offer at order creation.
 */
export interface OrderItem {
  id: string;
  orderId: string;
  pricingId: string | null;
  cohortOfferId: string | null;
  bonusDays: number;
  unitPrice: string;
  quantity: number;
  includesCourseAccess: boolean | null;
  includedCourseIds: string[];
  cohortEndsAt: string | null;
  createdAt: string;
}

export interface OrderWithItems extends Order {
  items: (OrderItem & {
    pricing: CoursePricing | null;
    cohortOffer: CohortOffer | null;
  })[];
}

export interface Payment {
  id: string;
  userId: string;
  reference: string;
  gatewayEventId: string | null;
  orderId: string;
  amount: string;
  currency: string;
  status: PaymentStatus;
  gateway: PaymentGateway;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
  // rawPayload never shipped to the frontend.
}

export interface Certificate {
  id: string;
  enrollmentId: string;
  attemptId: string | null;
  issuedAt: string;
  url: string;
  verification: string;
  courseTitleAtIssuance: string;
  revokedAt: string | null;
  revocationReason: string | null;
  revokedById: string | null;
}

/** Exactly one of pricingId | cohortOfferId. */
export interface Cart {
  id: string;
  userId: string;
  pricingId: string | null;
  cohortOfferId: string | null;
  quantity: number;
  price: string;
  createdAt: string;
}

export interface CartWithProduct extends Cart {
  pricing:
    | (CoursePricing & {
        course: Pick<Course, "id" | "title" | "slug" | "thumbnail">;
      })
    | null;
  cohortOffer: CohortOffer | null;
}

/** @deprecated Prefer CartWithProduct — cart may hold a seat, not only pricing. */
export type CartWithPricing = CartWithProduct;

// ============================================================
// ANNOUNCEMENTS / NOTIFICATIONS
// ============================================================

export interface Announcement {
  id: string;
  title: string;
  body: string;
  audience: AnnouncementAudience;
  status: AnnouncementStatus;
  sendEmail: boolean;
  isPinned: boolean;
  scheduledFor: string | null;
  publishedAt: string | null;
  recipientCount: number | null;
  createdById: string;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Exactly one of cohortId | courseId. */
export interface AnnouncementTarget {
  id: string;
  announcementId: string;
  cohortId: string | null;
  courseId: string | null;
}

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string | null;
  refType: string | null;
  refId: string | null;
  data: Record<string, unknown> | null;
  dedupeKey: string | null;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationDelivery {
  id: string;
  notificationId: string;
  channel: DeliveryChannel;
  status: DeliveryStatus;
  toAddress: string;
  provider: string | null;
  providerMessageId: string | null;
  attempts: number;
  lastError: string | null;
  sentAt: string | null;
  deliveredAt: string | null;
  createdAt: string;
  updatedAt: string;
}

// ============================================================
// LIVE SESSIONS
// ============================================================

export interface MeetingAccount {
  id: string;
  provider: LiveSessionProvider;
  label: string;
  accountEmail: string | null;
  isActive: boolean;
  createdAt: string;
}

/**
 * joinUrl / passcode are secrets — only after access policy.
 * Never put them in public list payloads.
 */
export interface LiveSession {
  id: string;
  courseId: string | null;
  hostId: string | null;
  title: string;
  description: string | null;
  startsAt: string;
  endsAt: string;
  provider: LiveSessionProvider;
  joinUrl: string | null;
  passcode: string | null;
  fallbackJoinUrl: string | null;
  roomName: string | null;
  meetingAccountId: string | null;
  listedPublicly: boolean;
  deliveryMode: LiveSessionDeliveryMode;
  attendanceEnabled: boolean;
  qrAttendanceEnabled: boolean;
  status: LiveSessionStatus;
  cancelledReason: string | null;
  recordingUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Public/list shape without secrets. */
export type LiveSessionPublic = Omit<LiveSession, "joinUrl" | "passcode">;

export interface LiveSessionCohort {
  id: string;
  sessionId: string;
  cohortId: string;
}

export interface LiveSessionRecording {
  id: string;
  sessionId: string;
  source: RecordingSource;
  sourceRef: string | null;
  provider: VideoProvider;
  providerAssetId: string | null;
  status: VideoStatus;
  durationSeconds: number | null;
  fileSizeBytes: string | null;
  thumbnailUrl: string | null;
  providerData: Record<string, unknown> | null;
  retryCount: number;
  lastError: string | null;
  readyAt: string | null;
  createdAt: string;
  updatedAt: string;
}


/** Computed/finalized attendance row for one learner and live session. */
export interface LiveSessionAttendance {
  id: string;
  sessionId: string;
  userId: string;
  cohortId: string | null;
  outcome: AttendanceOutcome;
  state: AttendanceRecordState;
  attendedSeconds: number;
  requiredSeconds: number | null;
  firstCheckInAt: string | null;
  lastCheckOutAt: string | null;
  lateBySeconds: number | null;
  leftEarlySeconds: number | null;
  evidenceSource: AttendanceEvidenceSource | null;
  calculationMeta: Record<string, unknown> | null;
  finalizedAt: string | null;
  finalizedById: string | null;
  overrideReason: string | null;
  overrideById: string | null;
  overrideAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LiveSessionAttendanceEvent {
  id: string;
  sessionId: string;
  attendanceId: string | null;
  userId: string;
  type: AttendanceEventType;
  source: AttendanceEvidenceSource;
  occurredAt: string;
  externalEventId: string | null;
  meta: Record<string, unknown> | null;
  recordedById: string | null;
  createdAt: string;
}

export interface AttendanceExcuseRequest {
  id: string;
  sessionId: string;
  userId: string;
  attendanceId: string | null;
  timing: string;
  reasonCategory: string;
  explanation: string | null;
  evidenceUrl: string | null;
  status: AttendanceRequestStatus;
  reviewedById: string | null;
  reviewReason: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AttendanceCorrectionRequest {
  id: string;
  attendanceId: string;
  userId: string;
  explanation: string;
  evidenceUrl: string | null;
  status: AttendanceRequestStatus;
  reviewedById: string | null;
  reviewReason: string | null;
  reviewedAt: string | null;
  previousOutcome: AttendanceOutcome | null;
  newOutcome: AttendanceOutcome | null;
  createdAt: string;
  updatedAt: string;
}

export interface AttendanceAuditLog {
  id: string;
  attendanceId: string | null;
  sessionId: string | null;
  userId: string | null;
  actorId: string;
  action: string;
  reason: string | null;
  before: unknown;
  after: unknown;
  createdAt: string;
}

// ============================================================
// CHAT
// ============================================================

/** Exactly one of cohortId | courseId. Membership is derived. */
export interface ChatRoom {
  id: string;
  cohortId: string | null;
  courseId: string | null;
  name: string;
  isReadOnly: boolean;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  roomId: string;
  senderId: string | null;
  type: ChatMessageType;
  body: string | null;
  attachments: unknown[];
  replyToId: string | null;
  clientMessageId: string | null;
  editedAt: string | null;
  deletedAt: string | null;
  createdAt: string;
}

export interface ChatReadState {
  roomId: string;
  userId: string;
  lastReadAt: string;
  updatedAt: string;
}

// ============================================================
// APPLICANT
// ============================================================

export interface ApplicantPaper {
  id: string;
  applicantId: string;
  paperName: string;
  courseId: string | null;
  course: Pick<Course, "id" | "title" | "code"> | null;
}

export interface Applicant {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  address: string;
  lectureCenter: string | null;
  previousCenter: string | null;
  isNewStudent: boolean;
  level: string | null;
  programId: string | null;
  program: Pick<Program, "id" | "title" | "slug"> | null;
  papers: ApplicantPaper[];
  careerChallenges: string | null;
  referredBy: string | null;
  documents: string[];
  status: ApplicantStatus;
  userId: string | null;
  cohortOfferId: string | null;
  approvedAt: string | null;
  autoApproved: boolean;
  createdAt: string;
  updatedAt: string;
}