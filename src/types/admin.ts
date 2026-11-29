import type { Timestamp } from 'firebase/firestore';

export const BOOTSTRAPPED_SUPER_ADMIN_EMAIL = 'hamazamotaz@gmail.com';

export type StaffRole =
  | 'super_admin'
  | 'administrator'
  | 'project_manager'
  | 'video_editor'
  | 'motion_designer'
  | 'content_manager'
  | 'customer_support'
  | 'viewer';

export type AdminSection =
  | 'overview'
  | 'analytics'
  | 'crm'
  | 'projects'
  | 'orders'
  | 'portfolio'
  | 'services'
  | 'ai'
  | 'team'
  | 'comms'
  | 'security'
  | 'backups'
  | 'settings';

export type PermissionKey =
  | 'view_dashboard'
  | 'view_analytics'
  | 'manage_crm'
  | 'delete_crm'
  | 'manage_projects'
  | 'create_projects'
  | 'delete_projects'
  | 'manage_orders'
  | 'convert_orders'
  | 'manage_portfolio'
  | 'manage_services'
  | 'manage_ai'
  | 'run_ai'
  | 'manage_team'
  | 'manage_admins'
  | 'manage_comms'
  | 'view_audit'
  | 'manage_sessions'
  | 'manage_backups'
  | 'restore_backups'
  | 'manage_settings';

export const ALL_STAFF_ROLES: StaffRole[] = [
  'super_admin',
  'administrator',
  'project_manager',
  'video_editor',
  'motion_designer',
  'content_manager',
  'customer_support',
  'viewer',
];

export const ROLE_PERMISSIONS: Record<StaffRole, PermissionKey[]> = {
  super_admin: [
    'view_dashboard',
    'view_analytics',
    'manage_crm',
    'delete_crm',
    'manage_projects',
    'create_projects',
    'delete_projects',
    'manage_orders',
    'convert_orders',
    'manage_portfolio',
    'manage_services',
    'manage_ai',
    'run_ai',
    'manage_team',
    'manage_admins',
    'manage_comms',
    'view_audit',
    'manage_sessions',
    'manage_backups',
    'restore_backups',
    'manage_settings',
  ],
  administrator: [
    'view_dashboard',
    'view_analytics',
    'manage_crm',
    'delete_crm',
    'manage_projects',
    'create_projects',
    'delete_projects',
    'manage_orders',
    'convert_orders',
    'manage_portfolio',
    'manage_services',
    'manage_ai',
    'run_ai',
    'manage_team',
    'manage_comms',
    'view_audit',
    'manage_sessions',
    'manage_backups',
    'manage_settings',
  ],
  project_manager: [
    'view_dashboard',
    'view_analytics',
    'manage_crm',
    'manage_projects',
    'create_projects',
    'manage_orders',
    'convert_orders',
    'run_ai',
    'manage_comms',
  ],
  video_editor: ['view_dashboard', 'manage_projects', 'run_ai', 'manage_comms'],
  motion_designer: ['view_dashboard', 'manage_projects', 'run_ai', 'manage_comms'],
  content_manager: [
    'view_dashboard',
    'view_analytics',
    'manage_portfolio',
    'manage_services',
    'run_ai',
    'manage_comms',
  ],
  customer_support: [
    'view_dashboard',
    'manage_crm',
    'manage_orders',
    'convert_orders',
    'manage_comms',
  ],
  viewer: ['view_dashboard', 'view_analytics'],
};

export type ProjectType =
  | 'video_editing'
  | 'reels_shorts'
  | 'youtube_videos'
  | 'motion_graphics'
  | '3d_animation'
  | 'visual_effects'
  | 'color_grading'
  | 'ai_video_production'
  | 'social_media_content'
  | 'custom_creative';

export const ALL_PROJECT_TYPES: ProjectType[] = [
  'video_editing',
  'reels_shorts',
  'youtube_videos',
  'motion_graphics',
  '3d_animation',
  'visual_effects',
  'color_grading',
  'ai_video_production',
  'social_media_content',
  'custom_creative',
];

export type ProjectStatus =
  | 'new'
  | 'pending'
  | 'in_progress'
  | 'editing'
  | 'under_review'
  | 'revision_requested'
  | 'approved'
  | 'completed'
  | 'cancelled';

export const ALL_PROJECT_STATUSES: ProjectStatus[] = [
  'new',
  'pending',
  'in_progress',
  'editing',
  'under_review',
  'revision_requested',
  'approved',
  'completed',
  'cancelled',
];

export type ProjectPriority = 'low' | 'medium' | 'high' | 'urgent';

export type OrderStatus =
  | 'new'
  | 'pending'
  | 'accepted'
  | 'rejected'
  | 'info_requested'
  | 'converted'
  | 'cancelled';

