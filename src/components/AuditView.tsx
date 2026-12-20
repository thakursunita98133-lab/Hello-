import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckSquare,
  Copy,
  ExternalLink,
  Globe,
  Loader2,
  Pencil,
  Plus,
  Printer,
  Radar,
  Save,
  Sparkles,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import {
  AccountScanContext,
  ChannelAudit,
  ChannelProfile,
  DeepScanResult,
  Platform,
} from '../types/studio';
import { apiUrl } from '../lib/api';
import { formatCompactNumber } from '../lib/peakTiming';
import { PLATFORM_META } from './PlatformMark';

interface AuditViewProps {
  channels: ChannelProfile[];
  audits: ChannelAudit[];
  openAddModalOnMount?: boolean;
  onConsumeOpenAddModal?: () => void;
  onCreateChannel: (payload: Omit<ChannelProfile, 'id' | 'ownerId'>) => Promise<ChannelProfile>;
  onSaveChannel: (channel: ChannelProfile) => Promise<void>;
  onDeleteChannel: (channelId: string) => Promise<void>;
  onSaveAudit: (audit: Omit<ChannelAudit, 'id' | 'ownerId'>) => Promise<void>;
  onToggleAuditStep: (auditId: string, stepKey: string) => Promise<void>;
}

interface AccountFormState {
  id: string | null;
  platform: Platform;
  handle: string;
  niche: string;
  followers: number;
  avgViews: number;
  postsPerWeek: number;
  engagementRate: number;
  avgWatchRetention: number;
  replySpeedHours: number;
  mainIssue: string;
  profileUrl: string;
  bio: string;
  recentContentNotes: string;
}

const CONTEXT_STORAGE_KEY = 'reachpulse_account_scan_context_v1';
const SCANS_STORAGE_KEY = 'reachpulse_deep_scans_v1';
const CHECKS_STORAGE_KEY = 'reachpulse_deep_scan_checks_v1';

const EMPTY_CONTEXT: AccountScanContext = {
  profileUrl: '',
  bio: '',
  recentContentNotes: '',
};

function readStorageMap<T>(key: string): Record<string, T> {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, T>) : {};
  } catch {
    return {};
  }
}

function writeStorageMap<T>(key: string, value: Record<string, T>) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

