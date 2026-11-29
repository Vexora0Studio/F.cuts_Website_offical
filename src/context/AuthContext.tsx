import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { doc, getDoc, onSnapshot, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  AdminAccount,
  BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
  PermissionKey,
  ROLE_PERMISSIONS,
  StaffRole,
  TeamMemberRecord,
} from '../types/admin';
import { logAuditEvent, seedInitialStudioData } from '../services/firestoreService';

const SESSION_KEY_STORAGE = 'fcuts_admin_session_id';

function getOrCreateSessionId(): string {
  try {
    const existing = window.sessionStorage.getItem(SESSION_KEY_STORAGE);
    if (existing && /^[a-zA-Z0-9_-]{8,100}$/.test(existing)) {
      return existing;
    }
    const generated = `sess_${crypto.randomUUID().replace(/-/g, '')}`;
    window.sessionStorage.setItem(SESSION_KEY_STORAGE, generated);
    return generated;
  } catch {
    return `sess_${Date.now()}`;
  }
}

export interface AuthContextValue {
  user: User | null;
  authLoading: boolean;
  authError: string | null;
  role: StaffRole | null;
  profileName: string;
  isAuthorized: boolean;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  activeSessionId: string | null;
  sessionRevoked: boolean;
  externalVerifyUrl: string;
  externalVerified: boolean;
  hasPermission: (permission: PermissionKey) => boolean;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  verifyExternalPasscode: (passcode: string) => Promise<{ ok: boolean; message?: string }>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [role, setRole] = useState<StaffRole | null>(null);
  const [profileName, setProfileName] = useState('');
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [sessionRevoked, setSessionRevoked] = useState(false);

  const externalVerifyUrl = ((import.meta.env.VITE_AUTH_VERIFY_URL as string | undefined) || '').trim();
  const [externalVerified, setExternalVerified] = useState<boolean>(() => !externalVerifyUrl);