export const ALL_ORDER_STATUSES: OrderStatus[] = [
  'new',
  'pending',
  'accepted',
  'rejected',
  'info_requested',
  'converted',
  'cancelled',
];

export type ClientStatus = 'lead' | 'active' | 'vip' | 'inactive';

export interface ProjectMilestone {
  id: string;
  title: string;
  completed: boolean;
  dueDate?: string;
}

export interface AdminAccount {
  id: string;
  uid: string;
  email: string;
  displayName?: string;
  role: 'super_admin' | 'administrator';
  active: boolean;
  createdBy?: string;
  createdAt?: Timestamp | unknown;
  updatedAt?: Timestamp | unknown;
}

export interface TeamMemberRecord {
  id: string;
  uid?: string;
  email: string;
  fullName: string;
  role: StaffRole;
  permissions?: string[];
  active: boolean;
  assignedProjectsCount?: number;
  createdBy?: string;
  createdAt?: Timestamp | unknown;
  updatedAt?: Timestamp | unknown;
}

export interface AdminSessionRecord {
  id: string;
  uid: string;
  email: string;
  role: string;
  userAgent?: string;
  status: 'active' | 'revoked';
  revokedBy?: string;
  createdAt?: Timestamp | unknown;
  lastSeenAt?: Timestamp | unknown;
}

export interface ClientRecord {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  company?: string;
  status: ClientStatus;
  accountManagerId?: string;
  accountManagerName?: string;
  totalProjects?: number;
  notes?: string;
  attachments?: string[];
  createdBy: string;
  createdAt?: Timestamp | unknown;
  updatedAt?: Timestamp | unknown;
}

export interface ClientActivityRecord {
  id: string;
  type: 'note' | 'call' | 'email' | 'order' | 'project' | 'status_change';
  summary: string;
  authorId: string;
  authorName: string;
  createdAt?: Timestamp | unknown;
}

export interface ProjectRecord {
  id: string;
  title: string;
  clientId?: string;
  clientName?: string;
  projectType: ProjectType;
  status: ProjectStatus;
  priority: ProjectPriority;
  assignedEditorId?: string;
  assignedEditorName?: string;
  deadline?: string;
  description?: string;
  progress: number;
  deliverableUrl?: string;
  references?: string[];
  milestones?: ProjectMilestone[];
  revisionCount?: number;
  createdBy: string;
  createdAt?: Timestamp | unknown;
  updatedAt?: Timestamp | unknown;
}

export interface ProjectCommentRecord {
  id: string;
  authorId: string;
  authorName: string;
  message: string;
  isRevisionRequest: boolean;
  createdAt?: Timestamp | unknown;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  clientId?: string;
  clientName: string;
  clientEmail?: string;
  requestedService: string;
  description?: string;
  budget?: number;
  currency?: string;
  deadline?: string;
  attachmentUrls?: string[];
  status: OrderStatus;
  assignedToId?: string;
  assignedToName?: string;
  internalNotes?: string;
  linkedProjectId?: string;
  createdBy: string;
  createdAt?: Timestamp | unknown;
  updatedAt?: Timestamp | unknown;
}

export interface PortfolioCMSRecord {
  id: string;
  title: string;
  titleEn: string;
  englishTitle?: string;
  description?: string;
  descriptionEn?: string;
  category: 'youtube' | 'commercial' | 'shorts';
  videoUrl?: string;
  thumbnailUrl?: string;
  duration?: string;
  softwareUsed?: string[];
  client?: string;
  clientEn?: string;
  date?: string;
  featured: boolean;
  published: boolean;
  scheduledAt?: string;
  createdBy: string;
  createdAt?: Timestamp | unknown;
  updatedAt?: Timestamp | unknown;
}

export interface ServiceCMSRecord {
  id: string;
  number: string;
  title: string;
  titleEn: string;
  englishTitle: string;
  shortTag?: string;
  category?: string;
  description?: string;
  descriptionEn?: string;
  visualType: 'longform' | 'shortform' | 'cinematic' | 'aivideo' | 'color';
  accent: 'cyan' | 'magenta';
  price?: number;
  promoPrice?: number;
  currency?: string;
  deliveryEstimate?: string;
  packageTier?: string;
  enabled: boolean;
  featured?: boolean;
  features?: string[];
  featuresEn?: string[];
  deliverables?: string[];
  deliverablesEn?: string[];
  createdBy: string;
  createdAt?: Timestamp | unknown;
  updatedAt?: Timestamp | unknown;
}

export interface MessageRecord {
  id: string;
  senderName: string;
  senderEmail?: string;
  subject: string;
  body: string;
  channel: 'inquiry' | 'support' | 'internal' | 'project';
  status: 'unread' | 'read' | 'replied' | 'archived';
  priority?: 'normal' | 'high';
  linkedProjectId?: string;
  createdBy: string;
  createdAt?: Timestamp | unknown;
  updatedAt?: Timestamp | unknown;
}

