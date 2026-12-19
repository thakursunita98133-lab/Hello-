import { AutoReplyRule, ChannelProfile, SampleComment, ScheduledPost } from '../types/studio';
import { toLocalDateTimeInput } from './peakTiming';

export const STUDIO_THUMBNAILS = {
  reel: '/src/assets/images/thumb_reel_studio_1797666679780.jpg',
  youtube: '/src/assets/images/thumb_youtube_desk_1797666658197.jpg',
  facebook: '/src/assets/images/thumb_facebook_live_1797666659805.jpg',
} as const;

function offsetDateTime(daysOffset: number, hour: number, minute: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  d.setHours(hour, minute, 0, 0);
  return toLocalDateTimeInput(d);
}

export function createStarterChannels(ownerId = 'demo'): ChannelProfile[] {
  return [
    {
      id: 'ch-instagram',
      ownerId,
      platform: 'instagram',
      handle: '@creatorpulse.in',
      niche: 'Tech, Productivity & Creator Growth',
      followers: 24800,
      avgViews: 11200,
      postsPerWeek: 3,
      engagementRate: 3.1,
      avgWatchRetention: 41,
      replySpeedHours: 9,
      mainIssue: 'Reels start slow in first 2 seconds and views flatten after 2K.',
      connected: true,
    },
    {
      id: 'ch-facebook',
      ownerId,
      platform: 'facebook',
      handle: 'CreatorPulse India',
      niche: 'Tech Tips & Community Q&A',
      followers: 18400,
      avgViews: 4900,
      postsPerWeek: 2,
      engagementRate: 1.9,
      avgWatchRetention: 34,
      replySpeedHours: 14,
      mainIssue: 'Cross-posted Reels get very few comments and shares on Facebook Page.',
      connected: true,
    },
    {
      id: 'ch-youtube',
      ownerId,
      platform: 'youtube',
      handle: '@CreatorPulseStudio',
      niche: 'Creator Gear, Editing & Tutorials',
      followers: 14200,
      avgViews: 8600,
      postsPerWeek: 1,
      engagementRate: 4.4,
      avgWatchRetention: 48,
      replySpeedHours: 6,
      mainIssue: 'Long-form CTR stays around 3.2% and upload consistency drops every alternate week.',
      connected: true,
    },
  ];
}

