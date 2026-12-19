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
import { Plus, X } from 'lucide-react';
import { Platform, ScheduledPost } from '../types/studio';
import {
  AUDIENCE_ACTIVITY_MATRIX,
  DAYS_SHORT,
  TIME_BLOCKS,
  TIME_BLOCK_LABELS,
  calcEngagementRate,
  formatCompactNumber,
} from '../lib/peakTiming';
import { PLATFORM_META, PlatformTextList } from './PlatformMark';

interface AnalyticsViewProps {
  posts: ScheduledPost[];
  onUpdatePost: (postId: string, patch: Partial<ScheduledPost>) => Promise<void>;
}

export function AnalyticsView({ posts, onUpdatePost }: AnalyticsViewProps) {
  const [platformTab, setPlatformTab] = useState<'all' | Platform>('all');
  const [sortBy, setSortBy] = useState<'reach' | 'views' | 'engagement'>('reach');
  const [editingPost, setEditingPost] = useState<ScheduledPost | null>(null);
  const [metricsForm, setMetricsForm] = useState({
    reach: 0,
    views: 0,
    likes: 0,
    comments: 0,
    shares: 0,
    saves: 0,
  });

  const filteredPosts = useMemo(() => {
    const base =
      platformTab === 'all' ? posts : posts.filter((p) => p.platforms.includes(platformTab));
    return [...base].sort((a, b) => {
      if (sortBy === 'reach') return b.reach - a.reach;
      if (sortBy === 'views') return b.views - a.views;
      return calcEngagementRate(b) - calcEngagementRate(a);
    });
  }, [posts, platformTab, sortBy]);

  const formatData = useMemo(() => {
    const buckets = new Map<string, { format: string; reach: number; count: number; engSum: number }>();
    filteredPosts.forEach((p) => {
      if (p.reach <= 0) return;
      const cur = buckets.get(p.format) || { format: p.format, reach: 0, count: 0, engSum: 0 };
      cur.reach += p.reach;
      cur.count += 1;
      cur.engSum += calcEngagementRate(p);
      buckets.set(p.format, cur);
    });
    if (buckets.size === 0) {
      return [
        { format: 'Reel', avgReach: 14200, avgEng: 4.2 },
        { format: 'Long Video', avgReach: 11800, avgEng: 4.6 },
        { format: 'Carousel', avgReach: 6400, avgEng: 3.1 },
      ];
    }
    return Array.from(buckets.values()).map((b) => ({
      format: b.format,
      avgReach: Math.round(b.reach / b.count),
      avgEng: Number((b.engSum / b.count).toFixed(2)),
    }));
  }, [filteredPosts]);

  const heatmapPlatform: Platform = platformTab === 'all' ? 'instagram' : platformTab;
  const matrix = AUDIENCE_ACTIVITY_MATRIX[heatmapPlatform];

  const openMetricsEditor = (post: ScheduledPost) => {
    setEditingPost(post);
    setMetricsForm({
      reach: post.reach,
      views: post.views,
      likes: post.likes,
      comments: post.comments,
      shares: post.shares,
      saves: post.saves,
    });
  };

  const handleSaveMetrics = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPost) return;
    await onUpdatePost(editingPost.id, {
      ...metricsForm,
      status: 'published',
    });
    setEditingPost(null);
  };

  return (
    <div className="space-y-6">
      {/* Segmented filter header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {(['all', 'instagram', 'facebook', 'youtube'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setPlatformTab(tab)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                platformTab === tab ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              {tab === 'all' ? 'All Platforms' : PLATFORM_META[tab].name}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span>Sort table by</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'reach' | 'views' | 'engagement')}
            className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 cursor-pointer"
          >
            <option value="reach">Reach</option>
            <option value="views">Views</option>
            <option value="engagement">Engagement %</option>
          </select>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-base font-semibold text-slate-900">Average Reach by Format</h3>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">
            Compare which video or post formats bring the strongest organic distribution
          </p>
          <div className="h-[240px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={formatData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="format" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 12, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => formatCompactNumber(Number(v))}
                />
                <Tooltip
                  contentStyle={{ borderRadius: '10px', border: '1px solid #E2E8F0', fontSize: '12px' }}
                />
                <Bar
                  dataKey="avgReach"
                  name="Avg Reach"
                  fill={platformTab === 'all' ? '#2563EB' : PLATFORM_META[platformTab].stroke}
                  radius={[6, 6, 0, 0]}
                  barSize={38}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Audience Activity Heatmap */}
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Peak Audience Heatmap</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {PLATFORM_META[heatmapPlatform].name} engagement index (0–100) by day &amp; time
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <div className="min-w-[380px]">
              <div className="grid grid-cols-7 gap-1.5 mb-1.5">
                <div />
                {TIME_BLOCKS.map((t) => (
                  <div key={t} className="text-[10px] font-mono text-slate-500 text-center">
                    {TIME_BLOCK_LABELS[t]}
                  </div>
                ))}
              </div>
              <div className="space-y-1.5">
                {DAYS_SHORT.map((day, dIdx) => (
                  <div key={day} className="grid grid-cols-7 gap-1.5 items-center">
                    <span className="text-[11px] font-medium text-slate-600">{day}</span>
                    {matrix[dIdx].map((val, bIdx) => {
                      const bg =
                        val >= 90
                          ? 'bg-[#1D4ED8] text-white'
                          : val >= 78
                          ? 'bg-[#60A5FA] text-slate-950'
                          : val >= 60
                          ? 'bg-[#DBEAFE] text-slate-800'
                          : 'bg-slate-100 text-slate-500';
                      return (
                        <div
                          key={`${day}-${bIdx}`}
                          title={`${day} ${TIME_BLOCK_LABELS[TIME_BLOCKS[bIdx]]}: ${val}/100`}
                          className={`h-8 rounded-md flex items-center justify-center text-[11px] font-mono tabular-nums ${bg}`}
                        >
                          {val}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* High-density post performance table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Post Performance Tracker</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Click “Log Metrics” on any post to save your real Instagram, Facebook, or YouTube numbers
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="text-left py-3 px-5">Post Title</th>
                <th className="text-left py-3 px-3">Format</th>
                <th className="text-left py-3 px-3">Platforms</th>
                <th className="text-right py-3 px-3">Reach</th>
                <th className="text-right py-3 px-3">Views</th>
                <th className="text-right py-3 px-3">Likes</th>
                <th className="text-right py-3 px-3">Comments</th>
                <th className="text-right py-3 px-3">Eng. Rate</th>
                <th className="text-right py-3 px-5">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPosts.map((post) => {
                const eng = calcEngagementRate(post);
                return (
                  <tr key={post.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-5 max-w-[260px]">
                      <p className="font-medium text-slate-900 truncate">{post.title}</p>
                      <p className="text-xs text-slate-500 capitalize">{post.status}</p>
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-600 whitespace-nowrap">{post.format}</td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <PlatformTextList platforms={post.platforms} />
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-slate-800">
                      {post.reach.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-slate-800">
                      {post.views.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-slate-600">
                      {post.likes.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-slate-600">
                      {post.comments.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-xs tabular-nums font-medium text-slate-900">
                      {eng.toFixed(2)}%
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openMetricsEditor(post)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] hover:text-blue-700 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" /> Log Metrics
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Metrics Edit Modal */}
      {editingPost && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4"
          onClick={() => setEditingPost(null)}
        >
          <form
            onSubmit={handleSaveMetrics}
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-slate-900">Update Post Metrics</h3>
                <p className="text-xs text-slate-500 mt-0.5 truncate max-w-[300px]">{editingPost.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingPost(null)}
                className="p-1 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  ['reach', 'Reach'],
                  ['views', 'Views'],
                  ['likes', 'Likes'],
                  ['comments', 'Comments'],
                  ['shares', 'Shares'],
                  ['saves', 'Saves'],
                ] as const
              ).map(([field, label]) => (
                <label key={field} className="space-y-1 text-xs">
                  <span className="font-medium text-slate-700">{label}</span>
                  <input
                    type="number"
                    min={0}
                    value={metricsForm[field]}
                    onChange={(e) =>
                      setMetricsForm((prev) => ({
                        ...prev,
                        [field]: Math.max(0, Number(e.target.value) || 0),
                      }))
                    }
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono tabular-nums focus:outline-none focus:border-[#2563EB]"
                  />
                </label>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingPost(null)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                Save &amp; Mark Published
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
