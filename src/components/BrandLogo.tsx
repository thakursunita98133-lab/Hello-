export const BRAND_LOGO_IMAGE_PATH = '/src/assets/images/reachpulse_logo_mark_1797668967482.jpg';

export function getBrandSvgString(theme: 'dark' | 'light' = 'dark'): string {
  const bg = theme === 'dark' ? '#0F172A' : '#FFFFFF';
  const strokeAccent = theme === 'dark' ? '#FFFFFF' : '#0F172A';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" fill="none">
  <rect width="128" height="128" rx="28" fill="${bg}"/>
  <path d="M40 31C40 26.8 44.6 24.2 48.2 26.4L94 54.4C97.4 56.5 97.4 61.5 94 63.6L48.2 91.6C44.6 93.8 40 91.2 40 87V31Z" fill="#2563EB"/>
  <path d="M24 68H42L52 49L63 81L74 44L84 68H96L106 54" stroke="${strokeAccent}" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;
}

export function downloadBrandSvg(theme: 'dark' | 'light' = 'dark'): void {
  const svg = getBrandSvgString(theme);
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `reachpulse-logo-${theme}.svg`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadBrandIconJpg(): void {
  const a = document.createElement('a');
  a.href = BRAND_LOGO_IMAGE_PATH;
  a.download = 'reachpulse-app-icon.jpg';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export function BrandLogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 128 128"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
      aria-hidden="true"
    >
      <rect width="128" height="128" rx="28" fill="#0F172A" />
      <path
        d="M40 31C40 26.8 44.6 24.2 48.2 26.4L94 54.4C97.4 56.5 97.4 61.5 94 63.6L48.2 91.6C44.6 93.8 40 91.2 40 87V31Z"
        fill="#2563EB"
      />
      <path
        d="M24 68H42L52 49L63 81L74 44L84 68H96L106 54"
        stroke="#FFFFFF"
        strokeWidth="6.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