function isSafeHttpUrl(raw: string): boolean {
  if (!raw.trim()) return true;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function AuditView({
  channels,
  audits,
  openAddModalOnMount = false,
  onConsumeOpenAddModal,
  onCreateChannel,
  onSaveChannel,
  onDeleteChannel,
  onSaveAudit,
  onToggleAuditStep,
}: AuditViewProps) {
  const [subTab, setSubTab] = useState<'accounts' | 'cross'>('accounts');
  const [language, setLanguage] = useState<'Hinglish' | 'English' | 'Hindi'>('Hinglish');
  const [useWebSearch, setUseWebSearch] = useState(true);
  const [primaryGoal, setPrimaryGoal] = useState(
    'Increase organic reach, watch retention, and cross-platform followers'
  );

  const [contextByChannel, setContextByChannel] = useState<Record<string, AccountScanContext>>(() =>
    readStorageMap<AccountScanContext>(CONTEXT_STORAGE_KEY)
  );
  const [scansByChannel, setScansByChannel] = useState<Record<string, DeepScanResult>>(() =>
    readStorageMap<DeepScanResult>(SCANS_STORAGE_KEY)
  );
  const [checkedStepsByChannel, setCheckedStepsByChannel] = useState<Record<string, string[]>>(() =>
    readStorageMap<string[]>(CHECKS_STORAGE_KEY)
  );

  const [selectedChannelId, setSelectedChannelId] = useState<string | null>(
    channels[0]?.id || null
  );
  const [scanningId, setScanningId] = useState<string | null>(null);
  const [analyzingCross, setAnalyzingCross] = useState(false);
  const [savingAccount, setSavingAccount] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [savedAuditNotice, setSavedAuditNotice] = useState('');
  const [copiedPlan, setCopiedPlan] = useState(false);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [formError, setFormError] = useState('');
  const [form, setForm] = useState<AccountFormState>({
    id: null,
    platform: 'instagram',
    handle: '',
    niche: '',
    followers: 0,
    avgViews: 0,
    postsPerWeek: 3,
    engagementRate: 2.5,
    avgWatchRetention: 35,
    replySpeedHours: 4,
    mainIssue: '',
    profileUrl: '',
    bio: '',
    recentContentNotes: '',
  });

  useEffect(() => {
    if (channels.length === 0) {
      setSelectedChannelId(null);
      return;
    }
    if (!selectedChannelId || !channels.some((c) => c.id === selectedChannelId)) {
      setSelectedChannelId(channels[0].id);
    }
  }, [channels, selectedChannelId]);

  useEffect(() => {
    if (openAddModalOnMount) {
      openAddModal();
      onConsumeOpenAddModal?.();
    }
  }, [openAddModalOnMount]);

  const selectedChannel = useMemo(
    () => channels.find((c) => c.id === selectedChannelId) || null,
    [channels, selectedChannelId]
  );

  const activeScan = selectedChannel ? scansByChannel[selectedChannel.id] || null : null;
  const activeCheckedSteps = selectedChannel
    ? checkedStepsByChannel[selectedChannel.id] || []
    : [];
  const activeAudit = audits[0] || null;

  const openAddModal = () => {
    setFormError('');
    setForm({
      id: null,
      platform: 'instagram',
      handle: '',
      niche: '',
      followers: 0,
      avgViews: 0,
      postsPerWeek: 3,
      engagementRate: 2.5,
      avgWatchRetention: 35,
      replySpeedHours: 4,
      mainIssue: '',
      profileUrl: '',
      bio: '',
      recentContentNotes: '',
    });
    setModalOpen(true);
  };

  const openEditModal = (ch: ChannelProfile) => {
    const ctx = contextByChannel[ch.id] || EMPTY_CONTEXT;
    setFormError('');
    setForm({
      id: ch.id,
      platform: ch.platform,
      handle: ch.handle,
      niche: ch.niche,
      followers: ch.followers,
      avgViews: ch.avgViews,
      postsPerWeek: ch.postsPerWeek,
      engagementRate: ch.engagementRate,
      avgWatchRetention: ch.avgWatchRetention,
      replySpeedHours: ch.replySpeedHours,
      mainIssue: ch.mainIssue,
      profileUrl: ctx.profileUrl,
      bio: ctx.bio,
      recentContentNotes: ctx.recentContentNotes,
    });
    setModalOpen(true);
  };

  const handleSubmitAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanHandle = form.handle.trim();
    if (!cleanHandle) {
      setFormError('Please enter your account handle or channel name.');
      return;
    }
    if (!isSafeHttpUrl(form.profileUrl)) {
      setFormError('Profile URL must start with https:// or http:// (or leave blank).');
      return;
    }

    setFormError('');
    setSavingAccount(true);
    try {
      let targetId = form.id;
      const baseFields = {
        handle: cleanHandle.slice(0, 80),
        niche: form.niche.trim().slice(0, 120),
        followers: Math.max(0, Number(form.followers) || 0),
        avgViews: Math.max(0, Number(form.avgViews) || 0),
        postsPerWeek: Math.max(0, Number(form.postsPerWeek) || 0),
        engagementRate: Math.min(100, Math.max(0, Number(form.engagementRate) || 0)),
        avgWatchRetention: Math.min(100, Math.max(0, Number(form.avgWatchRetention) || 0)),
        replySpeedHours: Math.max(0, Number(form.replySpeedHours) || 0),
        mainIssue: form.mainIssue.trim().slice(0, 400),
        connected: true,
      };

      if (form.id) {
        const existing = channels.find((c) => c.id === form.id);
        if (existing) {
          await onSaveChannel({
            ...existing,
            ...baseFields,
          });
          targetId = existing.id;
        }
      } else {
        const created = await onCreateChannel({
          platform: form.platform,
          ...baseFields,
        });
        targetId = created.id;
      }

      if (targetId) {
        const nextCtx: Record<string, AccountScanContext> = {
          ...contextByChannel,
          [targetId]: {
            profileUrl: form.profileUrl.trim().slice(0, 300),
            bio: form.bio.trim().slice(0, 500),
            recentContentNotes: form.recentContentNotes.trim().slice(0, 600),
          },
        };
        setContextByChannel(nextCtx);
        writeStorageMap(CONTEXT_STORAGE_KEY, nextCtx);
        setSelectedChannelId(targetId);
      }

      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save account details.');
    } finally {
      setSavingAccount(false);
    }
  };

  const handleConfirmDelete = async (channelId: string) => {
    setConfirmDeleteId(null);
    await onDeleteChannel(channelId);

    const nextCtx = { ...contextByChannel };
    delete nextCtx[channelId];
    setContextByChannel(nextCtx);
    writeStorageMap(CONTEXT_STORAGE_KEY, nextCtx);

    const nextScans = { ...scansByChannel };
    delete nextScans[channelId];
    setScansByChannel(nextScans);
    writeStorageMap(SCANS_STORAGE_KEY, nextScans);
  };

  const handleRunDeepScan = async (ch: ChannelProfile) => {
    setSelectedChannelId(ch.id);
    setSubTab('accounts');
    setScanningId(ch.id);
    setError('');
    setSavedAuditNotice('');

    const ctx = contextByChannel[ch.id] || EMPTY_CONTEXT;

    try {
      const res = await fetch(apiUrl('/api/ai/deep-scan'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          account: {
            platform: ch.platform,
            handle: ch.handle,
            profileUrl: ctx.profileUrl,
            niche: ch.niche,
            bio: ctx.bio,
            followers: ch.followers,
            avgViews: ch.avgViews,
            postsPerWeek: ch.postsPerWeek,
            engagementRate: ch.engagementRate,
            avgWatchRetention: ch.avgWatchRetention,
            replySpeedHours: ch.replySpeedHours,
            mainIssue: ch.mainIssue,
            recentContentNotes: ctx.recentContentNotes,
          },
          language,
          useWebSearch,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not complete deep scan.');
      }

      const result: DeepScanResult = {
        channelId: ch.id,
        handle: ch.handle,
        platform: ch.platform,
        scannedAtLabel: new Date().toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        }),
        language,
        usedWebSearch: Boolean(data.usedWebSearch),
        overallHealthLabel: data.overallHealthLabel || 'Needs Immediate Fix',
        accountSummary: String(data.accountSummary || ''),
        keyMetricsAssessment: Array.isArray(data.keyMetricsAssessment)
          ? data.keyMetricsAssessment
          : [],
        problems: Array.isArray(data.problems) ? data.problems : [],
        first30DaysPlan: Array.isArray(data.first30DaysPlan) ? data.first30DaysPlan : [],
        contentIdeas: Array.isArray(data.contentIdeas) ? data.contentIdeas : [],
        sources: Array.isArray(data.sources) ? data.sources : [],
      };

      const nextScans = { ...scansByChannel, [ch.id]: result };
      setScansByChannel(nextScans);
      writeStorageMap(SCANS_STORAGE_KEY, nextScans);

      const nextChecks = { ...checkedStepsByChannel, [ch.id]: [] };
      setCheckedStepsByChannel(nextChecks);
      writeStorageMap(CHECKS_STORAGE_KEY, nextChecks);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Deep scan failed. Please try again.');
    } finally {
      setScanningId(null);
    }
  };

  const toggleDeepScanStep = (channelId: string, stepKey: string) => {
    const current = checkedStepsByChannel[channelId] || [];
    const nextList = current.includes(stepKey)
      ? current.filter((k) => k !== stepKey)
      : [...current, stepKey];
    const nextMap = { ...checkedStepsByChannel, [channelId]: nextList };
    setCheckedStepsByChannel(nextMap);
    writeStorageMap(CHECKS_STORAGE_KEY, nextMap);
  };

  const handleSaveScanToAuditHistory = async (scan: DeepScanResult) => {
    setSavedAuditNotice('');
    try {
      const completed = checkedStepsByChannel[scan.channelId] || [];
      await onSaveAudit({
        primaryGoal: `Deep scan for ${PLATFORM_META[scan.platform].name} (${scan.handle})`,
        language: scan.language,
        overallHealthLabel: scan.overallHealthLabel,
        executiveSummary: scan.accountSummary.slice(0, 1500),
        weeklyScheduleAdvice: scan.first30DaysPlan
          .slice(0, 2)
          .map((w) => `${w.week}: ${w.focus}`)
          .join(' | ')
          .slice(0, 1000),
        problems: scan.problems.slice(0, 8).map((p) => ({
          platform: scan.platform,
          severity: p.severity,
          title: p.title,
          diagnosis: p.whyItHurts,
          fixSteps: p.exactFixSteps.slice(0, 4),
        })),
        contentAngles: scan.contentIdeas.slice(0, 6).map((c) => `${c.title} — "${c.hook}"`),
        completedSteps: completed.slice(0, 30),
        createdAtLabel: scan.scannedAtLabel,
      });
      setSavedAuditNotice('Saved to your cloud audit history.');
      setTimeout(() => setSavedAuditNotice(''), 3500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save to audit history.');
    }
  };

  const handleCopyFixPlan = async (scan: DeepScanResult) => {
    const lines = [
      `ReachPulse Deep Scan Report: ${PLATFORM_META[scan.platform].name} (${scan.handle})`,
      `Status: ${scan.overallHealthLabel}`,
      '',
      scan.accountSummary,
      '',
      'PROBLEMS & EXACT FIXES:',
      ...scan.problems.flatMap((p, idx) => [
        `${idx + 1}. [${p.severity}] ${p.title} (${p.category})`,
        `   Why it hurts: ${p.whyItHurts}`,
        ...p.exactFixSteps.map((s) => `   - ${s}`),
        `   Expected impact: ${p.expectedImpact}`,
        '',
      ]),
      '30-DAY PLAN:',
      ...scan.first30DaysPlan.flatMap((w) => [
        `${w.week}: ${w.focus}`,
        ...w.actions.map((a) => `   - ${a}`),
      ]),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedPlan(true);
      setTimeout(() => setCopiedPlan(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleRunCrossAudit = async () => {
    if (channels.length === 0) {
      setError('Add at least one social media account first.');
      return;
    }
    setAnalyzingCross(true);
    setError('');
    try {
      const res = await fetch(apiUrl('/api/ai/audit'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channels,
          primaryGoal,
          language,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not analyze your channels.');

      await onSaveAudit({
        primaryGoal,
        language,
        overallHealthLabel: data.overallHealthLabel,
        executiveSummary: data.executiveSummary,
        weeklyScheduleAdvice: data.weeklyScheduleAdvice,
        problems: Array.isArray(data.problems) ? data.problems.slice(0, 8) : [],
        contentAngles: Array.isArray(data.contentAngles) ? data.contentAngles.slice(0, 6) : [],
        completedSteps: [],
        createdAtLabel: new Date().toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        }),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cross-platform audit failed.');
    } finally {
      setAnalyzingCross(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4 no-print">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-slate-900">
            Social Media Accounts &amp; Deep Scan
          </h2>
          <p className="text-xs text-slate-500">
            Apne Instagram, Facebook, ya YouTube accounts add karein aur deep scan se exact problems aur step-by-step solutions paayein.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setSubTab('accounts')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === 'accounts'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Account Deep Scans
            </button>
            <button
              type="button"
              onClick={() => setSubTab('cross')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === 'cross'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Cross-Platform Audit
            </button>
          </div>

          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value as 'Hinglish' | 'English' | 'Hindi')}
            className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs cursor-pointer"
          >
            <option value="Hinglish">Hinglish Report</option>
            <option value="Hindi">Hindi Report</option>
            <option value="English">English Report</option>
          </select>

          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Account
          </button>
        </div>
      </div>

      {error && (
        <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3 flex items-center justify-between gap-3">
          <span>{error}</span>
          <button type="button" onClick={() => setError('')} className="cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Accounts Grid */}
      <div className="space-y-3 no-print">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <p className="text-xs font-medium text-slate-600">
            Added Accounts ({channels.length})
          </p>
          <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={useWebSearch}
              onChange={(e) => setUseWebSearch(e.target.checked)}
              className="rounded border-slate-300"
            />
            <Globe className="w-3.5 h-3.5 text-slate-400" />
            Include live public web lookup during Deep Scan
          </label>
        </div>

        {channels.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
            <p className="text-sm font-semibold text-slate-900">No social media accounts added yet</p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Add your Instagram, Facebook, or YouTube account details so Deep Scan can diagnose what is blocking your reach and give you a fix checklist.
            </p>
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-blue-700 rounded-lg cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Your First Account
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {channels.map((ch) => {
              const ctx = contextByChannel[ch.id];
              const isSelected = ch.id === selectedChannelId && subTab === 'accounts';
              const isScanning = scanningId === ch.id;
              const hasScan = Boolean(scansByChannel[ch.id]);

              return (
                <div
                  key={ch.id}
                  onClick={() => {
                    setSelectedChannelId(ch.id);
                    setSubTab('accounts');
                  }}
                  className={`bg-white rounded-xl p-5 space-y-4 transition-colors cursor-pointer border ${
                    isSelected ? 'border-[#2563EB] ring-1 ring-[#2563EB]/20' : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className={`text-xs font-semibold ${PLATFORM_META[ch.platform].color}`}>
                        {PLATFORM_META[ch.platform].name}
                      </p>
                      <h3 className="text-base font-semibold text-slate-900 truncate mt-0.5">
                        {ch.handle}
                      </h3>
                      <p className="text-xs text-slate-500 truncate mt-0.5">
                        {ch.niche || 'General Creator / Brand'}
                      </p>
                    </div>
                    <div
                      className="flex items-center gap-1 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => openEditModal(ch)}
                        className="p-1.5 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-lg cursor-pointer"
                        title="Edit account details"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmDeleteId(confirmDeleteId === ch.id ? null : ch.id)
                        }
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                        title="Remove account"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {confirmDeleteId === ch.id && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="bg-red-50 border border-red-200 rounded-lg px-3 py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="text-red-800 font-medium">Remove this account?</span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="text-slate-600 hover:text-slate-900 cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => handleConfirmDelete(ch.id)}
                          className="font-semibold text-red-700 hover:text-red-900 cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 text-xs">
                    <div>
                      <p className="text-slate-400">Followers</p>
                      <p className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                        {formatCompactNumber(ch.followers)}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400">Avg Views</p>
                      <p className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                        {formatCompactNumber(ch.avgViews)}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400">Eng. Rate</p>
                      <p className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                        {ch.engagementRate}%
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span className="tabular-nums">
                      {ch.postsPerWeek}/wk · {ch.avgWatchRetention}% retention
                    </span>
                    {ctx?.profileUrl && isSafeHttpUrl(ctx.profileUrl) && (
                      <a
                        href={ctx.profileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 text-[#2563EB] hover:underline"
                      >
                        Profile <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>

                  <div
                    className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => handleRunDeepScan(ch)}
                      disabled={Boolean(scanningId)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium text-white bg-[#2563EB] hover:bg-blue-700 rounded-lg disabled:opacity-60 cursor-pointer whitespace-nowrap"
                    >
                      {isScanning ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Radar className="w-3.5 h-3.5" />
                      )}
                      {isScanning ? 'Scanning...' : hasScan ? 'Re-run Deep Scan' : 'Deep Scan Account'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Main Content Area: Selected Account Deep Scan OR Cross-Platform Audit */}
      {subTab === 'accounts' ? (
        selectedChannel ? (
          activeScan ? (
            <div className="space-y-6">
              {/* Executive Deep Scan Header */}
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className={`font-semibold ${PLATFORM_META[activeScan.platform].color}`}>
                        {PLATFORM_META[activeScan.platform].name}
                      </span>
                      <span className="text-slate-300">·</span>
                      <span className="font-medium text-slate-700">{activeScan.handle}</span>
                      <span className="text-slate-300">·</span>
                      <span className="text-slate-500">Scanned {activeScan.scannedAtLabel}</span>
                      {activeScan.usedWebSearch && (
                        <>
                          <span className="text-slate-300">·</span>
                          <span className="text-slate-500">Web benchmarks included</span>
                        </>
                      )}
                    </div>
                    <h3 className="text-xl font-semibold text-slate-900">
                      Deep Scan Diagnosis —{' '}
                      <span
                        className={
                          activeScan.overallHealthLabel === 'Needs Immediate Fix'
                            ? 'text-red-700'
                            : activeScan.overallHealthLabel === 'Solid Foundation'
                            ? 'text-amber-700'
                            : 'text-emerald-700'
                        }
                      >
                        {activeScan.overallHealthLabel}
                      </span>
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 no-print">
                    <button
                      type="button"
                      onClick={() => handleSaveScanToAuditHistory(activeScan)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer whitespace-nowrap"
                    >
                      <Save className="w-3.5 h-3.5" />
                      Save to History
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyFixPlan(activeScan)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer whitespace-nowrap"
                    >
                      {copiedPlan ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedPlan ? 'Copied' : 'Copy Plan'}
                    </button>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer whitespace-nowrap"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Print
                    </button>
                  </div>
                </div>

                {savedAuditNotice && (
                  <p className="text-xs font-medium text-emerald-700">{savedAuditNotice}</p>
                )}

                <p className="text-sm text-slate-700 leading-relaxed">{activeScan.accountSummary}</p>

                {/* Metrics Health Breakdown Table */}
                {activeScan.keyMetricsAssessment.length > 0 && (
                  <div className="pt-4 border-t border-slate-100 overflow-x-auto">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
                      Metric Health Breakdown
                    </h4>
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th className="py-2 pr-4 font-medium">Metric</th>
                          <th className="py-2 pr-4 font-medium">Value</th>
                          <th className="py-2 pr-4 font-medium">Status</th>
                          <th className="py-2 font-medium">Diagnosis</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {activeScan.keyMetricsAssessment.map((row, idx) => (
                          <tr key={idx}>
                            <td className="py-2.5 pr-4 font-medium text-slate-900 whitespace-nowrap">
                              {row.metric}
                            </td>
                            <td className="py-2.5 pr-4 font-mono text-slate-700 tabular-nums whitespace-nowrap">
                              {row.value}
                            </td>
                            <td
                              className={`py-2.5 pr-4 font-semibold whitespace-nowrap ${
                                row.status === 'Weak'
                                  ? 'text-red-700'
                                  : row.status === 'Average'
                                  ? 'text-amber-700'
                                  : 'text-emerald-700'
                              }`}
                            >
                              {row.status}
                            </td>
                            <td className="py-2.5 text-slate-600 leading-relaxed">{row.insight}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Problems & Step-by-Step Solutions */}
              <div className="space-y-3">
                <h3 className="text-base font-semibold text-slate-900 px-1">
                  Identified Problems &amp; How to Fix Them
                </h3>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {activeScan.problems.map((prob, pIdx) => (
                    <div
                      key={pIdx}
                      className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-medium text-slate-500">{prob.category}</span>
                          <span
                            className={`font-semibold ${
                              prob.severity === 'High Impact'
                                ? 'text-red-700'
                                : prob.severity === 'Medium'
                                ? 'text-amber-700'
                                : 'text-emerald-700'
                            }`}
                          >
                            {prob.severity}
                          </span>
                        </div>

                        <h4 className="text-base font-semibold text-slate-900">{prob.title}</h4>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          <span className="font-semibold text-slate-800">Why it hurts reach: </span>
                          {prob.whyItHurts}
                        </p>

                        <div className="pt-3 border-t border-slate-100 space-y-2">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                            Exact Fix Steps
                          </p>
                          {prob.exactFixSteps.map((step, sIdx) => {
                            const key = `${pIdx}-${sIdx}`;
                            const done = activeCheckedSteps.includes(key);
                            return (
                              <button
                                key={key}
                                type="button"
                                onClick={() => toggleDeepScanStep(activeScan.channelId, key)}
                                className="w-full text-left flex items-start gap-2.5 text-xs text-slate-700 hover:text-slate-900 cursor-pointer"
                              >
                                {done ? (
                                  <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                                ) : (
                                  <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                                )}
                                <span className={done ? 'line-through text-slate-400' : ''}>
                                  {step}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <p className="text-xs text-slate-600 pt-3 border-t border-slate-100">
                        <span className="font-semibold text-slate-900">Expected Impact: </span>
                        {prob.expectedImpact}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* 30-Day Roadmap & Content Ideas */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <h3 className="text-base font-semibold text-slate-900">30-Day Fix Roadmap</h3>
                  <div className="divide-y divide-slate-100">
                    {activeScan.first30DaysPlan.map((wk, idx) => (
                      <div key={idx} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-[#2563EB]">{wk.week}</span>
                          <span className="font-medium text-slate-900">{wk.focus}</span>
                        </div>
                        <ul className="space-y-1 text-xs text-slate-600 list-disc pl-4">
                          {wk.actions.map((act, aIdx) => (
                            <li key={aIdx}>{act}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <h3 className="text-base font-semibold text-slate-900">
                    High-Reach Content Ideas for {activeScan.handle}
                  </h3>
                  <div className="divide-y divide-slate-100">
                    {activeScan.contentIdeas.map((idea, idx) => (
                      <div key={idx} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-slate-900">{idea.title}</span>
                          <span className="text-slate-500 whitespace-nowrap">{idea.format}</span>
                        </div>
                        <p className="text-xs text-slate-800 italic">“{idea.hook}”</p>
                        <p className="text-xs text-slate-500">{idea.whyItWorks}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Grounded Web Sources */}
              {activeScan.sources.length > 0 && (
                <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2.5">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Public Web Sources Referenced
                  </h4>
                  <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs">
                    {activeScan.sources.map((src, idx) => (
                      <a
                        key={idx}
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#2563EB] hover:underline max-w-xs truncate"
                      >
                        <span className="truncate">{src.title || src.url}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3">
              <p className="text-sm font-semibold text-slate-900">
                Ready to deep scan {PLATFORM_META[selectedChannel.platform].name} · {selectedChannel.handle}
              </p>
              <p className="text-xs text-slate-500 max-w-lg mx-auto leading-relaxed">
                Deep Scan analyzes the account metrics, niche, bio, and recent content notes you entered — plus current public platform benchmarks when web lookup is enabled — to pinpoint exact reach problems and step-by-step fixes.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => openEditModal(selectedChannel)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  Edit Account Details
                </button>
                <button
                  type="button"
                  onClick={() => handleRunDeepScan(selectedChannel)}
                  disabled={Boolean(scanningId)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-blue-700 rounded-lg cursor-pointer disabled:opacity-60"
                >
                  {scanningId === selectedChannel.id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Radar className="w-3.5 h-3.5" />
                  )}
                  {scanningId === selectedChannel.id ? 'Scanning Account...' : 'Start Deep Scan'}
                </button>
              </div>
            </div>
          )
        ) : null
      ) : (
        /* Cross-Platform Combined Audit */
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Combined Cross-Platform Audit
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Compare all {channels.length} added accounts together and find your highest-leverage growth fixes
                </p>
              </div>
              <button
                type="button"
                onClick={handleRunCrossAudit}
                disabled={analyzingCross || channels.length === 0}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-blue-700 rounded-lg cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                {analyzingCross ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                {analyzingCross ? 'Analyzing Channels...' : 'Analyze All Accounts'}
              </button>
            </div>

            <label className="block space-y-1.5 text-xs">
              <span className="font-medium text-slate-700">Your Primary Growth Goal</span>
              <input
                type="text"
                value={primaryGoal}
                onChange={(e) => setPrimaryGoal(e.target.value)}
                className="w-full border border-slate-200 rounded-lg px-3.5 py-2 text-sm focus:outline-none focus:border-[#2563EB]"
              />
            </label>
          </div>

          {activeAudit ? (
            <div className="space-y-6">
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-amber-700">
                      Status: {activeAudit.overallHealthLabel}
                    </p>
                    <h3 className="text-lg font-semibold text-slate-900">Executive Diagnosis</h3>
                  </div>
                  {activeAudit.createdAtLabel && (
                    <span className="text-xs text-slate-500">{activeAudit.createdAtLabel}</span>
                  )}
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {activeAudit.executiveSummary}
                </p>
                <p className="text-xs text-slate-600 pt-3 border-t border-slate-100">
                  <span className="font-semibold text-slate-800">Recommended Cadence: </span>
                  {activeAudit.weeklyScheduleAdvice}
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {activeAudit.problems.map((prob, pIdx) => (
                  <div key={pIdx} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span
                        className={`font-semibold ${
                          prob.platform === 'all'
                            ? 'text-slate-700'
                            : PLATFORM_META[prob.platform].color
                        }`}
                      >
                        {prob.platform === 'all'
                          ? 'Cross-Platform'
                          : PLATFORM_META[prob.platform].name}
                      </span>
                      <span
                        className={`font-medium ${
                          prob.severity === 'High Impact'
                            ? 'text-red-700'
                            : prob.severity === 'Medium'
                            ? 'text-amber-700'
                            : 'text-emerald-700'
                        }`}
                      >
                        {prob.severity}
                      </span>
                    </div>
                    <h4 className="text-base font-semibold text-slate-900">{prob.title}</h4>
                    <p className="text-xs text-slate-600 leading-relaxed">{prob.diagnosis}</p>
                    <div className="pt-2 border-t border-slate-100 space-y-2">
                      {prob.fixSteps.map((step, sIdx) => {
                        const stepKey = `${pIdx}-${sIdx}`;
                        const done = activeAudit.completedSteps.includes(stepKey);
                        return (
                          <button
                            key={stepKey}
                            type="button"
                            onClick={() => onToggleAuditStep(activeAudit.id, stepKey)}
                            className="w-full text-left flex items-start gap-2.5 text-xs text-slate-700 hover:text-slate-900 cursor-pointer"
                          >
                            {done ? (
                              <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                            ) : (
                              <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                            )}
                            <span className={done ? 'line-through text-slate-400' : ''}>{step}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-2">
              <p className="text-sm font-medium text-slate-900">No saved audit reports yet</p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Run an individual Account Deep Scan and click Save to History, or click Analyze All Accounts above.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Add / Edit Social Media Account Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4 no-print"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  {form.id ? 'Edit Social Media Account' : 'Add Social Media Account'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  No password needed — enter your handle, public URL, and stats for Deep Scan diagnosis.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitAccount} className="p-6 space-y-5">
              {formError && (
                <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
                  {formError}
                </div>
              )}

              {/* Platform Selection */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700 block">Platform</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['instagram', 'facebook', 'youtube'] as Platform[]).map((plt) => {
                    const selected = form.platform === plt;
                    return (
                      <button
                        key={plt}
                        type="button"
                        disabled={Boolean(form.id)}
                        onClick={() => setForm((prev) => ({ ...prev, platform: plt }))}
                        className={`py-2.5 px-3 rounded-lg text-xs font-semibold border transition-colors ${
                          selected
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                        } ${form.id ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
                      >
                        {PLATFORM_META[plt].name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Core Profile Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <label className="space-y-1.5">
                  <span className="font-medium text-slate-700">Handle / Channel Name *</span>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    placeholder="@yourhandle"
                    value={form.handle}
                    onChange={(e) => setForm((prev) => ({ ...prev, handle: e.target.value }))}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#2563EB]"
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="font-medium text-slate-700">Niche / Category</span>
                  <input
                    type="text"
                    maxLength={120}
                    placeholder="e.g. Tech Reviews, Fitness, Education"
                    value={form.niche}
                    onChange={(e) => setForm((prev) => ({ ...prev, niche: e.target.value }))}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#2563EB]"
                  />
                </label>
              </div>

              {/* Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="text-slate-600 font-medium">Followers / Subscribers</span>
                  <input
                    type="number"
                    min={0}
                    value={form.followers}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, followers: Math.max(0, Number(e.target.value) || 0) }))
                    }
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono tabular-nums focus:outline-none focus:border-[#2563EB]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-600 font-medium">Avg Views / Post</span>
                  <input
                    type="number"
                    min={0}
                    value={form.avgViews}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, avgViews: Math.max(0, Number(e.target.value) || 0) }))
                    }
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono tabular-nums focus:outline-none focus:border-[#2563EB]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-600 font-medium">Posts / Week</span>
                  <input
                    type="number"
                    min={0}
                    value={form.postsPerWeek}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        postsPerWeek: Math.max(0, Number(e.target.value) || 0),
                      }))
                    }
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono tabular-nums focus:outline-none focus:border-[#2563EB]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-600 font-medium">Engagement Rate %</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step="0.1"
                    value={form.engagementRate}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        engagementRate: Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                      }))
                    }
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono tabular-nums focus:outline-none focus:border-[#2563EB]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-600 font-medium">Avg Watch Retention %</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={form.avgWatchRetention}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        avgWatchRetention: Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                      }))
                    }
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono tabular-nums focus:outline-none focus:border-[#2563EB]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-600 font-medium">Reply Delay (hrs)</span>
                  <input
                    type="number"
                    min={0}
                    value={form.replySpeedHours}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        replySpeedHours: Math.max(0, Number(e.target.value) || 0),
                      }))
                    }
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono tabular-nums focus:outline-none focus:border-[#2563EB]"
                  />
                </label>
              </div>

              <label className="block space-y-1.5 text-xs">
                <span className="font-medium text-slate-700">Main Problem You Notice</span>
                <textarea
                  rows={2}
                  maxLength={400}
                  placeholder="e.g. Views stuck at 500, low comments, followers not converting..."
                  value={form.mainIssue}
                  onChange={(e) => setForm((prev) => ({ ...prev, mainIssue: e.target.value }))}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#2563EB]"
                />
              </label>

              {/* Optional Deep Scan Context */}
              <div className="pt-4 border-t border-slate-100 space-y-3 text-xs">
                <p className="font-semibold text-slate-800">
                  Optional Deep Scan Context (saved on this device)
                </p>
                <label className="block space-y-1">
                  <span className="text-slate-600 font-medium">Public Profile / Channel URL</span>
                  <input
                    type="url"
                    maxLength={300}
                    placeholder="https://instagram.com/yourhandle or https://youtube.com/@yourchannel"
                    value={form.profileUrl}
                    onChange={(e) => setForm((prev) => ({ ...prev, profileUrl: e.target.value }))}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#2563EB]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-slate-600 font-medium">Bio / About Text</span>
                  <textarea
                    rows={2}
                    maxLength={500}
                    placeholder="Paste your current bio or channel description for positioning review"
                    value={form.bio}
                    onChange={(e) => setForm((prev) => ({ ...prev, bio: e.target.value }))}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#2563EB]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-slate-600 font-medium">Recent Posts / Video Notes</span>
                  <textarea
                    rows={2}
                    maxLength={600}
                    placeholder="Topics, typical video length, posting times, or what happened on your last 5 posts"
                    value={form.recentContentNotes}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, recentContentNotes: e.target.value }))
                    }
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#2563EB]"
                  />
                </label>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingAccount}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg disabled:opacity-60 cursor-pointer"
                >
                  {savingAccount && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {form.id ? 'Save Account Changes' : 'Add Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
