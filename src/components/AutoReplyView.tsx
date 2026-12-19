import React, { useState } from 'react';
import { Check, Copy, Loader2, Plus, Sparkles, Trash2 } from 'lucide-react';
import {
  AiReplyResponse,
  AutoReplyRule,
  Platform,
  ReplyMode,
} from '../types/studio';
import { SAMPLE_COMMENTS } from '../lib/sampleData';
import { apiUrl } from '../lib/api';
import { PLATFORM_META } from './PlatformMark';

interface AutoReplyViewProps {
  rules: AutoReplyRule[];
  onCreateRule: (rule: Omit<AutoReplyRule, 'id' | 'ownerId'>) => Promise<void>;
  onUpdateRule: (ruleId: string, patch: Partial<AutoReplyRule>) => Promise<void>;
  onDeleteRule: (ruleId: string) => Promise<void>;
}

const MODES: ReplyMode[] = ['Instant Reply', 'DM Prompt', 'Pin & Reply', 'Hold for Review'];

export function AutoReplyView({
  rules,
  onCreateRule,
  onUpdateRule,
  onDeleteRule,
}: AutoReplyViewProps) {
  const [name, setName] = useState('');
  const [platform, setPlatform] = useState<Platform | 'all'>('all');
  const [keywordsText, setKeywordsText] = useState('');
  const [replyTemplate, setReplyTemplate] = useState('');
  const [mode, setMode] = useState<ReplyMode>('Instant Reply');
  const [savingRule, setSavingRule] = useState(false);

  // AI Smart Reply Tester
  const [commentInput, setCommentInput] = useState(SAMPLE_COMMENTS[0].text);
  const [commentContext, setCommentContext] = useState(SAMPLE_COMMENTS[0].postTitle);
  const [commentPlatform, setCommentPlatform] = useState<Platform>('instagram');
  const [replyTone, setReplyTone] = useState('Warm & Engaging');
  const [replyLang, setReplyLang] = useState<'Hinglish' | 'English' | 'Hindi'>('Hinglish');
  const [aiReplies, setAiReplies] = useState<AiReplyResponse | null>(null);
  const [loadingReply, setLoadingReply] = useState(false);
  const [error, setError] = useState('');
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const handleAddRule = async (e: React.FormEvent) => {
    e.preventDefault();
    const keywords = keywordsText
      .split(',')
      .map((k) => k.trim().toLowerCase())
      .filter(Boolean)
      .slice(0, 10);

    if (!name.trim() || !replyTemplate.trim() || keywords.length === 0) {
      setError('Rule name, keywords, aur reply message sab fill karein.');
      return;
    }

    setSavingRule(true);
    setError('');
    try {
      await onCreateRule({
        name: name.trim().slice(0, 120),
        platform,
        keywords,
        replyTemplate: replyTemplate.trim().slice(0, 1000),
        mode,
        active: true,
        triggerCount: 0,
      });
      setName('');
      setKeywordsText('');
      setReplyTemplate('');
    } finally {
      setSavingRule(false);
    }
  };

  const findMatchingRule = (text: string, p: Platform) => {
    const lower = text.toLowerCase();
    return rules.find(
      (r) =>
        r.active &&
        (r.platform === 'all' || r.platform === p) &&
        r.keywords.some((kw) => lower.includes(kw.toLowerCase()))
    );
  };

  const handleGenerateReplies = async () => {
    if (commentInput.trim().length < 2) {
      setError('Please paste a comment first.');
      return;
    }
    setLoadingReply(true);
    setError('');
    try {
      const res = await fetch(apiUrl('/api/ai/reply'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          comment: commentInput,
          postContext: commentContext,
          platform: commentPlatform,
          tone: replyTone,
          language: replyLang,
        }),
      });
      const data = (await res.json()) as AiReplyResponse & { error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not generate replies.');
      setAiReplies(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate AI replies.');
    } finally {
      setLoadingReply(false);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-5 gap-6 items-start">
      {/* Left 3 cols: Auto-Reply Rules + Live Inbox Matcher */}
      <div className="xl:col-span-3 space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Comment Auto-Reply Rules</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Fast replies lift engagement velocity across Instagram, Facebook, and YouTube comments
            </p>
          </div>

          <div className="divide-y divide-slate-100">
            {rules.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">No auto-reply rules added yet.</p>
            ) : (
              rules.map((rule) => (
                <div key={rule.id} className="py-4 first:pt-1 last:pb-1 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{rule.name}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {rule.platform === 'all' ? 'All Platforms' : PLATFORM_META[rule.platform].name}
                        <span aria-hidden="true"> · </span>
                        {rule.mode}
                        <span aria-hidden="true"> · </span>
                        <span className="font-mono tabular-nums">{rule.triggerCount} matches</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onUpdateRule(rule.id, { active: !rule.active })}
                        className={`px-3 py-1 text-xs font-medium rounded-md border cursor-pointer ${
                          rule.active
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-slate-50 text-slate-500 border-slate-200'
                        }`}
                      >
                        {rule.active ? 'Active' : 'Paused'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteRule(rule.id)}
                        className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                        aria-label={`Delete ${rule.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-slate-700 bg-slate-50 rounded-lg px-3 py-2 border border-slate-100">
                    {rule.replyTemplate}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Triggers: <span className="font-mono text-slate-700">{rule.keywords.join(', ')}</span>
                  </p>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Create New Rule Form */}
        <form
          onSubmit={handleAddRule}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <h3 className="text-base font-semibold text-slate-900">Add New Automation Rule</h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1 text-xs">
              <span className="font-medium text-slate-700">Rule Name</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Send Free Guide Link"
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#2563EB]"
              />
            </label>

            <label className="space-y-1 text-xs">
              <span className="font-medium text-slate-700">Platform Scope</span>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value as Platform | 'all')}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm cursor-pointer"
              >
                <option value="all">All Platforms (IG, FB, YT)</option>
                <option value="instagram">Instagram only</option>
                <option value="facebook">Facebook only</option>
                <option value="youtube">YouTube only</option>
              </select>
            </label>

            <label className="space-y-1 text-xs">
              <span className="font-medium text-slate-700">Trigger Keywords (comma separated)</span>
              <input
                type="text"
                value={keywordsText}
                onChange={(e) => setKeywordsText(e.target.value)}
                placeholder="link, guide, pdf, send, price"
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#2563EB]"
              />
            </label>

            <label className="space-y-1 text-xs">
              <span className="font-medium text-slate-700">Action Mode</span>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as ReplyMode)}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm cursor-pointer"
              >
                {MODES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-xs sm:col-span-2">
              <span className="font-medium text-slate-700">Auto-Reply Template</span>
              <textarea
                rows={3}
                value={replyTemplate}
                onChange={(e) => setReplyTemplate(e.target.value)}
                placeholder="Hi! Resource link maine aapko bhej diya hai — please DM check karein."
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#2563EB]"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={savingRule}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer disabled:opacity-60"
          >
            <Plus className="w-3.5 h-3.5" />
            {savingRule ? 'Saving...' : 'Save Auto-Reply Rule'}
          </button>
        </form>
      </div>

      {/* Right 2 cols: AI Smart Reply Assistant + Sample Comment Match Queue */}
      <div className="xl:col-span-2 space-y-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">AI Smart Reply Studio</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Draft natural replies for tough questions or high-intent leads
            </p>
          </div>

          {error && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="grid grid-cols-2 gap-2">
            <select
              value={commentPlatform}
              onChange={(e) => setCommentPlatform(e.target.value as Platform)}
              className="bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-xs cursor-pointer"
            >
              <option value="instagram">Instagram</option>
              <option value="facebook">Facebook</option>
              <option value="youtube">YouTube</option>
            </select>
            <select
              value={replyLang}
              onChange={(e) => setReplyLang(e.target.value as 'Hinglish' | 'English' | 'Hindi')}
              className="bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-xs cursor-pointer"
            >
              <option value="Hinglish">Hinglish</option>
              <option value="Hindi">Hindi</option>
              <option value="English">English</option>
            </select>
          </div>

          <input
            type="text"
            value={commentContext}
            onChange={(e) => setCommentContext(e.target.value)}
            placeholder="Post context (optional)"
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#2563EB]"
          />

          <textarea
            rows={3}
            value={commentInput}
            onChange={(e) => setCommentInput(e.target.value)}
            placeholder="Paste viewer comment here..."
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#2563EB]"
          />

          <button
            type="button"
            onClick={handleGenerateReplies}
            disabled={loadingReply}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-medium text-white bg-[#2563EB] hover:bg-blue-700 rounded-lg cursor-pointer disabled:opacity-60"
          >
            {loadingReply ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            {loadingReply ? 'Drafting Smart Replies...' : 'Generate 3 AI Reply Options'}
          </button>

          {aiReplies && (
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <p className="text-xs text-slate-600">
                Detected intent: <span className="font-semibold text-slate-900">{aiReplies.sentiment}</span>
              </p>
              {aiReplies.replies.map((r, i) => (
                <div key={i} className="bg-slate-50 border border-slate-100 rounded-lg p-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-slate-800">{r.label}</span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(r.text).catch(() => {});
                        setCopiedIdx(i);
                        setTimeout(() => setCopiedIdx(null), 2000);
                      }}
                      className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-900 cursor-pointer"
                    >
                      {copiedIdx === i ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      {copiedIdx === i ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">{r.text}</p>
                </div>
              ))}
              <button
                type="button"
                onClick={() => {
                  setKeywordsText(aiReplies.suggestedKeywords.join(', '));
                  setReplyTemplate(aiReplies.replies[0]?.text || '');
                  setReplyTone('Warm & Engaging');
                }}
                className="text-xs font-medium text-[#2563EB] hover:text-blue-700 cursor-pointer"
              >
                Use top reply &amp; keywords in rule builder →
              </button>
            </div>
          )}
        </div>

        {/* Sample Comment Matcher Inbox */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">Live Rule Match Test Queue</h3>
          <div className="divide-y divide-slate-100">
            {SAMPLE_COMMENTS.map((c) => {
              const matched = findMatchingRule(c.text, c.platform);
              return (
                <div key={c.id} className="py-3 first:pt-1 last:pb-1 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className={`font-semibold ${PLATFORM_META[c.platform].color}`}>
                      {PLATFORM_META[c.platform].name} · {c.author}
                    </span>
                    <span className="text-slate-400">{c.timeAgo}</span>
                  </div>
                  <p className="text-xs text-slate-800">{c.text}</p>
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <span
                      className={`text-[11px] font-medium ${
                        matched ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {matched ? `Matches: ${matched.name}` : 'No keyword rule matched'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setCommentInput(c.text);
                        setCommentContext(c.postTitle);
                        setCommentPlatform(c.platform);
                      }}
                      className="text-[11px] font-medium text-[#2563EB] hover:underline cursor-pointer"
                    >
                      Draft Reply
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
