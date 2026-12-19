import React, { useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import { Platform, ScheduledPost } from '../types/studio';
import {
  DAYS_SHORT,
  formatSlotLabel,
  getBestTimeForDate,
  toLocalDateTimeInput,
} from '../lib/peakTiming';
import { PLATFORM_META, PlatformTextList, ThumbnailFrame } from './PlatformMark';

interface CalendarViewProps {
  posts: ScheduledPost[];
  onCreateOnDate: (scheduledAt: string, reason: string) => void;
  onUpdatePost: (postId: string, patch: Partial<ScheduledPost>) => Promise<void>;
  onDeletePost: (postId: string) => Promise<void>;
  onAutoOptimizeDrafts: () => Promise<number>;
}

export function CalendarView({
  posts,
  onCreateOnDate,
  onUpdatePost,
  onDeletePost,
  onAutoOptimizeDrafts,
}: CalendarViewProps) {
  const [viewMode, setViewMode] = useState<'month' | 'week'>('month');
  const [platformFilter, setPlatformFilter] = useState<'all' | Platform>('all');
  const [cursorDate, setCursorDate] = useState<Date>(() => new Date());
  const [selectedPost, setSelectedPost] = useState<ScheduledPost | null>(null);
  const [notice, setNotice] = useState<string>('');
  const [optimizing, setOptimizing] = useState(false);

  const filteredPosts = useMemo(() => {
    if (platformFilter === 'all') return posts;
    return posts.filter((p) => p.platforms.includes(platformFilter));
  }, [posts, platformFilter]);

  const monthDays = useMemo(() => {
    const year = cursorDate.getFullYear();
    const month = cursorDate.getMonth();
    const first = new Date(year, month, 1);
    const startOffset = first.getDay();
    const start = new Date(year, month, 1 - startOffset);
    const cells: Date[] = [];
    for (let i = 0; i < 35; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      cells.push(d);
    }
    return cells;
  }, [cursorDate]);

  const weekDays = useMemo(() => {
    const start = new Date(cursorDate);
    start.setDate(cursorDate.getDate() - cursorDate.getDay());
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  }, [cursorDate]);

  const postsByDayKey = useMemo(() => {
    const map = new Map<string, ScheduledPost[]>();
    filteredPosts.forEach((p) => {
      if (!p.scheduledAt) return;
      const key = p.scheduledAt.slice(0, 10);
      const list = map.get(key) || [];
      list.push(p);
      map.set(key, list);
    });
    return map;
  }, [filteredPosts]);

  const handleShift = (delta: number) => {
    const next = new Date(cursorDate);
    if (viewMode === 'month') next.setMonth(next.getMonth() + delta);
    else next.setDate(next.getDate() + delta * 7);
    setCursorDate(next);
  };

  const handleOptimize = async () => {
    setOptimizing(true);
    try {
      const count = await onAutoOptimizeDrafts();
      setNotice(
        count > 0
          ? `Assigned optimal peak audience windows to ${count} draft post${count > 1 ? 's' : ''}.`
          : 'All drafts are already scheduled on optimal peak windows.'
      );
      setTimeout(() => setNotice(''), 4000);
    } finally {
      setOptimizing(false);
    }
  };

  const copyText = (text: string, label: string) => {
    navigator.clipboard.writeText(text).catch(() => {});
    setNotice(`${label} copied to clipboard.`);
    setTimeout(() => setNotice(''), 2500);
  };

  const dayKey = (d: Date) => toLocalDateTimeInput(d).slice(0, 10);
  const todayKey = dayKey(new Date());

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => handleShift(-1)}
              className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              aria-label="Previous period"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <h2 className="text-base font-semibold text-slate-900 min-w-[160px] text-center">
              {cursorDate.toLocaleDateString('en-IN', {
                month: 'long',
                year: 'numeric',
              })}
            </h2>
            <button
              type="button"
              onClick={() => handleShift(1)}
              className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              aria-label="Next period"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setCursorDate(new Date())}
            className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
          >
            Today
          </button>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(['month', 'week'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setViewMode(m)}
                className={`px-3 py-1 text-xs font-medium rounded-md capitalize cursor-pointer ${
                  viewMode === m ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(['all', 'instagram', 'facebook', 'youtube'] as const).map((pf) => (
              <button
                key={pf}
                type="button"
                onClick={() => setPlatformFilter(pf)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                  platformFilter === pf ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                {pf === 'all' ? 'All' : PLATFORM_META[pf].short}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleOptimize}
            disabled={optimizing}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            <Wand2 className="w-3.5 h-3.5" />
            {optimizing ? 'Optimizing...' : 'Auto-Optimize Drafts'}
          </button>
        </div>
      </div>

      {notice && (
        <div className="bg-blue-50 border border-blue-200 text-blue-900 text-xs font-medium px-4 py-2.5 rounded-lg flex items-center justify-between">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')} className="cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Calendar Grid */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50/70">
          {DAYS_SHORT.map((d) => (
            <div key={d} className="px-3 py-2.5 text-xs font-medium text-slate-500 text-center">
              {d}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 divide-x divide-y divide-slate-100">
          {(viewMode === 'month' ? monthDays : weekDays).map((cellDate) => {
            const key = dayKey(cellDate);
            const items = postsByDayKey.get(key) || [];
            const isCurrentMonth = cellDate.getMonth() === cursorDate.getMonth();
            const isToday = key === todayKey;
            const best = getBestTimeForDate(
              cellDate,
              platformFilter === 'all' ? ['instagram', 'facebook', 'youtube'] : [platformFilter]
            );

            return (
              <div
                key={key}
                className={`${viewMode === 'week' ? 'min-h-[260px]' : 'min-h-[118px]'} p-2.5 flex flex-col justify-between gap-2 ${
                  !isCurrentMonth && viewMode === 'month' ? 'bg-slate-50/50 text-slate-400' : 'bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={`text-xs font-mono tabular-nums ${
                      isToday
                        ? 'bg-[#2563EB] text-white w-6 h-6 inline-flex items-center justify-center rounded-md font-semibold'
                        : 'font-medium text-slate-700'
                    }`}
                  >
                    {cellDate.getDate()}
                  </span>
                  <button
                    type="button"
                    onClick={() => onCreateOnDate(best.scheduledAt, best.reason)}
                    className="text-[11px] text-slate-400 hover:text-[#2563EB] transition-colors cursor-pointer"
                    title={`Best time: ${best.label}`}
                  >
                    + Add
                  </button>
                </div>

                <div className="space-y-1.5 flex-1">
                  {items.map((post) => (
                    <button
                      key={post.id}
                      type="button"
                      onClick={() => setSelectedPost(post)}
                      className={`w-full text-left p-1.5 rounded-md border transition-colors cursor-pointer ${
                        post.status === 'published'
                          ? 'bg-emerald-50/60 border-emerald-200/80 hover:bg-emerald-50'
                          : post.status === 'scheduled'
                          ? 'bg-blue-50/60 border-blue-200/80 hover:bg-blue-50'
                          : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <p className="text-[11px] font-medium text-slate-900 truncate leading-tight">
                        {post.title}
                      </p>
                      <div className="mt-1 flex items-center justify-between text-[10px] text-slate-500 tabular-nums">
                        <span>{post.platforms.map((p) => PLATFORM_META[p].short).join('/')}</span>
                        <span>{post.scheduledAt.slice(11, 16)}</span>
                      </div>
                    </button>
                  ))}
                </div>

                <p className="text-[10px] text-slate-400 truncate tabular-nums">
                  Peak {best.scheduledAt.slice(11, 16)}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected Post Detail Drawer Modal */}
      {selectedPost && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4"
          onClick={() => setSelectedPost(null)}
        >
          <div
            className="bg-white border border-slate-200 rounded-xl max-w-xl w-full max-h-[88vh] overflow-y-auto p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                  <span className="capitalize font-medium text-slate-800">{selectedPost.status}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedPost.format}</span>
                  <span aria-hidden="true">·</span>
                  <PlatformTextList platforms={selectedPost.platforms} />
                </div>
                <h3 className="text-lg font-semibold text-slate-900">{selectedPost.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPost(null)}
                className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ThumbnailFrame src={selectedPost.thumbnailUrl} alt={selectedPost.title} className="w-full h-44" />

            <div className="flex flex-wrap items-center justify-between gap-3 py-3 border-y border-slate-100 text-xs">
              <span className="inline-flex items-center gap-1.5 text-slate-700 font-medium tabular-nums">
                <CalendarIcon className="w-3.5 h-3.5 text-slate-400" />
                {formatSlotLabel(selectedPost.scheduledAt)}
              </span>
              <span className="text-slate-500">{selectedPost.peakSlotReason}</span>
            </div>

            <div className="space-y-3">
              {selectedPost.instagramCaption && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#C13584]">Instagram Caption</span>
                    <button
                      type="button"
                      onClick={() => copyText(selectedPost.instagramCaption, 'Instagram caption')}
                      className="text-xs text-slate-500 hover:text-slate-900 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Copy className="w-3 h-3" /> Copy
                    </button>
                  </div>
                  <p className="text-xs text-slate-700 whitespace-pre-line bg-slate-50 rounded-lg p-3 border border-slate-100">
                    {selectedPost.instagramCaption}
                  </p>
                </div>
              )}

              {selectedPost.facebookCaption && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#1877F2]">Facebook Copy</span>
                    <button
                      type="button"
                      onClick={() => copyText(selectedPost.facebookCaption, 'Facebook copy')}
                      className="text-xs text-slate-500 hover:text-slate-900 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Copy className="w-3 h-3" /> Copy
                    </button>
                  </div>
                  <p className="text-xs text-slate-700 whitespace-pre-line bg-slate-50 rounded-lg p-3 border border-slate-100">
                    {selectedPost.facebookCaption}
                  </p>
                </div>
              )}

              {selectedPost.youtubeTitle && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#DC2626]">YouTube Title &amp; Description</span>
                    <button
                      type="button"
                      onClick={() =>
                        copyText(
                          `${selectedPost.youtubeTitle}\n\n${selectedPost.youtubeDescription}`,
                          'YouTube metadata'
                        )
                      }
                      className="text-xs text-slate-500 hover:text-slate-900 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Copy className="w-3 h-3" /> Copy
                    </button>
                  </div>
                  <div className="text-xs text-slate-700 bg-slate-50 rounded-lg p-3 border border-slate-100 space-y-1">
                    <p className="font-semibold text-slate-900">{selectedPost.youtubeTitle}</p>
                    <p className="whitespace-pre-line">{selectedPost.youtubeDescription}</p>
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={async () => {
                  await onDeletePost(selectedPost.id);
                  setSelectedPost(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-red-600 hover:text-red-700 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete Post
              </button>

              <div className="flex items-center gap-2">
                {selectedPost.status !== 'published' && (
                  <button
                    type="button"
                    onClick={async () => {
                      await onUpdatePost(selectedPost.id, { status: 'published' });
                      setSelectedPost({ ...selectedPost, status: 'published' });
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Mark Published
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedPost(null)}
                  className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
