import React, { useState } from 'react';
import { Check, Copy, Download, X } from 'lucide-react';
import {
  BRAND_LOGO_IMAGE_PATH,
  BrandLogoMark,
  downloadBrandIconJpg,
  downloadBrandSvg,
} from './BrandLogo';

export type PlanId = 'starter' | 'growth' | 'agency';

interface PlanSpec {
  id: PlanId;
  name: string;
  audience: string;
  recommended?: boolean;
  monthlyInr: number;
  annualInr: number;
  monthlyUsd: number;
  annualUsd: number;
  summary: string;
  ctaLabel: string;
  limits: {
    channels: string;
    scheduledPosts: string;
    aiCaptions: string;
    aiReplies: string;
    autoReplyRules: string;
    channelAudits: string;
    weeklyReports: string;
    teamSeats: string;
    whiteLabel: string;
    support: string;
  };
}

const PLANS: PlanSpec[] = [
  {
    id: 'starter',
    name: 'Starter',
    audience: 'For solo creators testing the workflow',
    monthlyInr: 0,
    annualInr: 0,
    monthlyUsd: 0,
    annualUsd: 0,
    summary: 'Core scheduling calendar, basic analytics, and limited AI drafting to get consistent.',
    ctaLabel: 'Switch to Starter',
    limits: {
      channels: 'Up to 3 profiles (IG, FB, YT)',
      scheduledPosts: '15 posts / month',
      aiCaptions: '20 generations / month',
      aiReplies: '25 reply drafts / month',
      autoReplyRules: '2 active rules',
      channelAudits: '1 audit / month',
      weeklyReports: 'CSV export',
      teamSeats: '1 seat',
      whiteLabel: 'Not included',
      support: 'Community docs',
    },
  },
  {
    id: 'growth',
    name: 'Growth Pro',
    audience: 'For serious creators & YouTubers scaling reach',
    recommended: true,
    monthlyInr: 799,
    annualInr: 639,
    monthlyUsd: 12,
    annualUsd: 9,
    summary: 'Full peak-time auto-scheduling, high-volume AI copy & replies, and weekly audits.',
    ctaLabel: 'Choose Growth Pro',
    limits: {
      channels: 'Up to 9 profiles (3 brands)',
      scheduledPosts: 'Unlimited scheduled posts',
      aiCaptions: '300 generations / month',
      aiReplies: '500 reply drafts / month',
      autoReplyRules: '25 active rules',
      channelAudits: '12 audits / month',
      weeklyReports: 'AI Brief + PDF & CSV',
      teamSeats: '3 seats',
      whiteLabel: 'Not included',
      support: 'Email support (24h)',
    },
  },
  {
    id: 'agency',
    name: 'Agency Scale',
    audience: 'For social media agencies & multi-brand teams',
    monthlyInr: 2499,
    annualInr: 1999,
    monthlyUsd: 39,
    annualUsd: 29,
    summary: 'Unlimited client calendars, custom white-label reports, and priority onboarding.',
    ctaLabel: 'Choose Agency Scale',
    limits: {
      channels: 'Up to 30 profiles (10 brands)',
      scheduledPosts: 'Unlimited scheduled posts',
      aiCaptions: 'Unlimited fair-use',
      aiReplies: 'Unlimited fair-use',
      autoReplyRules: 'Unlimited rules',
      channelAudits: 'Unlimited audits',
      weeklyReports: 'White-label PDF & CSV',
      teamSeats: '10 seats',
      whiteLabel: 'Custom logo on reports',
      support: 'Priority chat & call',
    },
  },
];

const MATRIX_ROWS: { key: keyof PlanSpec['limits']; label: string }[] = [
  { key: 'channels', label: 'Connected Channels' },
  { key: 'scheduledPosts', label: 'Scheduled Posts' },
  { key: 'aiCaptions', label: 'AI Caption Generations' },
  { key: 'aiReplies', label: 'AI Comment Replies' },
  { key: 'autoReplyRules', label: 'Auto-Reply Rules' },
  { key: 'channelAudits', label: 'AI Channel Audits' },
  { key: 'weeklyReports', label: 'Weekly Reports' },
  { key: 'teamSeats', label: 'Team Seats' },
  { key: 'whiteLabel', label: 'White-Label Reports' },
  { key: 'support', label: 'Support SLA' },
];

const BRAND_COLORS = [
  { name: 'Deep Slate', hex: '#0F172A', role: 'Primary ink & logo base' },
  { name: 'Signal Blue', hex: '#2563EB', role: 'Play mark & key CTAs' },
  { name: 'Studio Canvas', hex: '#F8F9FB', role: 'Clean workspace background' },
  { name: 'Growth Green', hex: '#16A34A', role: 'Positive reach & active state' },
];

interface PlansAndBrandViewProps {
  activePlan: PlanId;
  onSelectActivePlan: (plan: PlanId) => void;
}

