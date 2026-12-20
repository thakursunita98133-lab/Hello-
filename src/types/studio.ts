export type Platform = 'instagram' | 'facebook' | 'youtube';
export type PostFormat = 'Reel' | 'Short' | 'Long Video' | 'Carousel' | 'Post' | 'Live';
export type PostStatus = 'draft' | 'scheduled' | 'published';
export type ReplyMode = 'Instant Reply' | 'DM Prompt' | 'Pin & Reply' | 'Hold for Review';
export type HealthLabel = 'Needs Immediate Fix' | 'Solid Foundation' | 'Ready to Scale';

export type WorkspaceTab =
  | 'dashboard'
  | 'compose'
  | 'calendar'
  | 'analytics'
  | 'autoreply'
  | 'audit'
  | 'reports'
  | 'plans';

export interface ChannelProfile {
  id: string;
  ownerId: string;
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
  connected: boolean;
}

export interface ScheduledPost {
  id: string;
  ownerId: string;
  title: string;
  topic: string;
  format: PostFormat;
  platforms: Platform[];
  status: PostStatus;
  scheduledAt: string; // ISO local datetime string YYYY-MM-DDTHH:mm
  peakSlotReason: string;
  thumbnailUrl: string;
  instagramCaption: string;
  facebookCaption: string;
  youtubeTitle: string;
  youtubeDescription: string;
  hashtags: string[];
  reach: number;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  saves: number;
}

export interface AutoReplyRule {
  id: string;
  ownerId: string;
  name: string;
  platform: Platform | 'all';
  keywords: string[];
  replyTemplate: string;
  mode: ReplyMode;
  active: boolean;
  triggerCount: number;
}

export interface AuditProblem {
  platform: Platform | 'all';
  severity: 'High Impact' | 'Medium' | 'Quick Win';
  title: string;
  diagnosis: string;
  fixSteps: string[];
}

export interface ChannelAudit {
  id: string;
  ownerId: string;
  primaryGoal: string;
  language: string;
  overallHealthLabel: HealthLabel;
  executiveSummary: string;
  weeklyScheduleAdvice: string;
  problems: AuditProblem[];
  contentAngles: string[];
  completedSteps: string[];
  createdAtLabel?: string;
}

export interface SampleComment {
  id: string;
  platform: Platform;
  author: string;
  text: string;
  postTitle: string;
  timeAgo: string;
}

export interface AiCaptionResponse {
  hookIdeas: string[];
  instagram: { caption: string; hashtags: string[]; cta: string };
  facebook: { caption: string; hashtags: string[]; cta: string };
  youtube: { title: string; description: string; tags: string[]; cta: string };
  reachTip: string;
}

export interface AiReplyResponse {
  sentiment: 'Positive' | 'Question' | 'Lead' | 'Critique' | 'Neutral';
  replies: { label: string; text: string; goal: string }[];
  suggestedKeywords: string[];
}

export interface AiWeeklyReportResponse {
  headline: string;
  wins: string[];
  watchouts: string[];
  nextWeekPlan: string[];
}

export interface AccountScanContext {
  profileUrl: string;
  bio: string;
  recentContentNotes: string;
}

export interface DeepScanSource {
  url: string;
  title?: string;
}

export interface DeepScanMetricAssessment {
  metric: string;
  value: string;
  status: 'Weak' | 'Average' | 'Strong';
  insight: string;
}

export interface DeepScanProblem {
  severity: 'High Impact' | 'Medium' | 'Quick Win';
  category: string;
  title: string;
  whyItHurts: string;
  exactFixSteps: string[];
  expectedImpact: string;
}

export interface DeepScanWeekPlan {
  week: string;
  focus: string;
  actions: string[];
}

export interface DeepScanContentIdea {
  title: string;
  format: string;
  hook: string;
  whyItWorks: string;
}

export interface DeepScanResult {
  channelId: string;
  handle: string;
  platform: Platform;
  scannedAtLabel: string;
  language: string;
  usedWebSearch: boolean;
  overallHealthLabel: HealthLabel;
  accountSummary: string;
  keyMetricsAssessment: DeepScanMetricAssessment[];
  problems: DeepScanProblem[];
  first30DaysPlan: DeepScanWeekPlan[];
  contentIdeas: DeepScanContentIdea[];
  sources: DeepScanSource[];
}

