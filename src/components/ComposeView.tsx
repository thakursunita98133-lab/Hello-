import React, { useMemo, useState } from 'react';
import { CalendarClock, Check, Copy, Loader2, Sparkles } from 'lucide-react';
import {
  AiCaptionResponse,
  Platform,
  PostFormat,
  PostStatus,
  ScheduledPost,
} from '../types/studio';
import { computeBestPeakSlots, formatSlotLabel } from '../lib/peakTiming';
import { apiUrl } from '../lib/api';
import { STUDIO_THUMBNAILS } from '../lib/sampleData';
import { PLATFORM_META, ThumbnailFrame } from './PlatformMark';

interface ComposeViewProps {
  existingPosts: ScheduledPost[];
  initialSlot?: { scheduledAt: string; reason: string; platforms?: Platform[] } | null;
  onSavePost: (post: Omit<ScheduledPost, 'id' | 'ownerId'>) => Promise<void>;
  onClearInitialSlot: () => void;
}

const FORMATS: PostFormat[] = ['Reel', 'Short', 'Long Video', 'Carousel', 'Post', 'Live'];
const TONES = ['Viral Hook', 'Educational', 'Storytelling', 'Direct CTA'] as const;
const LANGUAGES = ['Hinglish', 'Hindi', 'English'] as const;

