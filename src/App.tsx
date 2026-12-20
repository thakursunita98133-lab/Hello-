import React, { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BarChart3,
  CalendarDays,
  CreditCard,
  FileBarChart2,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  MessageSquareText,
  PenSquare,
  Plus,
  Stethoscope,
  X,
} from 'lucide-react';
import {
  AutoReplyRule,
  ChannelAudit,
  ChannelProfile,
  Platform,
  ScheduledPost,
  WorkspaceTab,
} from './types/studio';
import {
  OperationType,
  auth,
  db,
  handleFirestoreError,
  isFirebaseConfigured,
  signInWithGoogle,
  signOutUser,
} from './lib/firebase';
import {
  createStarterChannels,
  createStarterPosts,
  createStarterRules,
} from './lib/sampleData';
import { computeBestPeakSlots } from './lib/peakTiming';
import { OverviewView } from './components/OverviewView';
import { ComposeView } from './components/ComposeView';
import { CalendarView } from './components/CalendarView';
import { AnalyticsView } from './components/AnalyticsView';
import { AutoReplyView } from './components/AutoReplyView';
import { AuditView } from './components/AuditView';
import { ReportsView } from './components/ReportsView';
import { BrandLogoMark } from './components/BrandLogo';
import { PlanId, PlansAndBrandView } from './components/PlansAndBrandView';

const NAV_ITEMS: { id: WorkspaceTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
  { id: 'compose', label: 'AI Studio & Compose', icon: PenSquare },
  { id: 'calendar', label: 'Content Calendar', icon: CalendarDays },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'autoreply', label: 'Auto-Reply Rules', icon: MessageSquareText },
  { id: 'audit', label: 'Accounts & Scan', icon: Stethoscope },
  { id: 'reports', label: 'Weekly Reports', icon: FileBarChart2 },
  { id: 'plans', label: 'Plans & Brand', icon: CreditCard },
];