  const resolveAuthorization = useCallback(async (firebaseUser: User) => {
    const email = (firebaseUser.email || '').trim().toLowerCase();
    const isSuperEmail = email === BOOTSTRAPPED_SUPER_ADMIN_EMAIL && firebaseUser.emailVerified;

    let resolvedRole: StaffRole | null = null;
    let resolvedName = firebaseUser.displayName || email || 'Studio Member';

    if (isSuperEmail) {
      resolvedRole = 'super_admin';
      const adminRef = doc(db, 'admins', firebaseUser.uid);
      const adminSnap = await getDoc(adminRef);
      if (!adminSnap.exists()) {
        await setDoc(adminRef, {
          uid: firebaseUser.uid,
          email: firebaseUser.email || BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
          displayName: resolvedName.slice(0, 120),
          role: 'super_admin',
          active: true,
          createdBy: firebaseUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      const memberRef = doc(db, 'team_members', firebaseUser.uid);
      const memberSnap = await getDoc(memberRef);
      if (!memberSnap.exists()) {
        await setDoc(memberRef, {
          uid: firebaseUser.uid,
          email: firebaseUser.email || BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
          fullName: resolvedName.slice(0, 120),
          role: 'super_admin',
          permissions: ROLE_PERMISSIONS.super_admin,
          active: true,
          assignedProjectsCount: 0,
          createdBy: firebaseUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } else if (firebaseUser.emailVerified) {
      // 1. Check admins registry
      const adminSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
      if (adminSnap.exists()) {
        const data = adminSnap.data() as AdminAccount;
        if (data.active) {
          resolvedRole = data.role;
          if (data.displayName) resolvedName = data.displayName;
        }
      }

      // 2. Check team_members registry
      if (!resolvedRole) {
        const memberSnap = await getDoc(doc(db, 'team_members', firebaseUser.uid));
        if (memberSnap.exists()) {
          const data = memberSnap.data() as TeamMemberRecord;
          if (data.active) {
            resolvedRole = data.role;
            if (data.fullName) resolvedName = data.fullName;
          }
        }
      }

      // 3. Check verified email invite and claim automatically
      if (!resolvedRole && email) {
        const inviteRef = doc(db, 'team_invites', email);
        const inviteSnap = await getDoc(inviteRef);
        if (inviteSnap.exists()) {
          const invite = inviteSnap.data() as TeamMemberRecord;
          if (invite.active) {
            resolvedRole = invite.role;
            resolvedName = invite.fullName || resolvedName;
            await setDoc(doc(db, 'team_members', firebaseUser.uid), {
              uid: firebaseUser.uid,
              email: firebaseUser.email || email,
              fullName: resolvedName.slice(0, 120),
              role: invite.role,
              permissions: invite.permissions || ROLE_PERMISSIONS[invite.role],
              active: true,
              assignedProjectsCount: 0,
              createdBy: invite.createdBy || firebaseUser.uid,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        }
      }
    }

    if (!resolvedRole) {
      setRole(null);
      setProfileName(resolvedName);
      setActiveSessionId(null);
      return;
    }

    // Register or refresh session
    const sessId = getOrCreateSessionId();
    const sessRef = doc(db, 'admin_sessions', sessId);
    const sessSnap = await getDoc(sessRef);

    if (sessSnap.exists()) {
      const existingSess = sessSnap.data();
      if (existingSess.status === 'revoked') {
        // Generate a fresh session on new login
        const freshId = `sess_${crypto.randomUUID().replace(/-/g, '')}`;
        try {
          window.sessionStorage.setItem(SESSION_KEY_STORAGE, freshId);
        } catch {
          // ignore
        }
        await setDoc(doc(db, 'admin_sessions', freshId), {
          uid: firebaseUser.uid,
          email: firebaseUser.email || email,
          role: resolvedRole,
          userAgent: navigator.userAgent.slice(0, 280),
          status: 'active',
          createdAt: serverTimestamp(),
          lastSeenAt: serverTimestamp(),
        });
        setActiveSessionId(freshId);
      } else {
        await updateDoc(sessRef, {
          lastSeenAt: serverTimestamp(),
          status: 'active',
        });
        setActiveSessionId(sessId);
      }
    } else {
      await setDoc(sessRef, {
        uid: firebaseUser.uid,
        email: firebaseUser.email || email,
        role: resolvedRole,
        userAgent: navigator.userAgent.slice(0, 280),
        status: 'active',
        createdAt: serverTimestamp(),
        lastSeenAt: serverTimestamp(),
      });
      setActiveSessionId(sessId);
    }

    setRole(resolvedRole);
    setProfileName(resolvedName);
    setSessionRevoked(false);

    // Log sign-in audit event & idempotent seed for admins
    await logAuditEvent({
      eventType: 'admin_login',
      severity: 'info',
      actorId: firebaseUser.uid,
      actorEmail: firebaseUser.email || email,
      actorRole: resolvedRole,
      targetResource: `admin_sessions/${sessId}`,
      summary: `Verified Google login by ${firebaseUser.email || email} (${resolvedRole})`,
    });

    if (resolvedRole === 'super_admin' || resolvedRole === 'administrator') {
      await seedInitialStudioData(firebaseUser.uid);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setAuthLoading(true);
      setAuthError(null);
      if (!firebaseUser) {
        setUser(null);
        setRole(null);
        setProfileName('');
        setActiveSessionId(null);
        setExternalVerified(!externalVerifyUrl);
        setAuthLoading(false);
        return;
      }

      setUser(firebaseUser);
      try {
        await resolveAuthorization(firebaseUser);
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : 'Authorization failed');
        setRole(null);
      } finally {
        setAuthLoading(false);
      }
    });

    return () => unsub();
  }, [resolveAuthorization, externalVerifyUrl]);

  // Real-time session revocation watcher
  useEffect(() => {
    if (!user || !activeSessionId || !role) return;
    const path = `admin_sessions/${activeSessionId}`;
    const unsub = onSnapshot(
      doc(db, 'admin_sessions', activeSessionId),
      (snap) => {
        if (snap.exists() && snap.data()?.status === 'revoked') {
          setSessionRevoked(true);
          signOut(auth).catch(() => {});
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, path);
      }
    );
    return () => unsub();
  }, [user, activeSessionId, role]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    setSessionRevoked(false);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed';
      setAuthError(msg);
      throw err;
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      if (user && activeSessionId) {
        await updateDoc(doc(db, 'admin_sessions', activeSessionId), {
          status: 'revoked',
          lastSeenAt: serverTimestamp(),
        }).catch(() => {});
        if (role) {
          await logAuditEvent({
            eventType: 'admin_logout',
            severity: 'info',
            actorId: user.uid,
            actorEmail: user.email || '',
            actorRole: role,
            targetResource: `admin_sessions/${activeSessionId}`,
            summary: `Admin signed out cleanly`,
          }).catch(() => {});
        }
      }
    } finally {
      await signOut(auth);
      setExternalVerified(!externalVerifyUrl);
    }
  }, [user, activeSessionId, role, externalVerifyUrl]);

  const verifyExternalPasscode = useCallback(
    async (passcode: string): Promise<{ ok: boolean; message?: string }> => {
      if (!externalVerifyUrl) {
        setExternalVerified(true);
        return { ok: true };
      }
      if (!user) {
        return { ok: false, message: 'Sign in with Google first.' };
      }
      try {
        const idToken = await user.getIdToken();
        const res = await fetch(externalVerifyUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          credentials: 'include',
          body: JSON.stringify({ passcode }),
        });
        if (!res.ok) {
          const text = await res.text().catch(() => '');
          return { ok: false, message: text || `Verification rejected (${res.status})` };
        }
        setExternalVerified(true);
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          message: err instanceof Error ? err.message : 'Verification endpoint unreachable',
        };
      }
    },
    [externalVerifyUrl, user]
  );

  const isAuthorized = Boolean(user && role && externalVerified);
  const isAdmin = role === 'super_admin' || role === 'administrator';
  const isSuperAdmin = role === 'super_admin';

  const hasPermission = useCallback(
    (permission: PermissionKey) => {
      if (!role) return false;
      return ROLE_PERMISSIONS[role].includes(permission);
    },
    [role]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      authLoading,
      authError,
      role,
      profileName,
      isAuthorized,
      isAdmin,
      isSuperAdmin,
      activeSessionId,
      sessionRevoked,
      externalVerifyUrl,
      externalVerified,
      hasPermission,
      signInWithGoogle,
      logout,
      verifyExternalPasscode,
    }),
    [
      user,
      authLoading,
      authError,
      role,
      profileName,
      isAuthorized,
      isAdmin,
      isSuperAdmin,
      activeSessionId,
      sessionRevoked,
      externalVerifyUrl,
      externalVerified,
      hasPermission,
      signInWithGoogle,
      logout,
      verifyExternalPasscode,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
