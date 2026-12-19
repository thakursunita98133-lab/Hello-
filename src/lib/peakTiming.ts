import { Platform, ScheduledPost } from '../types/studio';

export const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
export const TIME_BLOCKS = ['06:00', '09:00', '12:00', '15:00', '18:30', '21:00'] as const;
export const TIME_BLOCK_LABELS: Record<string, string> = {
  '06:00': '6 AM',
  '09:00': '9 AM',
  '12:00': '12 PM',
  '15:00': '3 PM',
  '18:30': '6:30 PM',
  '21:00': '9 PM',
};

// Relative audience activity index (0-100) by day (0=Sun..6=Sat) & time block
export const AUDIENCE_ACTIVITY_MATRIX: Record<Platform, number[][]> = {
  instagram: [
    [35, 58, 72, 64, 88, 92], // Sun
    [28, 45, 68, 52, 86, 81], // Mon
    [30, 48, 74, 58, 91, 84], // Tue
    [32, 52, 79, 62, 95, 89], // Wed
    [30, 50, 76, 60, 94, 88], // Thu
    [29, 49, 73, 66, 97, 93], // Fri
    [38, 63, 78, 70, 90, 86], // Sat
  ],
  facebook: [
    [30, 54, 78, 70, 84, 72],
    [24, 48, 72, 66, 76, 62],
    [25, 52, 77, 74, 82, 68],
    [26, 55, 83, 79, 86, 70],
    [28, 53, 81, 76, 88, 74],
    [26, 50, 76, 71, 85, 76],
    [34, 60, 82, 73, 81, 69],
  ],
  youtube: [
    [28, 52, 74, 80, 94, 90],
    [20, 38, 56, 64, 84, 82],
    [22, 42, 60, 68, 88, 86],
    [24, 44, 62, 71, 91, 88],
    [25, 45, 64, 75, 95, 91],
    [26, 46, 66, 78, 98, 94],
    [34, 60, 80, 84, 96, 89],
  ],
};

export interface PeakSlotRecommendation {
  scheduledAt: string; // YYYY-MM-DDTHH:mm
  label: string;
  score: number;
  reason: string;
}

export function getCombinedActivityScore(platforms: Platform[], dayIndex: number, blockIndex: number): number {
  if (platforms.length === 0) return 50;
  const sum = platforms.reduce((acc, p) => acc + AUDIENCE_ACTIVITY_MATRIX[p][dayIndex][blockIndex], 0);
  return Math.round(sum / platforms.length);
}

export function toLocalDateTimeInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export function formatSlotLabel(isoLocal: string): string {
  if (!isoLocal) return 'Unscheduled';
  const parsed = new Date(isoLocal);
  if (Number.isNaN(parsed.getTime())) return isoLocal;
  return parsed.toLocaleString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function computeBestPeakSlots(
  platforms: Platform[],
  existingPosts: ScheduledPost[] = [],
  baseDate: Date = new Date(),
  daysAhead = 7
): PeakSlotRecommendation[] {
  const targetPlatforms: Platform[] = platforms.length > 0 ? platforms : ['instagram', 'facebook', 'youtube'];
  const occupiedSlots = new Set(
    existingPosts
      .filter((p) => p.status === 'scheduled' && p.scheduledAt)
      .map((p) => p.scheduledAt.slice(0, 16))
  );

  const candidates: PeakSlotRecommendation[] = [];

  for (let d = 0; d < daysAhead; d++) {
    const dayDate = new Date(baseDate);
    dayDate.setDate(baseDate.getDate() + d);
    const dayIndex = dayDate.getDay();

    TIME_BLOCKS.forEach((timeStr, bIdx) => {
      const [hh, mm] = timeStr.split(':').map(Number);
      const slot = new Date(dayDate);
      slot.setHours(hh, mm, 0, 0);
      if (slot.getTime() <= baseDate.getTime() + 30 * 60 * 1000) return;

      const isoKey = toLocalDateTimeInput(slot);
      if (occupiedSlots.has(isoKey)) return;

      const score = getCombinedActivityScore(targetPlatforms, dayIndex, bIdx);
      const names = targetPlatforms
        .map((p) => (p === 'instagram' ? 'Instagram' : p === 'facebook' ? 'Facebook' : 'YouTube'))
        .join(' + ');

      candidates.push({
        scheduledAt: isoKey,
        label: formatSlotLabel(isoKey),
        score,
        reason: `Peak ${names} activity (${score}/100 index) on ${DAYS_SHORT[dayIndex]} at ${TIME_BLOCK_LABELS[timeStr]}`,
      });
    });
  }

  return candidates.sort((a, b) => b.score - a.score).slice(0, 6);
}

export function getBestTimeForDate(date: Date, platforms: Platform[]): PeakSlotRecommendation {
  const targetPlatforms: Platform[] = platforms.length > 0 ? platforms : ['instagram', 'facebook', 'youtube'];
  const dayIndex = date.getDay();
  let bestIdx = 4;
  let bestScore = -1;

  TIME_BLOCKS.forEach((_, bIdx) => {
    const score = getCombinedActivityScore(targetPlatforms, dayIndex, bIdx);
    if (score > bestScore) {
      bestScore = score;
      bestIdx = bIdx;
    }
  });

  const bestTime = TIME_BLOCKS[bestIdx];
  const [hh, mm] = bestTime.split(':').map(Number);
  const slot = new Date(date);
  slot.setHours(hh, mm, 0, 0);
  const isoKey = toLocalDateTimeInput(slot);

  return {
    scheduledAt: isoKey,
    label: formatSlotLabel(isoKey),
    score: bestScore,
    reason: `Top audience window on ${DAYS_SHORT[dayIndex]} (${TIME_BLOCK_LABELS[bestTime]}, ${bestScore}/100 index)`,
  };
}

export function formatCompactNumber(num: number): string {
  if (!Number.isFinite(num)) return '0';
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return String(Math.round(num));
}

export function calcEngagementRate(post: Pick<ScheduledPost, 'reach' | 'likes' | 'comments' | 'shares' | 'saves'>): number {
  if (!post.reach || post.reach <= 0) return 0;
  const interactions = post.likes + post.comments + post.shares + post.saves;
  return Number(((interactions / post.reach) * 100).toFixed(2));
}

export function exportPostsToCsv(posts: ScheduledPost[]): void {
  const headers = [
    'Title',
    'Format',
    'Platforms',
    'Status',
    'Scheduled At',
    'Reach',
    'Views',
    'Likes',
    'Comments',
    'Shares',
    'Saves',
    'Engagement %',
  ];
  const rows = posts.map((p) => [
    `"${(p.title || '').replace(/"/g, '""')}"`,
    p.format,
    `"${p.platforms.join(', ')}"`,
    p.status,
    p.scheduledAt,
    p.reach,
    p.views,
    p.likes,
    p.comments,
    p.shares,
    p.saves,
    calcEngagementRate(p),
  ]);
  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `reachpulse-weekly-report-${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