export interface AdminNotificationRecord {
  id: string;
  title: string;
  titleEn?: string;
  body?: string;
  bodyEn?: string;
  category: 'order' | 'project' | 'security' | 'system' | 'ai';
  readBy?: string[];
  createdBy: string;
  createdAt?: Timestamp | unknown;
}

export interface AIConfigRecord {
  id: string;
  providerName: string;
  modelId: string;
  enabled: boolean;
  monthlyTokenLimit: number;
  tokensUsed?: number;
  requestsCount?: number;
  errorCount?: number;
  status: 'unconfigured' | 'configured' | 'disabled';
  proxyEndpoint?: string;
  notes?: string;
  updatedBy: string;
  updatedAt?: Timestamp | unknown;
}

export interface AILogRecord {
  id: string;
  providerId: string;
  modelId: string;
  action: string;
  status: 'success' | 'error';
  tokensUsed?: number;
  errorMessage?: string;
  actorId: string;
  createdAt?: Timestamp | unknown;
}

export interface AuditLogRecord {
  id: string;
  eventType: string;
  severity: 'info' | 'warning' | 'critical';
  actorId: string;
  actorEmail: string;
  actorRole?: string;
  targetResource?: string;
  summary: string;
  createdAt?: Timestamp | unknown;
}

export interface BackupRecord {
  id: string;
  label: string;
  createdBy: string;
  createdByEmail: string;
  collectionsIncluded?: string[];
  recordCounts?: Record<string, number>;
  checksum: string;
  sizeBytes: number;
  snapshotJson?: string;
  status: 'verified' | 'restored';
  createdAt?: Timestamp | unknown;
}

export interface SiteSettingsRecord {
  brandName: string;
  siteTitle: string;
  siteTitleEn: string;
  siteDescription?: string;
  siteDescriptionEn?: string;
  logoUrl?: string;
  email?: string;
  phone?: string;
  whatsapp?: string;
  instagram?: string;
  tiktok?: string;
  defaultLanguage?: 'ar' | 'en';
  defaultTheme?: 'dark' | 'light';
  maintenanceMode: boolean;
  seoKeywords?: string;
  analyticsMeasurementId?: string;
  emailNotifications?: boolean;
  updatedBy: string;
  updatedAt?: Timestamp | unknown;
}

export const BLUEPRINT_LIMITS = {
  uid: 128,
  email: 200,
  fullName: 140,
  shortTitle: 180,
  portfolioTitle: 200,
  description: 5000,
  mediumText: 3000,
  notes: 4000,
  internalNotes: 2000,
  url: 1000,
  phone: 40,
  date: 40,
  currency: 10,
  summary: 800,
  maxArraySmall: 10,
  maxArrayMedium: 12,
  maxMilestones: 15,
  maxPermissions: 25,
  maxBackupJsonBytes: 600000,
  maxBackupSizeBytes: 700000,
} as const;

export function clampStr(val: string | undefined | null, maxLen: number): string | undefined {
  if (val == null) return undefined;
  const trimmed = String(val).trim();
  if (!trimmed) return undefined;
  return trimmed.length > maxLen ? trimmed.slice(0, maxLen) : trimmed;
}

export function clampRequiredStr(val: string | undefined | null, maxLen: number, fallback = ''): string {
  const clamped = clampStr(val, maxLen);
  return clamped ?? fallback;
}

export function clampStrArray(arr: string[] | undefined | null, maxItems: number, itemMaxLen = 160): string[] {
  if (!Array.isArray(arr)) return [];
  return arr
    .map((s) => String(s).trim())
    .filter(Boolean)
    .slice(0, maxItems)
    .map((s) => (s.length > itemMaxLen ? s.slice(0, itemMaxLen) : s));
}

export function stripUndefined<T extends Record<string, unknown>>(obj: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      out[k] = v;
    }
  }
  return out as T;
}

export function toDateMs(ts: unknown): number {
  if (!ts) return 0;
  if (typeof ts === 'number') return ts;
  if (typeof ts === 'string') {
    const parsed = Date.parse(ts);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  if (typeof ts === 'object') {
    const rec = ts as { toMillis?: () => number; seconds?: number };
    if (typeof rec.toMillis === 'function') return rec.toMillis();
    if (typeof rec.seconds === 'number') return rec.seconds * 1000;
  }
  return 0;
}

export function formatTimestamp(ts: unknown, lang: 'ar' | 'en'): string {
  const ms = toDateMs(ts);
  if (!ms) return '—';
  try {
    return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-SA' : 'en-US', {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ms));
  } catch {
    return new Date(ms).toISOString();
  }
}