export function PlansAndBrandView({ activePlan, onSelectActivePlan }: PlansAndBrandViewProps) {
  const [billing, setBilling] = useState<'monthly' | 'annual'>('annual');
  const [currency, setCurrency] = useState<'INR' | 'USD'>('INR');
  const [checkoutPlan, setCheckoutPlan] = useState<PlanSpec | null>(null);
  const [customerEmail, setCustomerEmail] = useState('');
  const [brandNote, setBrandNote] = useState('');
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [iconFailed, setIconFailed] = useState(false);

  const formatPrice = (plan: PlanSpec) => {
    const amount =
      currency === 'INR'
        ? billing === 'annual'
          ? plan.annualInr
          : plan.monthlyInr
        : billing === 'annual'
        ? plan.annualUsd
        : plan.monthlyUsd;
    if (amount === 0) return currency === 'INR' ? '₹0' : '$0';
    return currency === 'INR' ? `₹${amount.toLocaleString('en-IN')}` : `$${amount}`;
  };

  const handleCopy = (val: string, label: string) => {
    navigator.clipboard.writeText(val).catch(() => {});
    setCopiedHex(val);
    setBrandNote(`${label} copied.`);
    setTimeout(() => {
      setCopiedHex(null);
      setBrandNote('');
    }, 2000);
  };

  const handleConfirmPlanPreview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkoutPlan) return;
    onSelectActivePlan(checkoutPlan.id);
    setBrandNote(
      `Workspace preview switched to ${checkoutPlan.name}. Connect Razorpay or Stripe to accept live customer payments.`
    );
    setCheckoutPlan(null);
    setCustomerEmail('');
    setTimeout(() => setBrandNote(''), 5000);
  };

  return (
    <div className="space-y-8">
      {/* Section 1: Paid Plans & Billing Controls */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h2 className="text-xl font-semibold text-slate-900 tracking-tight">
              Simple, transparent plans for creators &amp; agencies
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Ready-to-sell subscription tiers for ReachPulse. Switch between INR and USD or test any tier
              inside this workspace.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['monthly', 'annual'] as const).map((cycle) => (
                <button
                  key={cycle}
                  type="button"
                  onClick={() => setBilling(cycle)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                    billing === cycle ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  {cycle === 'monthly' ? 'Monthly' : 'Annual · Save 20%'}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['INR', 'USD'] as const).map((curr) => (
                <button
                  key={curr}
                  type="button"
                  onClick={() => setCurrency(curr)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                    currency === curr ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  {curr === 'INR' ? 'INR ₹' : 'USD $'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {brandNote && (
          <div className="bg-blue-50 border border-blue-200 text-blue-900 text-xs font-medium px-4 py-2.5 rounded-lg flex items-center justify-between">
            <span>{brandNote}</span>
            <button type="button" onClick={() => setBrandNote('')} className="cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 3 Pricing Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
          {PLANS.map((plan) => {
            const isCurrent = activePlan === plan.id;
            return (
              <div
                key={plan.id}
                className={`bg-white rounded-xl p-6 flex flex-col justify-between gap-6 border ${
                  plan.recommended ? 'border-[#2563EB]' : 'border-slate-200'
                }`}
              >
                <div className="space-y-4">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-lg font-semibold text-slate-900">{plan.name}</h3>
                      {plan.recommended && (
                        <span className="text-xs font-medium text-[#2563EB]">Recommended</span>
                      )}
                      {isCurrent && !plan.recommended && (
                        <span className="text-xs font-medium text-emerald-700">Current plan</span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500">{plan.audience}</p>
                  </div>

                  <div className="pt-2 border-t border-slate-100">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-3xl font-semibold text-slate-900 font-mono tabular-nums">
                        {formatPrice(plan)}
                      </span>
                      <span className="text-xs text-slate-500">
                        / month{billing === 'annual' && plan.monthlyInr > 0 ? ' (billed yearly)' : ''}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-2 leading-relaxed">{plan.summary}</p>
                  </div>

                  <ul className="space-y-2.5 text-xs text-slate-700 pt-2">
                    <li className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>{plan.limits.channels}</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>{plan.limits.scheduledPosts}</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>AI Captions: {plan.limits.aiCaptions}</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>Auto-Reply: {plan.limits.autoReplyRules}</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>Audits: {plan.limits.channelAudits}</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>Reports: {plan.limits.weeklyReports}</span>
                    </li>
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => setCheckoutPlan(plan)}
                  className={`w-full py-2.5 px-4 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                    isCurrent
                      ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      : plan.recommended
                      ? 'bg-[#2563EB] text-white hover:bg-blue-700'
                      : 'bg-slate-900 text-white hover:bg-slate-800'
                  }`}
                >
                  {isCurrent ? 'Active Plan (Manage)' : plan.ctaLabel}
                </button>
              </div>
            );
          })}
        </div>

        {/* Comparison Matrix */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h3 className="text-base font-semibold text-slate-900">Plan Limits Comparison</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Concrete quotas designed for sustainable AI API margins when selling to customers
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="text-left py-3 px-5">Feature</th>
                  <th className="text-left py-3 px-4">Starter</th>
                  <th className="text-left py-3 px-4 text-[#2563EB]">Growth Pro</th>
                  <th className="text-left py-3 px-5">Agency Scale</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {MATRIX_ROWS.map((row) => (
                  <tr key={row.key}>
                    <td className="py-3 px-5 font-medium text-slate-800">{row.label}</td>
                    <td className="py-3 px-4 text-slate-600">{PLANS[0].limits[row.key]}</td>
                    <td className="py-3 px-4 text-slate-900 font-medium">{PLANS[1].limits[row.key]}</td>
                    <td className="py-3 px-5 text-slate-700">{PLANS[2].limits[row.key]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Section 2: Commercial Brand Identity & Logo Kit */}
      <section className="space-y-5 pt-2 border-t border-slate-200">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 tracking-tight">
            Brand Identity &amp; Sellable Logo Kit
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Official name, app store icon, scalable SVG logos, color tokens, and positioning taglines for
            selling ReachPulse.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* App Store / APK Icon Showcase */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <p className="text-xs font-medium text-slate-500">App Store / Android APK Icon</p>
              <div className="flex items-center gap-4">
                {iconFailed ? (
                  <BrandLogoMark size={88} />
                ) : (
                  <img
                    src={BRAND_LOGO_IMAGE_PATH}
                    alt="ReachPulse official app icon"
                    referrerPolicy="no-referrer"
                    onError={() => setIconFailed(true)}
                    className="w-[88px] h-[88px] rounded-2xl object-cover border border-slate-200 shrink-0"
                  />
                )}
                <div className="space-y-1">
                  <h3 className="text-lg font-bold text-slate-900">ReachPulse</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Play triangle + upward pulse line representing video reach &amp; creator growth.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={downloadBrandIconJpg}
                className="inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Icon JPG
              </button>
              <button
                type="button"
                onClick={() => downloadBrandSvg('dark')}
                className="inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Logo SVG
              </button>
            </div>
          </div>

          {/* Light & Dark Lockups */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <p className="text-xs font-medium text-slate-500">Horizontal Wordmark Lockups</p>

            <div className="rounded-xl border border-slate-200 bg-white px-5 py-6 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <BrandLogoMark size={34} />
                <div>
                  <p className="text-lg font-bold text-slate-900 leading-none">ReachPulse</p>
                  <p className="text-[11px] text-slate-500 mt-1">Publish smarter. Grow faster.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => downloadBrandSvg('light')}
                className="text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                SVG
              </button>
            </div>

            <div className="rounded-xl bg-[#0F172A] px-5 py-6 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <BrandLogoMark size={34} />
                <div>
                  <p className="text-lg font-bold text-white leading-none">ReachPulse</p>
                  <p className="text-[11px] text-slate-400 mt-1">Publish smarter. Grow faster.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => downloadBrandSvg('dark')}
                className="text-xs font-medium text-slate-300 hover:text-white cursor-pointer"
              >
                SVG
              </button>
            </div>
          </div>

          {/* Colors & Positioning */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <p className="text-xs font-medium text-slate-500">Color System &amp; Selling Angles</p>
            <div className="space-y-2.5">
              {BRAND_COLORS.map((c) => (
                <div key={c.hex} className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-6 h-6 rounded-md border border-slate-200 shrink-0"
                      style={{ backgroundColor: c.hex }}
                    />
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 truncate">{c.name}</p>
                      <p className="text-[11px] text-slate-500 truncate">{c.role}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(c.hex, c.name)}
                    className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-600 hover:text-slate-900 cursor-pointer shrink-0"
                  >
                    {copiedHex === c.hex ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    {c.hex}
                  </button>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-1 text-xs text-slate-600">
              <p className="font-medium text-slate-800">Suggested Domains &amp; Handles</p>
              <p className="font-mono text-[11px] text-slate-600">
                reachpulse.app · getreachpulse.com · @reachpulse
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Checkout / Upgrade Preview Modal */}
      {checkoutPlan && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4"
          onClick={() => setCheckoutPlan(null)}
        >
          <form
            onSubmit={handleConfirmPlanPreview}
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">
                  {checkoutPlan.name} Plan Summary
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">{checkoutPlan.audience}</p>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutPlan(null)}
                className="p-1 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-4 space-y-1.5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Billing Cycle</span>
                <span className="font-medium capitalize text-slate-900">{billing}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Price</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {formatPrice(checkoutPlan)} / month
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-500 pt-1.5 border-t border-slate-200/70">
                <span>AI Captions Included</span>
                <span>{checkoutPlan.limits.aiCaptions}</span>
              </div>
            </div>

            <label className="block space-y-1 text-xs">
              <span className="font-medium text-slate-700">Customer Billing Email</span>
              <input
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="creator@domain.com"
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#2563EB]"
              />
            </label>

            <p className="text-[11px] text-slate-500 leading-relaxed">
              This preview updates your active plan label without charging a card. When launching
              publicly, connect Razorpay (India/UPI) or Stripe (global cards) webhooks to activate
              live subscription billing.
            </p>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setCheckoutPlan(null)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                Apply {checkoutPlan.name} Preview
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