const TAB_TITLES: Record<WorkspaceTab, string> = {
  dashboard: 'Overview',
  compose: 'AI Studio & Compose',
  calendar: 'Content Calendar',
  analytics: 'Analytics & Heatmap',
  autoreply: 'Auto-Reply Rules',
  audit: 'Social Accounts & Deep Scan',
  reports: 'Weekly Reports',
  plans: 'Plans & Brand Kit',
};

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activePlan, setActivePlan] = useState<PlanId>(() => {
    try {
      const saved = window.localStorage.getItem('reachpulse_plan_preview');
      if (saved === 'starter' || saved === 'growth' || saved === 'agency') return saved;
    } catch {
      // ignore storage errors
    }
    return 'starter';
  });

  const handleSelectActivePlan = (plan: PlanId) => {
    setActivePlan(plan);
    try {
      window.localStorage.setItem('reachpulse_plan_preview', plan);
    } catch {
      // ignore storage errors
    }
  };

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [authBanner, setAuthBanner] = useState('');

  const [channels, setChannels] = useState<ChannelProfile[]>(() => createStarterChannels('demo'));
  const [posts, setPosts] = useState<ScheduledPost[]>(() => createStarterPosts('demo'));
  const [rules, setRules] = useState<AutoReplyRule[]>(() => createStarterRules('demo'));
  const [audits, setAudits] = useState<ChannelAudit[]>([]);

  const [initialComposeSlot, setInitialComposeSlot] = useState<{
    scheduledAt: string;
    reason: string;
    platforms?: Platform[];
  } | null>(null);
  const [openAddAccountOnAudit, setOpenAddAccountOnAudit] = useState(false);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setAuthReady(true);
      return;
    }
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const loadUserWorkspace = async (uid: string) => {
    setLoadingData(true);
    try {
      const [chSnap, postSnap, ruleSnap, auditSnap] = await Promise.all([
        getDocs(query(collection(db, 'channels'), where('ownerId', '==', uid), limit(30))),
        getDocs(query(collection(db, 'posts'), where('ownerId', '==', uid), limit(50))),
        getDocs(query(collection(db, 'autoReplyRules'), where('ownerId', '==', uid), limit(50))),
        getDocs(query(collection(db, 'audits'), where('ownerId', '==', uid), limit(10))),
      ]);

      const loadedChannels = chSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ChannelProfile, 'id'>),
      }));
      const loadedPosts = postSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ScheduledPost, 'id'>),
      }));
      const loadedRules = ruleSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<AutoReplyRule, 'id'>),
      }));
      const loadedAudits = auditSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ChannelAudit, 'id'>),
      }));

      setChannels(loadedChannels.length > 0 ? loadedChannels : createStarterChannels(uid));
      setPosts(loadedPosts);
      setRules(loadedRules);
      setAudits(loadedAudits);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'workspace');
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    if (!authReady) return;
    if (user) {
      loadUserWorkspace(user.uid).catch((err) => {
        console.error(err);
        setAuthBanner('Could not load saved workspace. Please refresh and try again.');
      });
    } else {
      setChannels(createStarterChannels('demo'));
      setPosts(createStarterPosts('demo'));
      setRules(createStarterRules('demo'));
      setAudits([]);
    }
  }, [authReady, user]);

  const handleSeedStarterWorkspace = async () => {
    if (!user) return;
    setLoadingData(true);
    try {
      const batch = writeBatch(db);
      const starterChannels = createStarterChannels(user.uid);
      const starterPosts = createStarterPosts(user.uid);
      const starterRules = createStarterRules(user.uid).slice(0, 2); // Total 3 + 5 + 2 = 10 docs

      const uidTag = user.uid.slice(0, 10);
      starterChannels.forEach((ch) => {
        const ref = doc(db, 'channels', `${ch.id}-${uidTag}`);
        const { id: _unused, ...payload } = ch;
        batch.set(ref, {
          ...payload,
          ownerId: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      starterPosts.forEach((p) => {
        const ref = doc(db, 'posts', `${p.id}-${uidTag}`);
        const { id: _unused, ...payload } = p;
        batch.set(ref, {
          ...payload,
          ownerId: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      starterRules.forEach((r) => {
        const ref = doc(db, 'autoReplyRules', `${r.id}-${uidTag}`);
        const { id: _unused, ...payload } = r;
        batch.set(ref, {
          ...payload,
          ownerId: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      await batch.commit();
      await loadUserWorkspace(user.uid);
      setAuthBanner('Starter workspace loaded into your cloud account.');
      setTimeout(() => setAuthBanner(''), 3500);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'batch_seed');
    } finally {
      setLoadingData(false);
    }
  };

  const handleSignIn = async () => {
    setAuthBanner('');
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthBanner(err instanceof Error ? err.message : 'Google Sign-In cancelled.');
    }
  };

  const handleSavePost = async (payload: Omit<ScheduledPost, 'id' | 'ownerId'>) => {
    const newId = makeId('post');
    const ownerId = user?.uid || 'demo';
    const nextPost: ScheduledPost = { id: newId, ownerId, ...payload };
    setPosts((prev) => [nextPost, ...prev]);

    if (user) {
      try {
        await setDoc(doc(db, 'posts', newId), {
          ownerId: user.uid,
          title: payload.title.slice(0, 160),
          topic: payload.topic.slice(0, 800),
          format: payload.format,
          platforms: payload.platforms.slice(0, 3),
          status: payload.status,
          scheduledAt: payload.scheduledAt.slice(0, 40),
          peakSlotReason: payload.peakSlotReason.slice(0, 240),
          thumbnailUrl: payload.thumbnailUrl.slice(0, 400),
          instagramCaption: payload.instagramCaption.slice(0, 2400),
          facebookCaption: payload.facebookCaption.slice(0, 2400),
          youtubeTitle: payload.youtubeTitle.slice(0, 120),
          youtubeDescription: payload.youtubeDescription.slice(0, 3000),
          hashtags: payload.hashtags.slice(0, 15),
          reach: payload.reach,
          views: payload.views,
          likes: payload.likes,
          comments: payload.comments,
          shares: payload.shares,
          saves: payload.saves,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `posts/${newId}`);
      }
    }
  };

  const handleUpdatePost = async (postId: string, patch: Partial<ScheduledPost>) => {
    setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, ...patch } : p)));
    if (user) {
      try {
        const sanitized: Record<string, unknown> = { updatedAt: serverTimestamp() };
        if (patch.scheduledAt !== undefined) sanitized.scheduledAt = patch.scheduledAt.slice(0, 40);
        if (patch.peakSlotReason !== undefined) sanitized.peakSlotReason = patch.peakSlotReason.slice(0, 240);
        if (patch.status !== undefined) sanitized.status = patch.status;
        if (patch.reach !== undefined) sanitized.reach = Math.max(0, Number(patch.reach) || 0);
        if (patch.views !== undefined) sanitized.views = Math.max(0, Number(patch.views) || 0);
        if (patch.likes !== undefined) sanitized.likes = Math.max(0, Number(patch.likes) || 0);
        if (patch.comments !== undefined) sanitized.comments = Math.max(0, Number(patch.comments) || 0);
        if (patch.shares !== undefined) sanitized.shares = Math.max(0, Number(patch.shares) || 0);
        if (patch.saves !== undefined) sanitized.saves = Math.max(0, Number(patch.saves) || 0);

        await updateDoc(doc(db, 'posts', postId), sanitized);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `posts/${postId}`);
      }
    }
  };

  const handleDeletePost = async (postId: string) => {
    setPosts((prev) => prev.filter((p) => p.id !== postId));
    if (user) {
      try {
        await deleteDoc(doc(db, 'posts', postId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `posts/${postId}`);
      }
    }
  };

  const handleAutoOptimizeDrafts = async (): Promise<number> => {
    const drafts = posts.filter((p) => p.status === 'draft');
    if (drafts.length === 0) return 0;

    let currentPosts = [...posts];
    let updatedCount = 0;

    for (const draft of drafts) {
      const topSlot = computeBestPeakSlots(draft.platforms, currentPosts)[0];
      if (!topSlot) continue;
      await handleUpdatePost(draft.id, {
        status: 'scheduled',
        scheduledAt: topSlot.scheduledAt,
        peakSlotReason: topSlot.reason,
      });
      currentPosts = currentPosts.map((p) =>
        p.id === draft.id ? { ...p, status: 'scheduled', scheduledAt: topSlot.scheduledAt } : p
      );
      updatedCount += 1;
    }

    return updatedCount;
  };

  const handleCreateRule = async (payload: Omit<AutoReplyRule, 'id' | 'ownerId'>) => {
    const newId = makeId('rule');
    const rule: AutoReplyRule = { id: newId, ownerId: user?.uid || 'demo', ...payload };
    setRules((prev) => [rule, ...prev]);

    if (user) {
      try {
        await setDoc(doc(db, 'autoReplyRules', newId), {
          ownerId: user.uid,
          name: payload.name.slice(0, 120),
          platform: payload.platform,
          keywords: payload.keywords.slice(0, 10),
          replyTemplate: payload.replyTemplate.slice(0, 1000),
          mode: payload.mode,
          active: payload.active,
          triggerCount: payload.triggerCount,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `autoReplyRules/${newId}`);
      }
    }
  };

  const handleUpdateRule = async (ruleId: string, patch: Partial<AutoReplyRule>) => {
    setRules((prev) => prev.map((r) => (r.id === ruleId ? { ...r, ...patch } : r)));
    if (user) {
      try {
        const sanitized: Record<string, unknown> = { updatedAt: serverTimestamp() };
        if (patch.active !== undefined) sanitized.active = patch.active;
        if (patch.triggerCount !== undefined) sanitized.triggerCount = patch.triggerCount;
        await updateDoc(doc(db, 'autoReplyRules', ruleId), sanitized);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `autoReplyRules/${ruleId}`);
      }
    }
  };

  const handleDeleteRule = async (ruleId: string) => {
    setRules((prev) => prev.filter((r) => r.id !== ruleId));
    if (user) {
      try {
        await deleteDoc(doc(db, 'autoReplyRules', ruleId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `autoReplyRules/${ruleId}`);
      }
    }
  };

  const handleCreateChannel = async (
    payload: Omit<ChannelProfile, 'id' | 'ownerId'>
  ): Promise<ChannelProfile> => {
    const uidTag = user ? user.uid.slice(0, 8) : 'local';
    const newId = `ch-${payload.platform}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}-${uidTag}`;
    const created: ChannelProfile = {
      id: newId,
      ownerId: user?.uid || 'demo',
      platform: payload.platform,
      handle: payload.handle.trim().slice(0, 80) || `@${payload.platform}`,
      niche: payload.niche.trim().slice(0, 120),
      followers: Math.max(0, Math.min(1000000000, Number(payload.followers) || 0)),
      avgViews: Math.max(0, Math.min(1000000000, Number(payload.avgViews) || 0)),
      postsPerWeek: Math.max(0, Math.min(1000, Number(payload.postsPerWeek) || 0)),
      engagementRate: Math.min(100, Math.max(0, Number(payload.engagementRate) || 0)),
      avgWatchRetention: Math.min(100, Math.max(0, Number(payload.avgWatchRetention) || 0)),
      replySpeedHours: Math.max(0, Math.min(10000, Number(payload.replySpeedHours) || 0)),
      mainIssue: payload.mainIssue.trim().slice(0, 400),
      connected: Boolean(payload.connected),
    };

    setChannels((prev) => [created, ...prev]);

    if (user) {
      try {
        await setDoc(doc(db, 'channels', newId), {
          ownerId: user.uid,
          platform: created.platform,
          handle: created.handle,
          niche: created.niche,
          followers: created.followers,
          avgViews: created.avgViews,
          postsPerWeek: created.postsPerWeek,
          engagementRate: created.engagementRate,
          avgWatchRetention: created.avgWatchRetention,
          replySpeedHours: created.replySpeedHours,
          mainIssue: created.mainIssue,
          connected: created.connected,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `channels/${newId}`);
      }
    }

    return created;
  };

  const handleSaveChannel = async (channel: ChannelProfile) => {
    const updatedChannel: ChannelProfile = {
      ...channel,
      ownerId: user?.uid || 'demo',
      handle: channel.handle.trim().slice(0, 80) || `@${channel.platform}`,
      niche: channel.niche.trim().slice(0, 120),
      followers: Math.max(0, Math.min(1000000000, Number(channel.followers) || 0)),
      avgViews: Math.max(0, Math.min(1000000000, Number(channel.avgViews) || 0)),
      postsPerWeek: Math.max(0, Math.min(1000, Number(channel.postsPerWeek) || 0)),
      engagementRate: Math.min(100, Math.max(0, Number(channel.engagementRate) || 0)),
      avgWatchRetention: Math.min(100, Math.max(0, Number(channel.avgWatchRetention) || 0)),
      replySpeedHours: Math.max(0, Math.min(10000, Number(channel.replySpeedHours) || 0)),
      mainIssue: channel.mainIssue.trim().slice(0, 400),
      connected: Boolean(channel.connected),
    };

    const docId = user && channel.ownerId === 'demo'
      ? `ch-${channel.platform}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
      : channel.id;
    const savedChannel = { ...updatedChannel, id: docId };

    setChannels((prev) => prev.map((c) => (c.id === channel.id ? savedChannel : c)));

    if (user) {
      try {
        const ref = doc(db, 'channels', docId);
        const snap = await getDoc(ref);
        const commonFields = {
          handle: savedChannel.handle,
          niche: savedChannel.niche,
          followers: savedChannel.followers,
          avgViews: savedChannel.avgViews,
          postsPerWeek: savedChannel.postsPerWeek,
          engagementRate: savedChannel.engagementRate,
          avgWatchRetention: savedChannel.avgWatchRetention,
          replySpeedHours: savedChannel.replySpeedHours,
          mainIssue: savedChannel.mainIssue,
          connected: savedChannel.connected,
          updatedAt: serverTimestamp(),
        };

        if (snap.exists()) {
          await updateDoc(ref, commonFields);
        } else {
          await setDoc(ref, {
            ownerId: user.uid,
            platform: savedChannel.platform,
            ...commonFields,
            createdAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `channels/${docId}`);
      }
    }
  };

  const handleDeleteChannel = async (channelId: string) => {
    setChannels((prev) => prev.filter((c) => c.id !== channelId));
    if (user) {
      try {
        const ref = doc(db, 'channels', channelId);
        const snap = await getDoc(ref);
        if (snap.exists()) {
          await deleteDoc(ref);
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `channels/${channelId}`);
      }
    }
  };

  const handleSaveAudit = async (payload: Omit<ChannelAudit, 'id' | 'ownerId'>) => {
    const newId = makeId('audit');
    const newAudit: ChannelAudit = { id: newId, ownerId: user?.uid || 'demo', ...payload };
    setAudits((prev) => [newAudit, ...prev]);

    if (user) {
      try {
        await setDoc(doc(db, 'audits', newId), {
          ownerId: user.uid,
          primaryGoal: payload.primaryGoal.slice(0, 200),
          language: payload.language.slice(0, 40),
          overallHealthLabel: payload.overallHealthLabel,
          executiveSummary: payload.executiveSummary.slice(0, 1500),
          weeklyScheduleAdvice: payload.weeklyScheduleAdvice.slice(0, 1000),
          problems: payload.problems.slice(0, 8),
          contentAngles: payload.contentAngles.slice(0, 6),
          completedSteps: payload.completedSteps.slice(0, 30),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `audits/${newId}`);
      }
    }
  };

  const handleToggleAuditStep = async (auditId: string, stepKey: string) => {
    let nextSteps: string[] = [];
    setAudits((prev) =>
      prev.map((a) => {
        if (a.id !== auditId) return a;
        nextSteps = a.completedSteps.includes(stepKey)
          ? a.completedSteps.filter((s) => s !== stepKey)
          : [...a.completedSteps, stepKey];
        return { ...a, completedSteps: nextSteps.slice(0, 30) };
      })
    );
    if (user) {
      try {
        await updateDoc(doc(db, 'audits', auditId), {
          completedSteps: nextSteps.slice(0, 30),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `audits/${auditId}`);
      }
    }
  };

  const userInitial = useMemo(() => {
    const label = user?.displayName || user?.email || 'R';
    return label.charAt(0).toUpperCase();
  }, [user]);

  return (
    <div className="min-h-screen flex bg-[#F8F9FB] text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-[252px] shrink-0 flex-col bg-white border-r border-slate-200 sticky top-0 h-screen">
        <div className="px-5 h-16 flex items-center border-b border-slate-100">
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BrandLogoMark size={28} />
            ReachPulse
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100 space-y-3">
          {user ? (
            <div className="flex items-center gap-2.5">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Account'}
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded-full object-cover border border-slate-200"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-slate-900 text-white text-xs font-semibold flex items-center justify-center shrink-0">
                  {userInitial}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-slate-900 truncate">
                  {user.displayName || 'Creator Account'}
                </p>
                <p className="text-[11px] text-slate-500 truncate">Cloud sync active</p>
              </div>
              <button
                type="button"
                onClick={() => signOutUser()}
                className="p-1.5 text-slate-400 hover:text-slate-800 cursor-pointer"
                title="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleSignIn}
              className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              Sign In to Sync Data
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveTab('plans')}
            className="w-full text-left text-xs text-slate-600 hover:text-slate-900 flex items-center justify-between py-1 cursor-pointer"
          >
            <span className="capitalize font-medium">{activePlan} plan</span>
            <span className="text-[#2563EB] font-medium">View plans →</span>
          </button>
          <p className="text-[11px] text-slate-400 leading-snug">
            Instagram, Facebook &amp; YouTube copy and peak schedules are ready to export and publish.
          </p>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-slate-900/40"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            className="w-[260px] max-w-[82vw] h-full bg-white border-r border-slate-200 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 h-16 flex items-center justify-between border-b border-slate-100">
              <span className="inline-flex items-center gap-2 text-base font-bold text-slate-900">
                <BrandLogoMark size={26} />
                ReachPulse
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
                      active ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-100">
              {user ? (
                <button
                  type="button"
                  onClick={() => signOutUser()}
                  className="w-full py-2 px-3 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg cursor-pointer"
                >
                  Sign Out ({user.displayName || 'Creator'})
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSignIn}
                  className="w-full py-2 px-3 text-xs font-medium text-white bg-slate-900 rounded-lg cursor-pointer"
                >
                  Sign In with Google
                </button>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-30 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-400">Workspace</span>
              <span className="hidden sm:inline text-slate-300">/</span>
              <h1 className="font-semibold text-slate-900 truncate">{TAB_TITLES[activeTab]}</h1>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('compose')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Create Post
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1280px] w-full mx-auto space-y-5">
          {authBanner && (
            <div className="bg-blue-50 border border-blue-200 text-blue-900 text-xs font-medium px-4 py-2.5 rounded-lg flex items-center justify-between">
              <span>{authBanner}</span>
              <button type="button" onClick={() => setAuthBanner('')} className="cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {user && !loadingData && posts.length === 0 && activeTab === 'dashboard' && (
            <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-slate-900">Your cloud workspace is empty</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Start fresh with Create Post, or load sample posts, rules, and channel stats to explore.
                </p>
              </div>
              <button
                type="button"
                onClick={handleSeedStarterWorkspace}
                className="px-4 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
              >
                Load Starter Workspace
              </button>
            </div>
          )}

          {activeTab === 'dashboard' && (
            <OverviewView
              posts={posts}
              channels={channels}
              rules={rules}
              latestAudit={audits[0] || null}
              onNavigate={setActiveTab}
              onOpenAddAccount={() => {
                setOpenAddAccountOnAudit(true);
                setActiveTab('audit');
              }}
              onScheduleAtSlot={(scheduledAt, reason, platforms) => {
                setInitialComposeSlot({ scheduledAt, reason, platforms });
                setActiveTab('compose');
              }}
              onSelectPost={() => setActiveTab('calendar')}
            />
          )}

          {activeTab === 'compose' && (
            <ComposeView
              existingPosts={posts}
              initialSlot={initialComposeSlot}
              onSavePost={handleSavePost}
              onClearInitialSlot={() => setInitialComposeSlot(null)}
            />
          )}

          {activeTab === 'calendar' && (
            <CalendarView
              posts={posts}
              onCreateOnDate={(scheduledAt, reason) => {
                setInitialComposeSlot({ scheduledAt, reason });
                setActiveTab('compose');
              }}
              onUpdatePost={handleUpdatePost}
              onDeletePost={handleDeletePost}
              onAutoOptimizeDrafts={handleAutoOptimizeDrafts}
            />
          )}

          {activeTab === 'analytics' && (
            <AnalyticsView posts={posts} onUpdatePost={handleUpdatePost} />
          )}

          {activeTab === 'autoreply' && (
            <AutoReplyView
              rules={rules}
              onCreateRule={handleCreateRule}
              onUpdateRule={handleUpdateRule}
              onDeleteRule={handleDeleteRule}
            />
          )}

          {activeTab === 'audit' && (
            <AuditView
              channels={channels}
              audits={audits}
              openAddModalOnMount={openAddAccountOnAudit}
              onConsumeOpenAddModal={() => setOpenAddAccountOnAudit(false)}
              onCreateChannel={handleCreateChannel}
              onSaveChannel={handleSaveChannel}
              onDeleteChannel={handleDeleteChannel}
              onSaveAudit={handleSaveAudit}
              onToggleAuditStep={handleToggleAuditStep}
            />
          )}

          {activeTab === 'reports' && <ReportsView posts={posts} channels={channels} />}

          {activeTab === 'plans' && (
            <PlansAndBrandView
              activePlan={activePlan}
              onSelectActivePlan={handleSelectActivePlan}
            />
          )}
        </main>
      </div>
    </div>
  );
}
