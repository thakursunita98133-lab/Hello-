import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, CalendarClock, Sparkles, TrendingUp } from 'lucide-react';
import {
  AutoReplyRule,
  ChannelAudit,
  ChannelProfile,
  Platform,
  ScheduledPost,
  WorkspaceTab,
} from '../types/studio';
import {
  calcEngagementRate,
  computeBestPeakSlots,
  formatCompactNumber,
  formatSlotLabel,
} from '../lib/peakTiming';
import { WEEKLY_TREND_DATA } from '../lib/sampleData';
import { PLATFORM_META, PlatformTextList, ThumbnailFrame } from './PlatformMark';

interface OverviewViewProps {
  posts: ScheduledPost[];
  channels: ChannelProfile[];
  rules: AutoReplyRule[];
  latestAudit: ChannelAudit | null;
  onNavigate: (tab: WorkspaceTab) => void;
  onOpenAddAccount: () => void;
  onScheduleAtSlot: (scheduledAt: string, reason: string, platforms: Platform[]) => void;
  onSelectPost: (post: ScheduledPost) => void;
}

export function OverviewView({
  posts,
  channels,
  rules,
  latestAudit,
  onNavigate,
  onOpenAddAccount,
  onScheduleAtSlot,
  onSelectPost,
}: OverviewViewProps) {
  const [range, setRange] = useState<'7d' | '14d' | '30d'>('7d');

  const stats = useMemo(() => {
    const published = posts.filter((p) => p.status === 'published');
    const scheduled = posts.filter((p) => p.status === 'scheduled');
    const totalReach = published.reduce((sum, p) => sum + p.reach, 0);
    const totalFollowers = channels.reduce((sum, c) => sum + c.followers, 0);
    const avgEng =
      published.length > 0
        ? published.reduce((sum, p) => sum + calcEngagementRate(p), 0) / published.length
        : channels.length > 0
        ? channels.reduce((sum, c) => sum + c.engagementRate, 0) / channels.length
        : 0;
    const activeRules = rules.filter((r) => r.active).length;
    const totalTriggers = rules.reduce((sum, r) => sum + r.triggerCount, 0);

    return {
      totalReach,
      totalFollowers,
      avgEng: Number(avgEng.toFixed(2)),
      scheduledCount: scheduled.length,
      activeRules,
      totalTriggers,
    };
  }, [posts, channels, rules]);

  const chartData = useMemo(() => {
    const mult = range === '7d' ? 1 : range === '14d' ? 1.85 : 3.6;
    return WEEKLY_TREND_DATA.map((row) => ({
      day: row.day,
      instagram: Math.round(row.instagram * mult),
      facebook: Math.round(row.facebook * mult),
      youtube: Math.round(row.youtube * mult),
    }));
  }, [range]);

  const bestWindows = useMemo(
    () => computeBestPeakSlots(['instagram', 'facebook', 'youtube'], posts).slice(0, 3),
    [posts]
  );

  const upcomingPosts = useMemo(
    () =>
      posts
        .filter((p) => p.status !== 'published')
        .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt))
        .slice(0, 4),
    [posts]
  );

  return (
    <div className="space-y-6">
      {/* 4-column KPI strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Tracked Reach (Published Posts)</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums font-mono">
            {formatCompactNumber(stats.totalReach)}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {formatCompactNumber(stats.totalFollowers)} combined followers
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Average Engagement Rate</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums font-mono">
            {stats.avgEng.toFixed(2)}%
          </p>
          <p className="mt-1 text-xs text-emerald-700 font-medium inline-flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" />
            Across IG, FB &amp; YouTube
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Queued on Peak Windows</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums font-mono">
            {stats.scheduledCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {posts.filter((p) => p.status === 'draft').length} drafts ready to optimize
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Auto-Reply Automations</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums font-mono">
            {stats.activeRules} active
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {stats.totalTriggers} comment matches logged
          </p>
        </div>
      </div>

      {/* Main split: Reach trend chart + Best upcoming peak windows */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Cross-Platform Reach Velocity</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Daily impression momentum comparing Instagram, Facebook, and YouTube
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['7d', '14d', '30d'] as const).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setRange(key)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    range === key
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {key === '7d' ? '7 Days' : key === '14d' ? '14 Days' : '30 Days'}
                </button>
              ))}
            </div>
          </div>

          <div className="h-[270px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 12, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => formatCompactNumber(Number(v))}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #E2E8F0',
                    boxShadow: '0 4px 12px rgba(15, 23, 42, 0.06)',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="instagram"
                  name="Instagram"
                  stroke={PLATFORM_META.instagram.stroke}
                  fill={PLATFORM_META.instagram.stroke}
                  fillOpacity={0.08}
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="youtube"
                  name="YouTube"
                  stroke={PLATFORM_META.youtube.stroke}
                  fill={PLATFORM_META.youtube.stroke}
                  fillOpacity={0.07}
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="facebook"
                  name="Facebook"
                  stroke={PLATFORM_META.facebook.stroke}
                  fill={PLATFORM_META.facebook.stroke}
                  fillOpacity={0.07}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap items-center gap-5 pt-3 border-t border-slate-100 mt-3 text-xs text-slate-600">
            <span className="inline-flex items-center gap-2">
              <span className="w-2.5 h-0.5 bg-[#C13584] inline-block" />
              Instagram
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-2.5 h-0.5 bg-[#DC2626] inline-block" />
              YouTube
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-2.5 h-0.5 bg-[#1877F2] inline-block" />
              Facebook
            </span>
          </div>
        </div>

        {/* Peak Timing Windows */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
          <div className="flex items-start justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Next Best Time Slots</h2>
              <p className="text-xs text-slate-500 mt-0.5">Highest combined audience activity</p>
            </div>
            <CalendarClock className="w-4 h-4 text-slate-400 shrink-0 mt-1" />
          </div>

          <div className="divide-y divide-slate-100 flex-1">
            {bestWindows.map((slot) => (
              <div key={slot.scheduledAt} className="py-3.5 first:pt-1 last:pb-1 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-slate-900 tabular-nums">{slot.label}</span>
                  <span className="text-xs font-mono font-semibold text-[#2563EB] tabular-nums">
                    {slot.score}/100
                  </span>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">{slot.reason}</p>
                <button
                  type="button"
                  onClick={() =>
                    onScheduleAtSlot(slot.scheduledAt, slot.reason, ['instagram', 'facebook', 'youtube'])
                  }
                  className="self-start text-xs font-medium text-slate-900 hover:text-[#2563EB] transition-colors cursor-pointer"
                >
                  Schedule post in this slot →
                </button>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onNavigate('calendar')}
            className="mt-4 w-full py-2 px-4 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            Open Full Content Calendar
          </button>
        </div>
      </div>

      {/* Bottom split: Upcoming Queue + Channel Audit Spotlight */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Upcoming Publishing Queue</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Ready-to-post captions &amp; optimal windows across all three platforms
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('compose')}
              className="text-xs font-medium text-[#2563EB] hover:text-blue-700 whitespace-nowrap shrink-0 cursor-pointer"
            >
              + New Post
            </button>
          </div>

          {upcomingPosts.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-sm text-slate-600">No upcoming drafts or scheduled posts yet.</p>
              <button
                type="button"
                onClick={() => onNavigate('compose')}
                className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer"
              >
                Create Your First Post
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {upcomingPosts.map((post) => (
                <button
                  key={post.id}
                  type="button"
                  onClick={() => onSelectPost(post)}
                  className="w-full py-3.5 first:pt-1 last:pb-1 flex items-center gap-4 text-left hover:bg-slate-50/80 -mx-2 px-2 rounded-lg transition-colors cursor-pointer"
                >
                  <ThumbnailFrame src={post.thumbnailUrl} alt={post.title} className="w-20 h-14 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-xs text-slate-500 mb-0.5">
                      <span className="capitalize font-medium text-slate-700">{post.status}</span>
                      <span aria-hidden="true">·</span>
                      <span>{post.format}</span>
                      <span aria-hidden="true">·</span>
                      <PlatformTextList platforms={post.platforms} />
                    </div>
                    <p className="text-sm font-medium text-slate-900 truncate">{post.title}</p>
                    <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                      {formatSlotLabel(post.scheduledAt)}
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Channel Health Snapshot */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Channel Problem Snapshot</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Diagnose what is slowing down reach
                </p>
              </div>
              <Sparkles className="w-4 h-4 text-[#2563EB] shrink-0 mt-1" />
            </div>

            {latestAudit ? (
              <div className="space-y-3">
                <p className="text-xs font-medium text-amber-700">
                  Status: {latestAudit.overallHealthLabel}
                </p>
                <p className="text-sm text-slate-700 leading-relaxed line-clamp-4">
                  {latestAudit.executiveSummary}
                </p>
                {latestAudit.problems[0] && (
                  <div className="pt-3 border-t border-slate-100">
                    <p className="text-xs font-medium text-slate-500">Top Priority Fix</p>
                    <p className="text-sm font-medium text-slate-900 mt-1">
                      {latestAudit.problems[0].title}
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3 divide-y divide-slate-100">
                {channels.map((ch) => (
                  <div key={ch.id} className="pt-3 first:pt-0">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className={`font-semibold ${PLATFORM_META[ch.platform].color}`}>
                        {PLATFORM_META[ch.platform].name} · {ch.handle}
                      </span>
                      <span className="font-mono text-slate-500 tabular-nums">
                        {ch.engagementRate}% eng
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{ch.mainIssue}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={() => onNavigate('audit')}
              className="w-full py-2.5 px-4 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            >
              Manage Accounts &amp; Deep Scan
            </button>
            <button
              type="button"
              onClick={onOpenAddAccount}
              className="w-full py-2 px-4 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              + Add Social Media Account
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
