import React from 'react';
import { Camera, Clapperboard, Globe } from 'lucide-react';
import { Platform } from '../types/studio';

export const PLATFORM_META: Record<
  Platform,
  { name: string; short: string; color: string; stroke: string; subtleBg: string }
> = {
  instagram: {
    name: 'Instagram',
    short: 'IG',
    color: 'text-[#C13584]',
    stroke: '#C13584',
    subtleBg: 'bg-[#C13584]/10',
  },
  facebook: {
    name: 'Facebook',
    short: 'FB',
    color: 'text-[#1877F2]',
    stroke: '#1877F2',
    subtleBg: 'bg-[#1877F2]/10',
  },
  youtube: {
    name: 'YouTube',
    short: 'YT',
    color: 'text-[#DC2626]',
    stroke: '#DC2626',
    subtleBg: 'bg-[#DC2626]/10',
  },
};

export function PlatformIcon({ platform, className = 'w-4 h-4' }: { platform: Platform; className?: string }) {
  if (platform === 'instagram') return <Camera className={`${className} ${PLATFORM_META.instagram.color}`} />;
  if (platform === 'facebook') return <Globe className={`${className} ${PLATFORM_META.facebook.color}`} />;
  return <Clapperboard className={`${className} ${PLATFORM_META.youtube.color}`} />;
}

export function PlatformTextList({ platforms }: { platforms: Platform[] }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-slate-600">
      {platforms.map((p, idx) => (
        <React.Fragment key={p}>
          {idx > 0 && (
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
          )}
          <span className={`font-medium ${PLATFORM_META[p].color}`}>{PLATFORM_META[p].name}</span>
        </React.Fragment>
      ))}
    </span>
  );
}

export function ThumbnailFrame({
  src,
  alt,
  className = 'w-full h-36',
}: {
  src?: string;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = React.useState(false);

  if (!src || failed) {
    return (
      <div
        className={`${className} bg-gradient-to-br from-slate-100 via-slate-200/70 to-slate-100 flex items-center justify-center rounded-lg border border-slate-200/80 text-slate-400`}
        aria-label={alt}
      >
        <Clapperboard className="w-6 h-6" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${className} object-cover rounded-lg border border-slate-200/60`}
    />
  );
}