export function createStarterPosts(ownerId = 'demo'): ScheduledPost[] {
  return [
    {
      id: 'post-ig-hook-reel',
      ownerId,
      title: '3 Smartphone Framing Mistakes Killing Reel Reach',
      topic: 'Explain the top 3 quick phone tripod framing and lighting fixes that lift watch retention.',
      format: 'Reel',
      platforms: ['instagram', 'youtube'],
      status: 'published',
      scheduledAt: offsetDateTime(-3, 18, 30),
      peakSlotReason: 'Peak Instagram + YouTube activity (95/100 index) on Wed at 6:30 PM',
      thumbnailUrl: STUDIO_THUMBNAILS.reel,
      instagramCaption:
        'Aapki Reel content accha hone ke baad bhi 500 views par ruk jaati hai? Ye 3 smartphone framing mistakes aaj hi fix karein.\n\n1. Window light ko back ki jagah 45-degree side par rakhein.\n2. Lens ko eye-level par set karein.\n3. First 2 seconds me motion ya direct hook rakhein.\n\nSave this checklist for your next shoot.',
      facebookCaption:
        'Creator friends — aap shooting ke waqt sabse zyada struggle framing me karte ho ya lighting me? Ye 3 quick phone fixes try karke dekhein.',
      youtubeTitle: '3 Phone Framing Fixes for Higher Shorts Retention',
      youtubeDescription:
        'Simple overhead and tripod lighting fixes you can apply in 5 minutes without buying expensive studio gear.',
      hashtags: ['#CreatorTips', '#ReelsGrowth', '#PhoneFilming', '#VideoEditing', '#ContentCreator'],
      reach: 28400,
      views: 34200,
      likes: 1840,
      comments: 142,
      shares: 390,
      saves: 810,
    },
    {
      id: 'post-yt-desk-tour',
      ownerId,
      title: 'Minimal YouTube Audio & Desk Setup Under ₹25K',
      topic: 'Complete breakdown of microphone placement, diffused light, and clean acoustic layout for creators.',
      format: 'Long Video',
      platforms: ['youtube', 'facebook'],
      status: 'published',
      scheduledAt: offsetDateTime(-5, 19, 0),
      peakSlotReason: 'Peak YouTube evening session (96/100 index) at 7:00 PM',
      thumbnailUrl: STUDIO_THUMBNAILS.youtube,
      instagramCaption:
        'Budget YouTube studio setup jo clean audio aur cinematic frame dono de. Full gear checklist bio me hai.',
      facebookCaption:
        'Agar aap apna YouTube ya podcast desk setup upgrade kar rahe ho, sabse pehle camera nahi — audio par invest karo. Is video me complete breakdown hai.',
      youtubeTitle: 'Clean YouTube Desk & Audio Setup Under ₹25,000',
      youtubeDescription:
        'Learn how to build a crisp, distraction-free YouTube desk with proper boom mic distance, soft key light, and clean cable routing.',
      hashtags: ['#YouTubeSetup', '#CreatorStudio', '#AudioTips', '#BudgetGear', '#TechHindi'],
      reach: 19600,
      views: 22900,
      likes: 1290,
      comments: 98,
      shares: 215,
      saves: 460,
    },
    {
      id: 'post-fb-qa-live',
      ownerId,
      title: 'Live Q&A: Fix Dead Reach Across IG, FB & YT',
      topic: 'Interactive creator session answering audience questions about algorithm resets, hooks, and posting frequency.',
      format: 'Live',
      platforms: ['facebook', 'youtube'],
      status: 'scheduled',
      scheduledAt: offsetDateTime(1, 18, 30),
      peakSlotReason: 'Peak Facebook + YouTube overlap (91/100 index) at 6:30 PM',
      thumbnailUrl: STUDIO_THUMBNAILS.facebook,
      instagramCaption:
        'Kal shaam 6:30 PM milte hain Live Q&A me! Apna channel handle comments me drop karein — live review karenge.',
      facebookCaption:
        'Live Creator Clinic: Agar aapke Facebook Page ya YouTube channel par reach drop ho rahi hai, toh kal shaam 6:30 PM apna question poochein.',
      youtubeTitle: 'LIVE Channel Audit: Fixing Low Reach & Retention',
      youtubeDescription:
        'Join the live session for real-time audits of Instagram Reels, Facebook videos, and YouTube Shorts/long-form channels.',
      hashtags: ['#LiveQA', '#SocialMediaAudit', '#ChannelGrowth', '#CreatorCommunity'],
      reach: 0,
      views: 0,
      likes: 0,
      comments: 0,
      shares: 0,
      saves: 0,
    },
    {
      id: 'post-multi-carousel',
      ownerId,
      title: '7-Day Cross-Platform Posting Blueprint',
      topic: 'Step-by-step calendar template showing how to repurpose 1 YouTube video into 3 Reels and 2 Facebook posts.',
      format: 'Carousel',
      platforms: ['instagram', 'facebook'],
      status: 'scheduled',
      scheduledAt: offsetDateTime(3, 21, 0),
      peakSlotReason: 'Peak evening scroll window (93/100 index) at 9:00 PM',
      thumbnailUrl: STUDIO_THUMBNAILS.reel,
      instagramCaption:
        '1 YouTube video = 5 high-reach posts across Instagram & Facebook. Swipe karke 7-day repurposing blueprint save karein.',
      facebookCaption:
        'Roz naya shoot karna zaroori nahi hai. Ek strong long video ko 5 short formats me convert karne ka simple formula yahan dekhein.',
      youtubeTitle: 'How to Turn 1 Video Into 5 Weekly Posts',
      youtubeDescription: 'Weekly repurposing workflow for creators managing Instagram, Facebook, and YouTube.',
      hashtags: ['#ContentCalendar', '#Repurposing', '#SocialStrategy', '#CreatorWorkflow'],
      reach: 0,
      views: 0,
      likes: 0,
      comments: 0,
      shares: 0,
      saves: 0,
    },
    {
      id: 'post-draft-mic',
      ownerId,
      title: '5 Second Hook Formula That Doubles Watch Time',
      topic: 'Draft Short comparing weak intro vs pattern-interrupt visual hook for Hindi tech creators.',
      format: 'Short',
      platforms: ['instagram', 'facebook', 'youtube'],
      status: 'draft',
      scheduledAt: offsetDateTime(4, 18, 30),
      peakSlotReason: 'Draft — click Auto-Optimize to assign highest available peak window',
      thumbnailUrl: STUDIO_THUMBNAILS.youtube,
      instagramCaption: 'Log "Hello guys welcome back" par swipe kar dete hain. Ye 3-line hook formula try karo.',
      facebookCaption: 'Video ka pehla 3 second hi decide karta hai reach upar jayegi ya neeche. Aapka favorite hook kya hai?',
      youtubeTitle: 'Stop Saying Welcome Back (Use This 3-Second Hook)',
      youtubeDescription: 'Three tested visual and verbal hook templates to hold viewers past the 5-second drop-off.',
      hashtags: ['#VideoHooks', '#RetentionTips', '#ShortsGrowth', '#YouTubeHindi'],
      reach: 0,
      views: 0,
      likes: 0,
      comments: 0,
      shares: 0,
      saves: 0,
    },
  ];
}

