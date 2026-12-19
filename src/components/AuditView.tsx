import React, { useState } from 'react';
import { CheckSquare, Loader2, Sparkles, Square } from 'lucide-react';
import { ChannelAudit, ChannelProfile } from '../types/studio';
import { apiUrl } from '../lib/api';
import { PLATFORM_META } from './PlatformMark';

interface AuditViewProps {
  channels: ChannelProfile[];
  audits: ChannelAudit[];
  onSaveChannel: (channel: ChannelProfile) => Promise<void>;
  onSaveAudit: (audit: Omit<ChannelAudit, 'id' | 'ownerId'>) => Promise<void>;
  onToggleAuditStep: (auditId: string, stepKey: string) => Promise<void>;
}

export function AuditView({
  channels,
  audits,
  onSaveChannel,
  onSaveAudit,
  onToggleAuditStep,
}: AuditViewProps) {
  const [draftChannels, setDraftChannels] = useState<ChannelProfile[]>(channels);
  const [primaryGoal, setPrimaryGoal] = useState(
    'Increase organic reach, watch retention, and cross-platform followers'
  );
  const [language, setLanguage] = useState<'Hinglish' | 'English' | 'Hindi'>('Hinglish');
  const [analyzing, setAnalyzing] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState('');

  React.useEffect(() => {
    setDraftChannels(channels);
  }, [channels]);

  const activeAudit = audits[0] || null;

  const updateField = (id: string, field: keyof ChannelProfile, value: string | number) => {
    setDraftChannels((prev) =>
      prev.map((ch) => (ch.id === id ? { ...ch, [field]: value } : ch))
    );
  };

  const handleSaveProfile = async (ch: ChannelProfile) => {
    setSavingId(ch.id);
    try {
      await onSaveChannel(ch);
    } finally {
      setSavingId(null);
    }
  };

  const handleRunAudit = async () => {
    setAnalyzing(true);
    setError('');
    try {
      const res = await fetch(apiUrl('/api/ai/audit'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channels: draftChannels,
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
      setError(err instanceof Error ? err.message : 'Channel audit failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Editable Channel Inputs */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Channel Problem Analyzer &amp; Growth Audit
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Apne real Instagram, Facebook, aur YouTube numbers enter karein — AI exact problem aur improvement plan batayega
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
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
              onClick={handleRunAudit}
              disabled={analyzing}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-blue-700 rounded-lg cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {analyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              {analyzing ? 'Analyzing Channels...' : 'Analyze Problems & Suggest Fixes'}
            </button>
          </div>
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

        {error && (
          <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {draftChannels.map((ch) => (
            <div key={ch.id} className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50/40">
              <div className="flex items-center justify-between">
                <span className={`text-sm font-semibold ${PLATFORM_META[ch.platform].color}`}>
                  {PLATFORM_META[ch.platform].name}
                </span>
                <button
                  type="button"
                  onClick={() => handleSaveProfile(ch)}
                  disabled={savingId === ch.id}
                  className="text-xs font-medium text-slate-700 hover:text-slate-900 cursor-pointer"
                >
                  {savingId === ch.id ? 'Saving...' : 'Save Stats'}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <label className="col-span-2 space-y-1">
                  <span className="text-slate-500">Handle / Page</span>
                  <input
                    type="text"
                    value={ch.handle}
                    onChange={(e) => updateField(ch.id, 'handle', e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-500">Followers</span>
                  <input
                    type="number"
                    min={0}
                    value={ch.followers}
                    onChange={(e) => updateField(ch.id, 'followers', Number(e.target.value) || 0)}
                    className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-mono tabular-nums"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-500">Avg Views</span>
                  <input
                    type="number"
                    min={0}
                    value={ch.avgViews}
                    onChange={(e) => updateField(ch.id, 'avgViews', Number(e.target.value) || 0)}
                    className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-mono tabular-nums"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-500">Posts / Week</span>
                  <input
                    type="number"
                    min={0}
                    value={ch.postsPerWeek}
                    onChange={(e) => updateField(ch.id, 'postsPerWeek', Number(e.target.value) || 0)}
                    className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-mono tabular-nums"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-500">Eng. Rate %</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step="0.1"
                    value={ch.engagementRate}
                    onChange={(e) =>
                      updateField(ch.id, 'engagementRate', Math.min(100, Number(e.target.value) || 0))
                    }
                    className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-mono tabular-nums"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-500">Retention %</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={ch.avgWatchRetention}
                    onChange={(e) =>
                      updateField(ch.id, 'avgWatchRetention', Math.min(100, Number(e.target.value) || 0))
                    }
                    className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-mono tabular-nums"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-500">Reply Delay (hrs)</span>
                  <input
                    type="number"
                    min={0}
                    value={ch.replySpeedHours}
                    onChange={(e) => updateField(ch.id, 'replySpeedHours', Number(e.target.value) || 0)}
                    className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-mono tabular-nums"
                  />
                </label>
                <label className="col-span-2 space-y-1">
                  <span className="text-slate-500">Problem You Notice</span>
                  <textarea
                    rows={2}
                    value={ch.mainIssue}
                    onChange={(e) => updateField(ch.id, 'mainIssue', e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs"
                  />
                </label>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Audit Diagnosis Output */}
      {activeAudit ? (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-amber-700">
                  Channel Status: {activeAudit.overallHealthLabel}
                </p>
                <h3 className="text-lg font-semibold text-slate-900">Executive Diagnosis</h3>
              </div>
              {activeAudit.createdAtLabel && (
                <span className="text-xs text-slate-500">{activeAudit.createdAtLabel}</span>
              )}
            </div>
            <p className="text-sm text-slate-700 leading-relaxed">{activeAudit.executiveSummary}</p>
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
                      prob.platform === 'all' ? 'text-slate-700' : PLATFORM_META[prob.platform].color
                    }`}
                  >
                    {prob.platform === 'all' ? 'Cross-Platform' : PLATFORM_META[prob.platform].name}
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

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <h3 className="text-base font-semibold text-slate-900">
              High-Reach Content Angles to Test Next Week
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {activeAudit.contentAngles.map((angle, i) => (
                <div key={i} className="bg-slate-50 border border-slate-100 rounded-lg p-4 text-sm text-slate-800">
                  <span className="text-xs font-mono text-slate-400 block mb-1">0{i + 1}</span>
                  {angle}
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-2">
          <p className="text-sm font-medium text-slate-900">Ready to diagnose your channels</p>
          <p className="text-xs text-slate-500 max-w-lg mx-auto">
            Update your Instagram, Facebook, and YouTube metrics above and click{' '}
            <span className="font-medium text-slate-700">Analyze Problems &amp; Suggest Fixes</span> to get a
            concrete audit report and step-by-step improvement checklist.
          </p>
        </div>
      )}
    </div>
  );
}
