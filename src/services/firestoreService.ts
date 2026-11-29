import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  limit,
  serverTimestamp,
  writeBatch,
  type Unsubscribe,
  type QueryConstraint,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  AdminAccount,
  AdminNotificationRecord,
  AdminSessionRecord,
  AIConfigRecord,
  AILogRecord,
  AuditLogRecord,
  BackupRecord,
  BLUEPRINT_LIMITS,
  clampRequiredStr,
  clampStr,
  clampStrArray,
  ClientActivityRecord,
  ClientRecord,
  MessageRecord,
  OrderRecord,
  OrderStatus,
  PortfolioCMSRecord,
  ProjectCommentRecord,
  ProjectMilestone,
  ProjectPriority,
  ProjectRecord,
  ProjectStatus,
  ProjectType,
  ServiceCMSRecord,
  SiteSettingsRecord,
  StaffRole,
  stripUndefined,
  TeamMemberRecord,
} from '../types/admin';
import { contactInfo, portfolioItems as defaultPortfolio, services as defaultServices } from '../data';
import { translations } from '../translations';

export interface AuditInput {
  eventType: string;
  severity: 'info' | 'warning' | 'critical';
  actorId: string;
  actorEmail: string;
  actorRole?: string;
  targetResource?: string;
  summary: string;
}