export function createStarterRules(ownerId = 'demo'): AutoReplyRule[] {
  return [
    {
      id: 'rule-link-dm',
      ownerId,
      name: 'Send Resource & Gear Link',
      platform: 'instagram',
      keywords: ['link', 'gear', 'setup', 'mic', 'send'],
      replyTemplate:
        'Thank you for asking! Setup list & direct links maine aapko DM kar diye hain — ek baar Requests folder check kar lena.',
      mode: 'DM Prompt',
      active: true,
      triggerCount: 84,
    },
    {
      id: 'rule-price-info',
      ownerId,
      name: 'Course & Workshop Inquiry',
      platform: 'all',
      keywords: ['price', 'fees', 'course', 'join', 'details'],
      replyTemplate:
        'Great question! Next batch ki details & syllabus humne pinned comment me share ki hai. Aap kis platform par grow karna chahte ho — IG, FB ya YT?',
      mode: 'Pin & Reply',
      active: true,
      triggerCount: 47,
    },
    {
      id: 'rule-collab-review',
      ownerId,
      name: 'Brand Collaboration Hold',
      platform: 'youtube',
      keywords: ['collab', 'sponsor', 'brand', 'promotion', 'email'],
      replyTemplate:
        'Thanks for reaching out! Please share campaign brief on our business email listed in the About section.',
      mode: 'Hold for Review',
      active: true,
      triggerCount: 19,
    },
  ];
}

export const SAMPLE_COMMENTS: SampleComment[] = [
  {
    id: 'c1',
    platform: 'instagram',
    author: '@rohan.edits',
    text: 'Bhai is mic aur tripod ka link bhej do please!',
    postTitle: '3 Smartphone Framing Mistakes Killing Reel Reach',
    timeAgo: '12m ago',
  },
  {
    id: 'c2',
    platform: 'facebook',
    author: 'Priya Verma',
    text: 'Mere Facebook page par 2 weeks se reach 150 par atak gayi hai, kaise improve karu?',
    postTitle: 'Live Q&A: Fix Dead Reach Across IG, FB & YT',
    timeAgo: '28m ago',
  },
  {
    id: 'c3',
    platform: 'youtube',
    author: 'Aman Tech Notes',
    text: 'Awesome audio clarity! Next workshop ka price aur join details kya hain?',
    postTitle: 'Minimal YouTube Audio & Desk Setup Under ₹25K',
    timeAgo: '1h ago',
  },
  {
    id: 'c4',
    platform: 'youtube',
    author: 'Meera Kapoor',
    text: 'We would love to discuss a brand collab for our upcoming camera lens launch.',
    postTitle: 'Minimal YouTube Audio & Desk Setup Under ₹25K',
    timeAgo: '3h ago',
  },
];

export const WEEKLY_TREND_DATA = [
  { day: 'Mon', instagram: 3200, facebook: 1400, youtube: 2600 },
  { day: 'Tue', instagram: 4100, facebook: 1750, youtube: 2900 },
  { day: 'Wed', instagram: 6800, facebook: 2200, youtube: 4400 },
  { day: 'Thu', instagram: 5200, facebook: 2450, youtube: 3900 },
  { day: 'Fri', instagram: 7400, facebook: 2900, youtube: 5100 },
  { day: 'Sat', instagram: 6100, facebook: 2100, youtube: 4600 },
  { day: 'Sun', instagram: 5600, facebook: 1900, youtube: 4200 },
];
