import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, Loader2, Printer, Sparkles } from 'lucide-react';
import { AiWeeklyReportResponse, ChannelProfile, Platform, ScheduledPost } from '../types/studio';
import { calcEngagementRate, exportPostsToCsv, formatCompactNumber } from '../lib/peakTiming';
import { apiUrl } from '../lib/api';
import { PLATFORM_META } from './PlatformMark';

interface ReportsViewProps {
  posts: ScheduledPost[];
  channels: ChannelProfile[];
}

export function ReportsView({ posts, channels }: ReportsViewProps) {
  const [language, setLanguage] = useState<'Hinglish' | 'English'>('Hinglish');
  const [aiBrief, setAiBrief] = useState<AiWeeklyReportResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const report = useMemo(() => {
    const published = posts.filter((p) => p.status === 'published');
    const totalReach = published.reduce((s, p) => s + p.reach, 0);
    const totalViews = published.reduce((s, p) => s + p.views, 0);
    const totalInteractions = published.reduce(
      (s, p) => s + p.likes + p.comments + p.shares + p.saves,
      0
    );
    const avgEng =
      published.length > 0
        ? published.reduce((s, p) => s + calcEngagementRate(p), 0) / published.length
        : 0;

    const topPost = [...published].sort((a, b) => b.reach - a.reach)[0] || null;

    const platforms: Platform[] = ['instagram', 'facebook', 'youtube'];
    const breakdown = platforms.map((platform) => {
      const ch = channels.find((c) => c.platform === platform);
      const pfPosts = published.filter((p) => p.platforms.includes(platform));
      return {
        platform,
        name: PLATFORM_META[platform].name,
        followers: ch?.followers || 0,
        posts: pfPosts.length,
        reach: pfPosts.reduce((s, p) => s + p.reach, 0),
        avgEngagement: ch?.engagementRate || 0,
        retention: ch?.avgWatchRetention || 0,
      };
    });

    return {
      publishedCount: published.length,
      scheduledCount: posts.filter((p) => p.status === 'scheduled').length,
      totalReach,
      totalViews,
      totalInteractions,
      avgEng: Number(avgEng.toFixed(2)),
      topPost,
      breakdown,
    };
  }, [posts, channels]);

  const generateBrief = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(apiUrl('/api/ai/weekly-report'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          periodLabel: 'Last 7 Days',
          language,
          totals: {
            publishedPosts: report.publishedCount,
            scheduledPosts: report.scheduledCount,
            totalReach: report.totalReach,
            totalViews: report.totalViews,
            totalInteractions: report.totalInteractions,
            avgEngagementRate: report.avgEng,
          },
          platformBreakdown: report.breakdown,
          topPosts: posts
            .filter((p) => p.status === 'published')
            .slice(0, 3)
            .map((p) => ({
              title: p.title,
              format: p.format,
              reach: p.reach,
              engagementRate: calcEngagementRate(p),
            })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not generate weekly brief.');
      setAiBrief(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not generate weekly report.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 no-print">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Weekly Performance Report</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Consolidated summary across Instagram, Facebook, and YouTube
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value as 'Hinglish' | 'English')}
            className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 cursor-pointer"
          >
            <option value="Hinglish">Hinglish Brief</option>
            <option value="English">English Brief</option>
          </select>

          <button
            type="button"
            onClick={() => exportPostsToCsv(posts)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" /> Print / PDF
          </button>
        </div>
      </div>

      {/* Report Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Weekly Reach</p>
          <p className="mt-1.5 text-2xl font-mono font-semibold text-slate-900 tabular-nums">
            {formatCompactNumber(report.totalReach)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Video Views</p>
          <p className="mt-1.5 text-2xl font-mono font-semibold text-slate-900 tabular-nums">
            {formatCompactNumber(report.totalViews)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Total Interactions</p>
          <p className="mt-1.5 text-2xl font-mono font-semibold text-slate-900 tabular-nums">
            {formatCompactNumber(report.totalInteractions)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Avg Engagement</p>
          <p className="mt-1.5 text-2xl font-mono font-semibold text-slate-900 tabular-nums">
            {report.avgEng.toFixed(2)}%
          </p>
        </div>
      </div>

      {/* Platform Breakdown Chart & Table */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h3 className="text-base font-semibold text-slate-900">Platform Breakdown</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="text-left py-3 px-5">Platform</th>
                  <th className="text-right py-3 px-3">Followers</th>
                  <th className="text-right py-3 px-3">Posts</th>
                  <th className="text-right py-3 px-3">Reach</th>
                  <th className="text-right py-3 px-5">Avg Ret.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {report.breakdown.map((row) => (
                  <tr key={row.platform}>
                    <td className={`py-3.5 px-5 font-medium ${PLATFORM_META[row.platform].color}`}>
                      {row.name}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-xs tabular-nums text-slate-700">
                      {row.followers.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-xs tabular-nums text-slate-700">
                      {row.posts}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-xs tabular-nums text-slate-900 font-medium">
                      {row.reach.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-5 text-right font-mono text-xs tabular-nums text-slate-700">
                      {row.retention}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-base font-semibold text-slate-900 mb-3">Reach Share by Platform</h3>
          <div className="h-[190px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={report.breakdown} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 12, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => formatCompactNumber(Number(v))}
                />
                <Tooltip contentStyle={{ borderRadius: '10px', border: '1px solid #E2E8F0', fontSize: '12px' }} />
                <Bar dataKey="reach" name="Reach" fill="#0F172A" radius={[6, 6, 0, 0]} barSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* AI Executive Weekly Brief */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">AI Weekly Executive Summary</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Generated directly from your tracked numbers, wins, and next week queue
            </p>
          </div>
          <button
            type="button"
            onClick={generateBrief}
            disabled={loading}
            className="no-print inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-blue-700 rounded-lg cursor-pointer disabled:opacity-60"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            {loading ? 'Writing Brief...' : aiBrief ? 'Regenerate Brief' : 'Generate Weekly Brief'}
          </button>
        </div>

        {error && (
          <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
            {error}
          </p>
        )}

        {aiBrief ? (
          <div className="space-y-5">
            <p className="text-base font-medium text-slate-900 leading-relaxed">{aiBrief.headline}</p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-3 border-t border-slate-100">
              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-emerald-700">What Worked</h4>
                <ul className="space-y-2 text-sm text-slate-700 leading-relaxed">
                  {aiBrief.wins.map((item, i) => (
                    <li key={i}>• {item}</li>
                  ))}
                </ul>
              </div>
              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-amber-700">Watchouts</h4>
                <ul className="space-y-2 text-sm text-slate-700 leading-relaxed">
                  {aiBrief.watchouts.map((item, i) => (
                    <li key={i}>• {item}</li>
                  ))}
                </ul>
              </div>
              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-[#2563EB]">Next Week Plan</h4>
                <ul className="space-y-2 text-sm text-slate-700 leading-relaxed">
                  {aiBrief.nextWeekPlan.map((item, i) => (
                    <li key={i}>• {item}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-sm text-slate-500 py-4 border-t border-slate-100">
            Click <span className="font-medium text-slate-800">Generate Weekly Brief</span> to get a tailored
            Hinglish or English executive summary covering your top-performing format, bottlenecks, and exact next-week schedule.
          </div>
        )}
      </div>
    </div>
  );
}