export function ComposeView({
  existingPosts,
  initialSlot,
  onSavePost,
  onClearInitialSlot,
}: ComposeViewProps) {
  const [title, setTitle] = useState('');
  const [topic, setTopic] = useState('');
  const [niche, setNiche] = useState('Tech, Productivity & Creator Growth');
  const [format, setFormat] = useState<PostFormat>('Reel');
  const [platforms, setPlatforms] = useState<Platform[]>(
    initialSlot?.platforms || ['instagram', 'facebook', 'youtube']
  );
  const [tone, setTone] = useState<(typeof TONES)[number]>('Viral Hook');
  const [language, setLanguage] = useState<(typeof LANGUAGES)[number]>('Hinglish');
  const [thumbnailUrl, setThumbnailUrl] = useState<string>(STUDIO_THUMBNAILS.reel);

  const recommendedSlots = useMemo(
    () => computeBestPeakSlots(platforms, existingPosts),
    [platforms, existingPosts]
  );

  const [scheduledAt, setScheduledAt] = useState(
    initialSlot?.scheduledAt || recommendedSlots[0]?.scheduledAt || ''
  );
  const [peakSlotReason, setPeakSlotReason] = useState(
    initialSlot?.reason || recommendedSlots[0]?.reason || 'Peak combined audience window'
  );

  React.useEffect(() => {
    if (!initialSlot) return;
    setScheduledAt(initialSlot.scheduledAt);
    setPeakSlotReason(initialSlot.reason);
    if (initialSlot.platforms && initialSlot.platforms.length > 0) {
      setPlatforms(initialSlot.platforms);
    }
  }, [initialSlot]);

  const [instagramCaption, setInstagramCaption] = useState('');
  const [facebookCaption, setFacebookCaption] = useState('');
  const [youtubeTitle, setYoutubeTitle] = useState('');
  const [youtubeDescription, setYoutubeDescription] = useState('');
  const [hashtagsText, setHashtagsText] = useState('');

  const [previewTab, setPreviewTab] = useState<Platform>('instagram');
  const [aiResult, setAiResult] = useState<AiCaptionResponse | null>(null);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const togglePlatform = (p: Platform) => {
    setPlatforms((prev) => {
      if (prev.includes(p)) {
        if (prev.length === 1) return prev;
        return prev.filter((x) => x !== p);
      }
      return [...prev, p];
    });
  };

  const applyBestSlot = () => {
    const top = recommendedSlots[0];
    if (!top) return;
    setScheduledAt(top.scheduledAt);
    setPeakSlotReason(top.reason);
    setSuccess(`Auto-selected best window: ${top.label}`);
    setTimeout(() => setSuccess(''), 3000);
  };

  const handleGenerateCaptions = async () => {
    const promptTopic = topic.trim() || title.trim();
    if (promptTopic.length < 3) {
      setError('Pehle apna post title ya video topic likhein.');
      return;
    }

    setGenerating(true);
    setError('');
    try {
      const res = await fetch(apiUrl('/api/ai/caption'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: promptTopic,
          format,
          niche,
          tone,
          language,
          platforms,
        }),
      });
      const data = (await res.json()) as AiCaptionResponse & { error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not generate AI captions.');

      setAiResult(data);
      setInstagramCaption(`${data.instagram.caption}\n\n${data.instagram.cta}`);
      setFacebookCaption(`${data.facebook.caption}\n\n${data.facebook.cta}`);
      setYoutubeTitle(data.youtube.title.slice(0, 120));
      setYoutubeDescription(`${data.youtube.description}\n\n${data.youtube.cta}`);
      const mergedTags = Array.from(
        new Set([...data.instagram.hashtags, ...data.facebook.hashtags])
      ).slice(0, 12);
      setHashtagsText(mergedTags.join(' '));
      if (!title.trim()) {
        setTitle(data.youtube.title.slice(0, 90));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate AI captions.');
    } finally {
      setGenerating(false);
    }
  };

  const handleSave = async (status: PostStatus) => {
    if (!title.trim()) {
      setError('Please enter a post title before saving.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const tags = hashtagsText
        .split(/[\s,]+/)
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 15);

      const finalSlot = scheduledAt || recommendedSlots[0]?.scheduledAt || '';
      await onSavePost({
        title: title.trim().slice(0, 160),
        topic: topic.trim().slice(0, 800),
        format,
        platforms,
        status,
        scheduledAt: finalSlot,
        peakSlotReason: peakSlotReason.slice(0, 240),
        thumbnailUrl,
        instagramCaption: instagramCaption.slice(0, 2400),
        facebookCaption: facebookCaption.slice(0, 2400),
        youtubeTitle: (youtubeTitle || title).trim().slice(0, 120),
        youtubeDescription: youtubeDescription.slice(0, 3000),
        hashtags: tags,
        reach: 0,
        views: 0,
        likes: 0,
        comments: 0,
        shares: 0,
        saves: 0,
      });

      onClearInitialSlot();
      setSuccess(
        status === 'scheduled'
          ? `Scheduled for ${formatSlotLabel(finalSlot)} on ${platforms.length} platform${platforms.length > 1 ? 's' : ''}.`
          : 'Saved as draft inside your Content Calendar.'
      );
      setTitle('');
      setTopic('');
      setInstagramCaption('');
      setFacebookCaption('');
      setYoutubeTitle('');
      setYoutubeDescription('');
      setHashtagsText('');
      setAiResult(null);
      setTimeout(() => setSuccess(''), 4000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save post.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-5 gap-6 items-start">
      {/* Left 3 columns: Composer & AI Generator */}
      <div className="xl:col-span-3 space-y-5">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Create &amp; Auto-Schedule Post</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              One idea, platform-tuned AI captions, and automatic peak timing across IG, FB, and YT
            </p>
          </div>

          {error && (
            <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
              {error}
            </div>
          )}
          {success && (
            <div className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2.5 flex items-center gap-2">
              <Check className="w-3.5 h-3.5" /> {success}
            </div>
          )}

          {/* Target Platforms */}
          <div className="space-y-2">
            <label className="text-xs font-medium text-slate-700">Target Platforms</label>
            <div className="flex flex-wrap gap-2">
              {(['instagram', 'facebook', 'youtube'] as const).map((p) => {
                const active = platforms.includes(p);
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => togglePlatform(p)}
                    className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {PLATFORM_META[p].name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Core Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5 text-xs sm:col-span-2">
              <span className="font-medium text-slate-700">Post Title</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., 3 Smartphone Lighting Tips That Boost Reel Watch Time"
                className="w-full border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#2563EB]"
              />
            </label>

            <label className="space-y-1.5 text-xs sm:col-span-2">
              <span className="font-medium text-slate-700">Video / Post Topic (AI Caption Input)</span>
              <textarea
                rows={3}
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Describe what happens in the video or what problem it solves for viewers..."
                className="w-full border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#2563EB]"
              />
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="font-medium text-slate-700">Format</span>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as PostFormat)}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900 cursor-pointer"
              >
                {FORMATS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="font-medium text-slate-700">Creator Niche</span>
              <input
                type="text"
                value={niche}
                onChange={(e) => setNiche(e.target.value)}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-[#2563EB]"
              />
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="font-medium text-slate-700">Tone</span>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value as (typeof TONES)[number])}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900 cursor-pointer"
              >
                {TONES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="font-medium text-slate-700">Language</span>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as (typeof LANGUAGES)[number])}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900 cursor-pointer"
              >
                {LANGUAGES.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={handleGenerateCaptions}
              disabled={generating}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-[#2563EB] hover:bg-blue-700 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
            >
              {generating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              {generating ? 'Generating Platform Copy...' : 'Generate AI Captions & Hooks'}
            </button>

            <span className="text-xs text-slate-500">
              Tailors copy for IG, FB &amp; YouTube in one click
            </span>
          </div>

          {aiResult?.hookIdeas && aiResult.hookIdeas.length > 0 && (
            <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-4 space-y-2">
              <p className="text-xs font-semibold text-slate-800">Opening Hook Options (First 3 Seconds)</p>
              <ul className="space-y-1.5 text-xs text-slate-700">
                {aiResult.hookIdeas.map((h, i) => (
                  <li key={i}>
                    {i + 1}. {h}
                  </li>
                ))}
              </ul>
              {aiResult.reachTip && (
                <p className="text-xs text-[#2563EB] pt-1 border-t border-slate-200/70">
                  Reach Tip: {aiResult.reachTip}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Platform Copy Editors */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h3 className="text-base font-semibold text-slate-900">Platform Captions &amp; Metadata</h3>

          {platforms.includes('instagram') && (
            <label className="block space-y-1.5 text-xs">
              <span className="font-semibold text-[#C13584]">Instagram Caption</span>
              <textarea
                rows={4}
                value={instagramCaption}
                onChange={(e) => setInstagramCaption(e.target.value)}
                placeholder="Hook-first caption with save/share CTA..."
                className="w-full border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#2563EB]"
              />
            </label>
          )}

          {platforms.includes('facebook') && (
            <label className="block space-y-1.5 text-xs">
              <span className="font-semibold text-[#1877F2]">Facebook Copy</span>
              <textarea
                rows={3}
                value={facebookCaption}
                onChange={(e) => setFacebookCaption(e.target.value)}
                placeholder="Conversation-starting question to spark comments..."
                className="w-full border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#2563EB]"
              />
            </label>
          )}

          {platforms.includes('youtube') && (
            <div className="space-y-3">
              <label className="block space-y-1.5 text-xs">
                <span className="font-semibold text-[#DC2626]">YouTube Video / Short Title</span>
                <input
                  type="text"
                  value={youtubeTitle}
                  onChange={(e) => setYoutubeTitle(e.target.value)}
                  placeholder="Clickable, search-friendly title under 70 characters"
                  className="w-full border border-slate-200 rounded-lg px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-[#2563EB]"
                />
              </label>
              <label className="block space-y-1.5 text-xs">
                <span className="font-semibold text-[#DC2626]">YouTube Description</span>
                <textarea
                  rows={3}
                  value={youtubeDescription}
                  onChange={(e) => setYoutubeDescription(e.target.value)}
                  placeholder="Structured description with SEO keywords..."
                  className="w-full border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#2563EB]"
                />
              </label>
            </div>
          )}

          <label className="block space-y-1.5 text-xs">
            <span className="font-medium text-slate-700">Hashtags / Keywords (space separated)</span>
            <input
              type="text"
              value={hashtagsText}
              onChange={(e) => setHashtagsText(e.target.value)}
              placeholder="#CreatorTips #ReelsGrowth #YouTubeHindi"
              className="w-full border border-slate-200 rounded-lg px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-[#2563EB]"
            />
          </label>
        </div>
      </div>

      {/* Right 2 columns: Auto-Scheduler + Cover Picker + Live Preview */}
      <div className="xl:col-span-2 space-y-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Auto-Schedule Timing</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Pick a peak audience slot or choose manually
              </p>
            </div>
            <CalendarClock className="w-4 h-4 text-slate-400 shrink-0 mt-1" />
          </div>

          <button
            type="button"
            onClick={applyBestSlot}
            className="w-full py-2 px-3.5 text-xs font-medium text-[#2563EB] bg-blue-50 hover:bg-blue-100 border border-blue-200/80 rounded-lg transition-colors cursor-pointer"
          >
            Auto-Pick Highest Reach Slot
          </button>

          <label className="block space-y-1.5 text-xs">
            <span className="font-medium text-slate-700">Scheduled Date &amp; Time</span>
            <input
              type="datetime-local"
              value={scheduledAt}
              onChange={(e) => {
                setScheduledAt(e.target.value);
                setPeakSlotReason('Custom time selected');
              }}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono tabular-nums focus:outline-none focus:border-[#2563EB]"
            />
          </label>

          <div className="space-y-1.5">
            <p className="text-[11px] font-medium text-slate-500">Top Open Windows</p>
            <div className="space-y-1.5">
              {recommendedSlots.slice(0, 3).map((slot) => (
                <button
                  key={slot.scheduledAt}
                  type="button"
                  onClick={() => {
                    setScheduledAt(slot.scheduledAt);
                    setPeakSlotReason(slot.reason);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-lg border text-xs flex items-center justify-between transition-colors cursor-pointer ${
                    scheduledAt === slot.scheduledAt
                      ? 'border-[#2563EB] bg-blue-50/70 text-slate-900'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <span className="tabular-nums font-medium">{slot.label}</span>
                  <span className="font-mono text-[#2563EB] tabular-nums">{slot.score}/100</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-100">
            <p className="text-xs font-medium text-slate-700">Cover Thumbnail</p>
            <div className="grid grid-cols-3 gap-2">
              {Object.entries(STUDIO_THUMBNAILS).map(([key, url]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setThumbnailUrl(url)}
                  className={`rounded-lg overflow-hidden border-2 transition-colors cursor-pointer ${
                    thumbnailUrl === url ? 'border-[#2563EB]' : 'border-transparent hover:border-slate-300'
                  }`}
                >
                  <ThumbnailFrame src={url} alt={key} className="w-full h-14 rounded-md" />
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave('draft')}
              className="py-2.5 px-3 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer disabled:opacity-60"
            >
              Save Draft
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave('scheduled')}
              className="py-2.5 px-3 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Schedule Post'}
            </button>
          </div>
        </div>

        {/* Live Platform Preview */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900">Live Preview</h3>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['instagram', 'facebook', 'youtube'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPreviewTab(p)}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded-md cursor-pointer ${
                    previewTab === p ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  {PLATFORM_META[p].short}
                </button>
              ))}
            </div>
          </div>

          <ThumbnailFrame src={thumbnailUrl} alt={title || 'Post preview'} className="w-full h-44" />

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className={`text-xs font-semibold ${PLATFORM_META[previewTab].color}`}>
                {PLATFORM_META[previewTab].name} · {format}
              </span>
              <button
                type="button"
                onClick={() => {
                  const body =
                    previewTab === 'instagram'
                      ? `${instagramCaption}\n\n${hashtagsText}`
                      : previewTab === 'facebook'
                      ? `${facebookCaption}\n\n${hashtagsText}`
                      : `${youtubeTitle}\n\n${youtubeDescription}\n\n${hashtagsText}`;
                  navigator.clipboard.writeText(body).catch(() => {});
                  setSuccess(`${PLATFORM_META[previewTab].name} copy copied.`);
                  setTimeout(() => setSuccess(''), 2500);
                }}
                className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                <Copy className="w-3 h-3" /> Copy
              </button>
            </div>
            {previewTab === 'youtube' && (
              <p className="text-sm font-semibold text-slate-900">
                {youtubeTitle || title || 'Your YouTube title will appear here'}
              </p>
            )}
            <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed">
              {(previewTab === 'instagram'
                ? instagramCaption
                : previewTab === 'facebook'
                ? facebookCaption
                : youtubeDescription) || 'Generate AI captions or type your copy to preview.'}
            </p>
            {hashtagsText && <p className="text-xs text-[#2563EB]">{hashtagsText}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