export async function logAuditEvent(input: AuditInput): Promise<void> {
  const path = 'audit_logs';
  try {
    const ref = doc(collection(db, path));
    await setDoc(
      ref,
      stripUndefined({
        eventType: clampRequiredStr(input.eventType, 80, 'admin_action'),
        severity: input.severity,
        actorId: clampRequiredStr(input.actorId, BLUEPRINT_LIMITS.uid, 'unknown'),
        actorEmail: clampRequiredStr(input.actorEmail, BLUEPRINT_LIMITS.email, 'unknown@f.cuts'),
        actorRole: clampStr(input.actorRole, 40),
        targetResource: clampStr(input.targetResource, 200),
        summary: clampRequiredStr(input.summary, BLUEPRINT_LIMITS.summary, 'Administrative event'),
        createdAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function pushAdminNotification(input: {
  title: string;
  titleEn?: string;
  body?: string;
  bodyEn?: string;
  category: 'order' | 'project' | 'security' | 'system' | 'ai';
  createdBy: string;
}): Promise<void> {
  const path = 'notifications';
  try {
    const ref = doc(collection(db, path));
    await setDoc(
      ref,
      stripUndefined({
        title: clampRequiredStr(input.title, 160, 'Notification'),
        titleEn: clampStr(input.titleEn, 160),
        body: clampStr(input.body, 600),
        bodyEn: clampStr(input.bodyEn, 600),
        category: input.category,
        readBy: [],
        createdBy: clampRequiredStr(input.createdBy, BLUEPRINT_LIMITS.uid, 'system'),
        createdAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function markNotificationRead(notificationId: string, uid: string, currentReadBy: string[] = []): Promise<void> {
  const path = `notifications/${notificationId}`;
  if (currentReadBy.includes(uid)) return;
  try {
    await updateDoc(doc(db, 'notifications', notificationId), {
      readBy: [...currentReadBy, uid].slice(0, 50),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeCollection<T>(
  collectionName: string,
  constraints: QueryConstraint[],
  onData: (items: T[]) => void,
  onErrorCallback?: (err: unknown) => void
): Unsubscribe {
  const q = query(collection(db, collectionName), ...constraints);
  return onSnapshot(
    q,
    (snapshot) => {
      const rows = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }) as T);
      onData(rows);
    },
    (error) => {
      if (onErrorCallback) {
        onErrorCallback(error);
      } else {
        handleFirestoreError(error, OperationType.LIST, collectionName);
      }
    }
  );
}

// ============================================================
// CLIENTS (CRM)
// ============================================================
export async function saveClient(
  actorId: string,
  payload: Omit<ClientRecord, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const id = existingId || doc(collection(db, 'clients')).id;
  const path = `clients/${id}`;
  const clean = stripUndefined({
    fullName: clampRequiredStr(payload.fullName, BLUEPRINT_LIMITS.fullName, 'Client'),
    email: clampRequiredStr(payload.email, BLUEPRINT_LIMITS.email, 'client@example.com'),
    phone: clampStr(payload.phone, BLUEPRINT_LIMITS.phone),
    company: clampStr(payload.company, BLUEPRINT_LIMITS.fullName),
    status: payload.status || 'lead',
    accountManagerId: clampStr(payload.accountManagerId, BLUEPRINT_LIMITS.uid),
    accountManagerName: clampStr(payload.accountManagerName, 120),
    totalProjects: typeof payload.totalProjects === 'number' ? Math.max(0, Math.min(10000, payload.totalProjects)) : 0,
    notes: clampStr(payload.notes, BLUEPRINT_LIMITS.notes),
    attachments: clampStrArray(payload.attachments, BLUEPRINT_LIMITS.maxArraySmall, 300),
    updatedAt: serverTimestamp(),
  });

  try {
    if (existingId) {
      await updateDoc(doc(db, 'clients', existingId), clean);
    } else {
      await setDoc(doc(db, 'clients', id), {
        ...clean,
        createdBy: clampRequiredStr(actorId, BLUEPRINT_LIMITS.uid),
        createdAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteClientRecord(clientId: string): Promise<void> {
  const path = `clients/${clientId}`;
  try {
    await deleteDoc(doc(db, 'clients', clientId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function addClientActivity(
  clientId: string,
  authorId: string,
  authorName: string,
  type: ClientActivityRecord['type'],
  summary: string
): Promise<void> {
  const path = `clients/${clientId}/activities`;
  try {
    const ref = doc(collection(db, 'clients', clientId, 'activities'));
    await setDoc(ref, {
      type,
      summary: clampRequiredStr(summary, 1000, 'Activity'),
      authorId: clampRequiredStr(authorId, BLUEPRINT_LIMITS.uid),
      authorName: clampRequiredStr(authorName, 120, 'Admin'),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// ============================================================
// PROJECTS
// ============================================================
export async function saveProject(
  actorId: string,
  payload: {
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
  },
  existingId?: string,
  editorOnlyUpdate = false
): Promise<string> {
  const id = existingId || doc(collection(db, 'projects')).id;
  const path = `projects/${id}`;

  const milestones = Array.isArray(payload.milestones)
    ? payload.milestones.slice(0, BLUEPRINT_LIMITS.maxMilestones).map((m) => ({
        id: clampRequiredStr(m.id, 40, 'm1'),
        title: clampRequiredStr(m.title, 140, 'Milestone'),
        completed: Boolean(m.completed),
        ...(m.dueDate ? { dueDate: clampRequiredStr(m.dueDate, 40) } : {}),
      }))
    : undefined;

  const progress = Math.max(0, Math.min(100, Math.round(Number(payload.progress) || 0)));

  try {
    if (existingId && editorOnlyUpdate) {
      await updateDoc(
        doc(db, 'projects', existingId),
        stripUndefined({
          status: payload.status,
          progress,
          deliverableUrl: clampStr(payload.deliverableUrl, BLUEPRINT_LIMITS.url),
          milestones,
          revisionCount:
            typeof payload.revisionCount === 'number'
              ? Math.max(0, Math.min(500, payload.revisionCount))
              : undefined,
          updatedAt: serverTimestamp(),
        })
      );
      return id;
    }

    const clean = stripUndefined({
      title: clampRequiredStr(payload.title, BLUEPRINT_LIMITS.shortTitle, 'Untitled Project'),
      clientId: clampStr(payload.clientId, BLUEPRINT_LIMITS.uid),
      clientName: clampStr(payload.clientName, BLUEPRINT_LIMITS.fullName),
      projectType: payload.projectType,
      status: payload.status,
      priority: payload.priority,
      assignedEditorId: clampStr(payload.assignedEditorId, BLUEPRINT_LIMITS.uid),
      assignedEditorName: clampStr(payload.assignedEditorName, 120),
      deadline: clampStr(payload.deadline, BLUEPRINT_LIMITS.date),
      description: clampStr(payload.description, BLUEPRINT_LIMITS.description),
      progress,
      deliverableUrl: clampStr(payload.deliverableUrl, BLUEPRINT_LIMITS.url),
      references: clampStrArray(payload.references, BLUEPRINT_LIMITS.maxArraySmall, 400),
      milestones,
      revisionCount:
        typeof payload.revisionCount === 'number'
          ? Math.max(0, Math.min(500, payload.revisionCount))
          : 0,
      updatedAt: serverTimestamp(),
    });

    if (existingId) {
      await updateDoc(doc(db, 'projects', existingId), clean);
    } else {
      await setDoc(doc(db, 'projects', id), {
        ...clean,
        createdBy: clampRequiredStr(actorId, BLUEPRINT_LIMITS.uid),
        createdAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteProjectRecord(projectId: string): Promise<void> {
  const path = `projects/${projectId}`;
  try {
    await deleteDoc(doc(db, 'projects', projectId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function addProjectComment(
  projectId: string,
  authorId: string,
  authorName: string,
  message: string,
  isRevisionRequest: boolean,
  currentRevisionCount = 0
): Promise<void> {
  const path = `projects/${projectId}/comments`;
  try {
    const commentRef = doc(collection(db, 'projects', projectId, 'comments'));
    const batch = writeBatch(db);
    batch.set(commentRef, {
      authorId: clampRequiredStr(authorId, BLUEPRINT_LIMITS.uid),
      authorName: clampRequiredStr(authorName, 120, 'Team Member'),
      message: clampRequiredStr(message, 2000, 'Comment'),
      isRevisionRequest: Boolean(isRevisionRequest),
      createdAt: serverTimestamp(),
    });
    if (isRevisionRequest) {
      batch.update(doc(db, 'projects', projectId), {
        status: 'revision_requested',
        revisionCount: Math.min(500, currentRevisionCount + 1),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ============================================================
// ORDERS & ATOMIC ORDER -> PROJECT CONVERSION
// ============================================================
export async function saveOrder(
  actorId: string,
  payload: {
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
  },
  existingId?: string
): Promise<string> {
  const id = existingId || doc(collection(db, 'orders')).id;
  const path = `orders/${id}`;
  const clean = stripUndefined({
    orderNumber: clampRequiredStr(payload.orderNumber, 40, `ORD-${Date.now().toString().slice(-6)}`),
    clientId: clampStr(payload.clientId, BLUEPRINT_LIMITS.uid),
    clientName: clampRequiredStr(payload.clientName, BLUEPRINT_LIMITS.fullName, 'Client'),
    clientEmail: clampStr(payload.clientEmail, BLUEPRINT_LIMITS.email),
    requestedService: clampRequiredStr(payload.requestedService, BLUEPRINT_LIMITS.shortTitle, 'Video Editing'),
    description: clampStr(payload.description, BLUEPRINT_LIMITS.notes),
    budget: typeof payload.budget === 'number' && !Number.isNaN(payload.budget) ? Math.max(0, Math.min(10000000, payload.budget)) : undefined,
    currency: clampStr(payload.currency, BLUEPRINT_LIMITS.currency) || 'SAR',
    deadline: clampStr(payload.deadline, BLUEPRINT_LIMITS.date),
    attachmentUrls: clampStrArray(payload.attachmentUrls, BLUEPRINT_LIMITS.maxArraySmall, 400),
    status: payload.status,
    assignedToId: clampStr(payload.assignedToId, BLUEPRINT_LIMITS.uid),
    assignedToName: clampStr(payload.assignedToName, 120),
    internalNotes: clampStr(payload.internalNotes, BLUEPRINT_LIMITS.internalNotes),
    linkedProjectId: clampStr(payload.linkedProjectId, BLUEPRINT_LIMITS.uid),
    updatedAt: serverTimestamp(),
  });

  try {
    if (existingId) {
      await updateDoc(doc(db, 'orders', existingId), clean);
    } else {
      await setDoc(doc(db, 'orders', id), {
        ...clean,
        createdBy: clampRequiredStr(actorId, BLUEPRINT_LIMITS.uid),
        createdAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteOrderRecord(orderId: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await deleteDoc(doc(db, 'orders', orderId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function convertOrderToProject(
  order: OrderRecord,
  actorId: string,
  actorEmail: string,
  actorRole: string,
  projectType: ProjectType = 'video_editing'
): Promise<string> {
  const projectRef = doc(collection(db, 'projects'));
  const orderRef = doc(db, 'orders', order.id);
  const path = `orders/${order.id}`;

  try {
    const batch = writeBatch(db);
    batch.set(
      projectRef,
      stripUndefined({
        title: clampRequiredStr(`${order.orderNumber} — ${order.requestedService}`, BLUEPRINT_LIMITS.shortTitle),
        clientId: clampStr(order.clientId, BLUEPRINT_LIMITS.uid),
        clientName: clampRequiredStr(order.clientName, BLUEPRINT_LIMITS.fullName),
        projectType,
        status: 'new' as ProjectStatus,
        priority: 'high' as ProjectPriority,
        assignedEditorId: clampStr(order.assignedToId, BLUEPRINT_LIMITS.uid),
        assignedEditorName: clampStr(order.assignedToName, 120),
        deadline: clampStr(order.deadline, BLUEPRINT_LIMITS.date),
        description: clampStr(order.description || order.internalNotes, BLUEPRINT_LIMITS.description),
        progress: 10,
        references: clampStrArray(order.attachmentUrls, BLUEPRINT_LIMITS.maxArraySmall, 400),
        milestones: [
          { id: 'm1', title: 'Footage Intake & Brief Review', completed: false },
          { id: 'm2', title: 'Assembly Cut & Pacing', completed: false },
          { id: 'm3', title: 'Color & Final 4K Delivery', completed: false },
        ],
        revisionCount: 0,
        createdBy: clampRequiredStr(actorId, BLUEPRINT_LIMITS.uid),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );

    batch.update(orderRef, {
      status: 'converted',
      linkedProjectId: projectRef.id,
      updatedAt: serverTimestamp(),
    });

    const auditRef = doc(collection(db, 'audit_logs'));
    batch.set(auditRef, {
      eventType: 'order_converted_to_project',
      severity: 'info',
      actorId: clampRequiredStr(actorId, BLUEPRINT_LIMITS.uid),
      actorEmail: clampRequiredStr(actorEmail, BLUEPRINT_LIMITS.email),
      actorRole: clampRequiredStr(actorRole, 40),
      targetResource: `orders/${order.id} -> projects/${projectRef.id}`,
      summary: clampRequiredStr(`Converted order ${order.orderNumber} into project ${projectRef.id}`, 800),
      createdAt: serverTimestamp(),
    });

    await batch.commit();
    return projectRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ============================================================
// PORTFOLIO CMS & SERVICES CMS
// ============================================================
export async function savePortfolioItem(
  actorId: string,
  payload: Omit<PortfolioCMSRecord, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const id = existingId || doc(collection(db, 'portfolio_items')).id;
  const path = `portfolio_items/${id}`;
  const clean = stripUndefined({
    title: clampRequiredStr(payload.title, BLUEPRINT_LIMITS.portfolioTitle, 'Portfolio Item'),
    titleEn: clampRequiredStr(payload.titleEn, BLUEPRINT_LIMITS.portfolioTitle, 'Portfolio Item'),
    englishTitle: clampStr(payload.englishTitle, BLUEPRINT_LIMITS.portfolioTitle),
    description: clampStr(payload.description, BLUEPRINT_LIMITS.mediumText),
    descriptionEn: clampStr(payload.descriptionEn, BLUEPRINT_LIMITS.mediumText),
    category: payload.category,
    videoUrl: clampStr(payload.videoUrl, BLUEPRINT_LIMITS.url),
    thumbnailUrl: clampStr(payload.thumbnailUrl, BLUEPRINT_LIMITS.url) || 'placeholder:tokyo-cyber',
    duration: clampStr(payload.duration, 20) || '01:00',
    softwareUsed: clampStrArray(payload.softwareUsed, BLUEPRINT_LIMITS.maxArraySmall, 60),
    client: clampStr(payload.client, BLUEPRINT_LIMITS.portfolioTitle),
    clientEn: clampStr(payload.clientEn, BLUEPRINT_LIMITS.portfolioTitle),
    date: clampStr(payload.date, 30) || '2027',
    featured: Boolean(payload.featured),
    published: Boolean(payload.published),
    scheduledAt: clampStr(payload.scheduledAt, 40),
    updatedAt: serverTimestamp(),
  });

  try {
    if (existingId) {
      await updateDoc(doc(db, 'portfolio_items', existingId), clean);
    } else {
      await setDoc(doc(db, 'portfolio_items', id), {
        ...clean,
        createdBy: clampRequiredStr(actorId, BLUEPRINT_LIMITS.uid),
        createdAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deletePortfolioItemRecord(itemId: string): Promise<void> {
  const path = `portfolio_items/${itemId}`;
  try {
    await deleteDoc(doc(db, 'portfolio_items', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveServiceItem(
  actorId: string,
  payload: Omit<ServiceCMSRecord, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const id = existingId || doc(collection(db, 'services')).id;
  const path = `services/${id}`;
  const clean = stripUndefined({
    number: clampRequiredStr(payload.number, 12, '01'),
    title: clampRequiredStr(payload.title, BLUEPRINT_LIMITS.shortTitle, 'Service'),
    titleEn: clampRequiredStr(payload.titleEn, BLUEPRINT_LIMITS.shortTitle, 'Service'),
    englishTitle: clampRequiredStr(payload.englishTitle, BLUEPRINT_LIMITS.shortTitle, 'Service'),
    shortTag: clampStr(payload.shortTag, 100),
    category: clampStr(payload.category, 80),
    description: clampStr(payload.description, BLUEPRINT_LIMITS.mediumText),
    descriptionEn: clampStr(payload.descriptionEn, BLUEPRINT_LIMITS.mediumText),
    visualType: payload.visualType,
    accent: payload.accent,
    price: typeof payload.price === 'number' && !Number.isNaN(payload.price) ? Math.max(0, Math.min(10000000, payload.price)) : undefined,
    promoPrice:
      typeof payload.promoPrice === 'number' && !Number.isNaN(payload.promoPrice)
        ? Math.max(0, Math.min(10000000, payload.promoPrice))
        : undefined,
    currency: clampStr(payload.currency, BLUEPRINT_LIMITS.currency) || 'SAR',
    deliveryEstimate: clampStr(payload.deliveryEstimate, 80),
    packageTier: clampStr(payload.packageTier, 80),
    enabled: Boolean(payload.enabled),
    featured: Boolean(payload.featured),
    features: clampStrArray(payload.features, BLUEPRINT_LIMITS.maxArrayMedium, 240),
    featuresEn: clampStrArray(payload.featuresEn, BLUEPRINT_LIMITS.maxArrayMedium, 240),
    deliverables: clampStrArray(payload.deliverables, BLUEPRINT_LIMITS.maxArrayMedium, 240),
    deliverablesEn: clampStrArray(payload.deliverablesEn, BLUEPRINT_LIMITS.maxArrayMedium, 240),
    updatedAt: serverTimestamp(),
  });

  try {
    if (existingId) {
      await updateDoc(doc(db, 'services', existingId), clean);
    } else {
      await setDoc(doc(db, 'services', id), {
        ...clean,
        createdBy: clampRequiredStr(actorId, BLUEPRINT_LIMITS.uid),
        createdAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteServiceRecord(serviceId: string): Promise<void> {
  const path = `services/${serviceId}`;
  try {
    await deleteDoc(doc(db, 'services', serviceId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ============================================================
// TEAM INVITES, MEMBERS & SESSIONS
// ============================================================
export async function saveTeamInvite(
  actorId: string,
  payload: {
    email: string;
    fullName: string;
    role: StaffRole;
    permissions?: string[];
    active: boolean;
  }
): Promise<string> {
  const emailKey = payload.email.trim().toLowerCase();
  const path = `team_invites/${emailKey}`;
  const ref = doc(db, 'team_invites', emailKey);
  try {
    const existing = await getDoc(ref);
    const base = stripUndefined({
      email: clampRequiredStr(emailKey, BLUEPRINT_LIMITS.email),
      fullName: clampRequiredStr(payload.fullName, 120, 'Staff Member'),
      role: payload.role,
      permissions: clampStrArray(payload.permissions, BLUEPRINT_LIMITS.maxPermissions, 60),
      active: Boolean(payload.active),
      updatedAt: serverTimestamp(),
    });
    if (existing.exists()) {
      await updateDoc(ref, base);
    } else {
      await setDoc(ref, {
        ...base,
        createdBy: clampRequiredStr(actorId, BLUEPRINT_LIMITS.uid),
        createdAt: serverTimestamp(),
      });
    }
    return emailKey;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateTeamMemberRecord(
  memberId: string,
  payload: Partial<Pick<TeamMemberRecord, 'fullName' | 'role' | 'permissions' | 'active' | 'assignedProjectsCount'>>
): Promise<void> {
  const path = `team_members/${memberId}`;
  try {
    await updateDoc(
      doc(db, 'team_members', memberId),
      stripUndefined({
        fullName: payload.fullName ? clampRequiredStr(payload.fullName, 120) : undefined,
        role: payload.role,
        permissions: payload.permissions
          ? clampStrArray(payload.permissions, BLUEPRINT_LIMITS.maxPermissions, 60)
          : undefined,
        active: typeof payload.active === 'boolean' ? payload.active : undefined,
        assignedProjectsCount:
          typeof payload.assignedProjectsCount === 'number'
            ? Math.max(0, Math.min(10000, payload.assignedProjectsCount))
            : undefined,
        updatedAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTeamInvite(emailKey: string): Promise<void> {
  const path = `team_invites/${emailKey}`;
  try {
    await deleteDoc(doc(db, 'team_invites', emailKey));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function revokeAdminSession(sessionId: string, revokedByUid: string): Promise<void> {
  const path = `admin_sessions/${sessionId}`;
  try {
    await updateDoc(doc(db, 'admin_sessions', sessionId), {
      status: 'revoked',
      revokedBy: clampRequiredStr(revokedByUid, BLUEPRINT_LIMITS.uid),
      lastSeenAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ============================================================
// COMMUNICATION CENTER
// ============================================================
export async function saveMessageRecord(
  actorId: string,
  payload: Omit<MessageRecord, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const id = existingId || doc(collection(db, 'messages')).id;
  const path = `messages/${id}`;
  const clean = stripUndefined({
    senderName: clampRequiredStr(payload.senderName, BLUEPRINT_LIMITS.fullName, 'Client'),
    senderEmail: clampStr(payload.senderEmail, BLUEPRINT_LIMITS.email),
    subject: clampRequiredStr(payload.subject, 200, 'Subject'),
    body: clampRequiredStr(payload.body, BLUEPRINT_LIMITS.description, 'Message body'),
    channel: payload.channel,
    status: payload.status,
    priority: payload.priority || 'normal',
    linkedProjectId: clampStr(payload.linkedProjectId, BLUEPRINT_LIMITS.uid),
    updatedAt: serverTimestamp(),
  });
  try {
    if (existingId) {
      await updateDoc(doc(db, 'messages', existingId), clean);
    } else {
      await setDoc(doc(db, 'messages', id), {
        ...clean,
        createdBy: clampRequiredStr(actorId, BLUEPRINT_LIMITS.uid),
        createdAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteMessageRecord(messageId: string): Promise<void> {
  const path = `messages/${messageId}`;
  try {
    await deleteDoc(doc(db, 'messages', messageId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ============================================================
// AI COMMAND CENTER
// ============================================================
export async function saveAIConfig(
  actorId: string,
  providerId: string,
  payload: Omit<AIConfigRecord, 'id' | 'updatedBy' | 'updatedAt'>
): Promise<void> {
  const safeId = providerId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64) || 'gemini';
  const path = `ai_configs/${safeId}`;
  try {
    await setDoc(
      doc(db, 'ai_configs', safeId),
      stripUndefined({
        providerName: clampRequiredStr(payload.providerName, 100, 'Google Gemini'),
        modelId: clampRequiredStr(payload.modelId, 120, 'gemini-2.5-flash'),
        enabled: Boolean(payload.enabled),
        monthlyTokenLimit: Math.max(0, Math.min(1000000000, Number(payload.monthlyTokenLimit) || 0)),
        tokensUsed: Math.max(0, Number(payload.tokensUsed) || 0),
        requestsCount: Math.max(0, Number(payload.requestsCount) || 0),
        errorCount: Math.max(0, Number(payload.errorCount) || 0),
        status: payload.status,
        proxyEndpoint: clampStr(payload.proxyEndpoint, 400),
        notes: clampStr(payload.notes, 1000),
        updatedBy: clampRequiredStr(actorId, BLUEPRINT_LIMITS.uid),
        updatedAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function logAIInvocation(
  actorId: string,
  payload: Omit<AILogRecord, 'id' | 'actorId' | 'createdAt'>
): Promise<void> {
  const path = 'ai_logs';
  try {
    await setDoc(
      doc(collection(db, path)),
      stripUndefined({
        providerId: clampRequiredStr(payload.providerId, BLUEPRINT_LIMITS.uid, 'gemini'),
        modelId: clampRequiredStr(payload.modelId, 120, 'gemini-2.5-flash'),
        action: clampRequiredStr(payload.action, 160, 'test_connection'),
        status: payload.status,
        tokensUsed: typeof payload.tokensUsed === 'number' ? Math.max(0, payload.tokensUsed) : 0,
        errorMessage: clampStr(payload.errorMessage, 600),
        actorId: clampRequiredStr(actorId, BLUEPRINT_LIMITS.uid),
        createdAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// ============================================================
// GLOBAL WEBSITE SETTINGS
// ============================================================
export async function saveSiteSettings(
  actorId: string,
  payload: Omit<SiteSettingsRecord, 'updatedBy' | 'updatedAt'>
): Promise<void> {
  const path = 'site_settings/global';
  try {
    await setDoc(
      doc(db, 'site_settings', 'global'),
      stripUndefined({
        brandName: clampRequiredStr(payload.brandName, 60, 'f.cuts'),
        siteTitle: clampRequiredStr(payload.siteTitle, 160, translations.ar.meta.title),
        siteTitleEn: clampRequiredStr(payload.siteTitleEn, 160, translations.en.meta.title),
        siteDescription: clampStr(payload.siteDescription, 500),
        siteDescriptionEn: clampStr(payload.siteDescriptionEn, 500),
        logoUrl: clampStr(payload.logoUrl, BLUEPRINT_LIMITS.url),
        email: clampStr(payload.email, BLUEPRINT_LIMITS.email),
        phone: clampStr(payload.phone, BLUEPRINT_LIMITS.phone),
        whatsapp: clampStr(payload.whatsapp, BLUEPRINT_LIMITS.phone),
        instagram: clampStr(payload.instagram, 500),
        tiktok: clampStr(payload.tiktok, 500),
        defaultLanguage: payload.defaultLanguage || 'ar',
        defaultTheme: payload.defaultTheme || 'dark',
        maintenanceMode: Boolean(payload.maintenanceMode),
        seoKeywords: clampStr(payload.seoKeywords, 400),
        analyticsMeasurementId: clampStr(payload.analyticsMeasurementId, 60),
        emailNotifications: typeof payload.emailNotifications === 'boolean' ? payload.emailNotifications : true,
        updatedBy: clampRequiredStr(actorId, BLUEPRINT_LIMITS.uid),
        updatedAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ============================================================
// BACKUP & DISASTER RECOVERY (SHA-256 VERIFIED)
// ============================================================
export async function sha256Hex(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

const BACKUP_COLLECTIONS = [
  'clients',
  'projects',
  'orders',
  'portfolio_items',
  'services',
  'messages',
  'ai_configs',
  'site_settings',
] as const;

export async function createVerifiedBackup(
  actorId: string,
  actorEmail: string,
  label: string
): Promise<BackupRecord> {
  const id = `backup_${Date.now()}`;
  const path = `backups/${id}`;
  try {
    const dataMap: Record<string, Record<string, unknown>[]> = {};
    const recordCounts: Record<string, number> = {};

    for (const colName of BACKUP_COLLECTIONS) {
      const snap = await getDocs(collection(db, colName));
      dataMap[colName] = snap.docs.map((d) => {
        const raw = d.data();
        const serializable: Record<string, unknown> = { id: d.id };
        for (const [k, v] of Object.entries(raw)) {
          if (k === 'createdAt' || k === 'updatedAt') continue;
          serializable[k] = v;
        }
        return serializable;
      });
      recordCounts[colName] = dataMap[colName].length;
    }

    const snapshotJson = JSON.stringify({
      version: '3.0',
      exportedAt: new Date().toISOString(),
      collections: dataMap,
    });

    const sizeBytes = new TextEncoder().encode(snapshotJson).length;
    if (sizeBytes > BLUEPRINT_LIMITS.maxBackupJsonBytes) {
      throw new Error(
        `Snapshot exceeds Firestore 600KB backup limit (${Math.round(sizeBytes / 1024)}KB). Export as local JSON instead.`
      );
    }

    const checksum = await sha256Hex(snapshotJson);
    const payload = {
      label: clampRequiredStr(label, 160, `Snapshot ${new Date().toISOString().slice(0, 10)}`),
      createdBy: clampRequiredStr(actorId, BLUEPRINT_LIMITS.uid),
      createdByEmail: clampRequiredStr(actorEmail, BLUEPRINT_LIMITS.email),
      collectionsIncluded: [...BACKUP_COLLECTIONS],
      recordCounts,
      checksum,
      sizeBytes,
      snapshotJson,
      status: 'verified' as const,
      createdAt: serverTimestamp(),
    };

    await setDoc(doc(db, 'backups', id), payload);
    return { id, ...payload };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function restoreBackupSnapshot(
  backup: BackupRecord,
  superAdminUid: string,
  superAdminEmail: string
): Promise<number> {
  if (!backup.snapshotJson) {
    throw new Error('Backup contains no snapshot payload.');
  }
  const actualChecksum = await sha256Hex(backup.snapshotJson);
  if (actualChecksum !== backup.checksum) {
    throw new Error('Backup integrity check failed (SHA-256 checksum mismatch).');
  }

  const parsed = JSON.parse(backup.snapshotJson) as {
    collections?: Record<string, Array<Record<string, unknown> & { id: string }>>;
  };

  if (!parsed.collections) {
    throw new Error('Invalid backup payload structure.');
  }

  let restoredCount = 0;
  const path = `backups/${backup.id}`;

  try {
    const entries: Array<{ col: string; docId: string; data: Record<string, unknown> }> = [];
    for (const [col, docs] of Object.entries(parsed.collections)) {
      if (!BACKUP_COLLECTIONS.includes(col as (typeof BACKUP_COLLECTIONS)[number])) continue;
      for (const item of docs) {
        const { id, ...rest } = item;
        if (!id || !/^[a-zA-Z0-9_-]+$/.test(id)) continue;
        entries.push({ col, docId: id, data: rest });
      }
    }

    // Commit in chunks of 400 to respect Firestore 500-op batch ceiling
    for (let i = 0; i < entries.length; i += 400) {
      const chunk = entries.slice(i, i + 400);
      const batch = writeBatch(db);
      for (const entry of chunk) {
        const ref = doc(db, entry.col, entry.docId);
        const existingSnap = await getDoc(ref);
        if (existingSnap.exists()) {
          if (entry.col === 'ai_configs' || entry.col === 'site_settings') {
            batch.update(ref, {
              ...entry.data,
              updatedBy: clampRequiredStr(superAdminUid, BLUEPRINT_LIMITS.uid),
              updatedAt: serverTimestamp(),
            });
          } else {
            batch.update(ref, {
              ...entry.data,
              updatedAt: serverTimestamp(),
            });
          }
        } else {
          if (entry.col === 'ai_configs' || entry.col === 'site_settings') {
            batch.set(ref, {
              ...entry.data,
              updatedBy: clampRequiredStr(superAdminUid, BLUEPRINT_LIMITS.uid),
              updatedAt: serverTimestamp(),
            });
          } else {
            batch.set(ref, {
              ...entry.data,
              createdBy: clampRequiredStr(superAdminUid, BLUEPRINT_LIMITS.uid),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        }
        restoredCount++;
      }
      await batch.commit();
    }

    await updateDoc(doc(db, 'backups', backup.id), { status: 'restored' });
    await logAuditEvent({
      eventType: 'backup_restored',
      severity: 'critical',
      actorId: superAdminUid,
      actorEmail: superAdminEmail,
      actorRole: 'super_admin',
      targetResource: `backups/${backup.id}`,
      summary: `Restored ${restoredCount} records from verified backup "${backup.label}"`,
    });

    return restoredCount;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteBackupRecord(backupId: string): Promise<void> {
  const path = `backups/${backupId}`;
  try {
    await deleteDoc(doc(db, 'backups', backupId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ============================================================
// INITIAL STUDIO SEED (IDEMPOTENT)
// ============================================================
export async function seedInitialStudioData(actorId: string): Promise<{ seeded: boolean }> {
  try {
    const [servicesSnap, portfolioSnap, settingsSnap, aiSnap] = await Promise.all([
      getDocs(query(collection(db, 'services'), limit(1))),
      getDocs(query(collection(db, 'portfolio_items'), limit(1))),
      getDoc(doc(db, 'site_settings', 'global')),
      getDocs(query(collection(db, 'ai_configs'), limit(1))),
    ]);

    const batch = writeBatch(db);
    let ops = 0;

    if (servicesSnap.empty) {
      for (const s of defaultServices) {
        const ref = doc(db, 'services', s.id);
        batch.set(
          ref,
          stripUndefined({
            number: s.number,
            title: s.title,
            titleEn: s.titleEn,
            englishTitle: s.englishTitle,
            shortTag: s.shortTag,
            category: s.visualType,
            description: s.description,
            descriptionEn: s.descriptionEn,
            visualType: s.visualType,
            accent: s.accent,
            currency: 'SAR',
            deliveryEstimate: '3–7 Days',
            packageTier: s.featured ? 'Signature' : 'Standard',
            enabled: true,
            featured: Boolean(s.featured),
            features: s.features,
            featuresEn: s.featuresEn,
            deliverables: s.deliverables,
            deliverablesEn: s.deliverablesEn,
            createdBy: actorId,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
        ops++;
      }
    }

    if (portfolioSnap.empty) {
      for (const p of defaultPortfolio) {
        const safeId = `portfolio_${p.id}`;
        const ref = doc(db, 'portfolio_items', safeId);
        batch.set(
          ref,
          stripUndefined({
            title: p.title,
            titleEn: p.titleEn,
            englishTitle: p.englishTitle,
            description: p.description,
            descriptionEn: p.descriptionEn,
            category: p.category,
            videoUrl: p.videoUrl,
            thumbnailUrl: p.thumbnailUrl,
            duration: p.duration,
            softwareUsed: p.softwareUsed,
            client: p.client,
            clientEn: p.clientEn,
            date: p.date,
            featured: p.id === '1',
            published: true,
            createdBy: actorId,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
        ops++;
      }
    }

    if (!settingsSnap.exists()) {
      batch.set(
        doc(db, 'site_settings', 'global'),
        stripUndefined({
          brandName: contactInfo.brandName,
          siteTitle: translations.ar.meta.title,
          siteTitleEn: translations.en.meta.title,
          siteDescription: translations.ar.footer.description,
          siteDescriptionEn: translations.en.footer.description,
          logoUrl: contactInfo.logoPath,
          email: contactInfo.email,
          phone: contactInfo.phone,
          whatsapp: contactInfo.whatsapp,
          instagram: contactInfo.instagram,
          tiktok: contactInfo.tiktok,
          defaultLanguage: 'ar',
          defaultTheme: 'dark',
          maintenanceMode: false,
          seoKeywords: 'f.cuts, video editing, long form, color grading, ai video production',
          emailNotifications: true,
          updatedBy: actorId,
          updatedAt: serverTimestamp(),
        })
      );
      ops++;
    }

    if (aiSnap.empty) {
      const proxyEnv = (import.meta.env.VITE_AI_PROXY_URL as string | undefined) || '';
      batch.set(
        doc(db, 'ai_configs', 'gemini_primary'),
        stripUndefined({
          providerName: 'Google Gemini (Backend Proxy)',
          modelId: 'gemini-2.5-flash',
          enabled: false,
          monthlyTokenLimit: 1000000,
          tokensUsed: 0,
          requestsCount: 0,
          errorCount: 0,
          status: proxyEnv ? 'configured' : 'unconfigured',
          proxyEndpoint: proxyEnv || undefined,
          notes: 'Secret API keys must only live in a backend proxy environment variable.',
          updatedBy: actorId,
          updatedAt: serverTimestamp(),
        })
      );
      ops++;
    }

    if (ops > 0) {
      await batch.commit();
      return { seeded: true };
    }
    return { seeded: false };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seed_initial_studio');
  }
}

export async function fetchAdminsList(): Promise<AdminAccount[]> {
  try {
    const snap = await getDocs(query(collection(db, 'admins'), orderBy('createdAt', 'desc')));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as AdminAccount);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admins');
  }
}

export async function fetchClientActivities(clientId: string): Promise<ClientActivityRecord[]> {
  const path = `clients/${clientId}/activities`;
  try {
    const snap = await getDocs(query(collection(db, 'clients', clientId, 'activities'), orderBy('createdAt', 'desc'), limit(30)));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as ClientActivityRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchProjectComments(projectId: string): Promise<ProjectCommentRecord[]> {
  const path = `projects/${projectId}/comments`;
  try {
    const snap = await getDocs(query(collection(db, 'projects', projectId, 'comments'), orderBy('createdAt', 'desc'), limit(40)));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as ProjectCommentRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
