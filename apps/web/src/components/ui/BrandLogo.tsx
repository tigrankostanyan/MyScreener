import React, { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';
import { useSiteBranding } from '@/providers/SiteBrandingProvider';

export type BrandLockup = 'horizontal' | 'stacked' | 'symbol' | 'wordmark';
export type BrandTheme = 'dark' | 'light' | 'white' | 'blue' | 'black';

interface BrandLogoProps {
  lockup?: BrandLockup;
  theme?: BrandTheme;
  size?: number;
  responsive?: boolean;
  className?: string;
  alt?: string;
  priority?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  lockup = 'horizontal',
  size,
  className = '',
  alt,
  priority = false,
}) => {
  const { site } = useSiteBranding();
  const [imgError, setImgError] = useState(false);

  const rawLogoUrl = site?.logoUrl?.trim() || null;
  const logoUrl =
    rawLogoUrl && site?.updatedAt && !rawLogoUrl.startsWith('data:') && !rawLogoUrl.startsWith('blob:')
      ? `${rawLogoUrl}${rawLogoUrl.includes('?') ? '&' : '?'}v=${site.updatedAt}`
      : rawLogoUrl;
  const brandName = site?.siteName || alt || 'MyScreener';

  useEffect(() => {
    setImgError(false);
  }, [logoUrl]);

  const height = size || (lockup === 'stacked' ? 64 : lockup === 'symbol' ? 36 : 32);
  const hasImage = Boolean(logoUrl) && !imgError;

  if (lockup === 'wordmark') {
    return (
      <span
        className={`inline-flex items-center font-bold tracking-tight text-white select-none ${className}`}
        style={{ fontSize: Math.max(14, Math.round(height * 0.72)) }}
      >
        {brandName}
      </span>
    );
  }

  if (lockup === 'symbol') {
    return (
      <div
        className={`inline-flex items-center justify-center rounded-lg overflow-hidden select-none shrink-0 ${
          hasImage ? '' : 'bg-[#0D2440] border border-dashed border-[#24C4E8]/35 text-[#4A6A84]'
        } ${className}`}
        style={{ width: height, height }}
        title={hasImage ? brandName : 'No logo uploaded'}
      >
        {hasImage ? (
          <img
            src={logoUrl!}
            alt={brandName}
            loading={priority ? 'eager' : 'lazy'}
            onError={() => setImgError(true)}
            className="w-full h-full object-contain pointer-events-none"
          />
        ) : (
          <ImageOff size={Math.max(12, Math.round(height * 0.45))} />
        )}
      </div>
    );
  }

  const isStacked = lockup === 'stacked';

  return (
    <div
      className={`inline-flex ${
        isStacked ? 'flex-col gap-1.5' : 'flex-row gap-2.5'
      } items-center select-none shrink-0 ${className}`}
    >
      <div
        className={`inline-flex items-center justify-center rounded-lg overflow-hidden shrink-0 ${
          hasImage
            ? ''
            : 'bg-[#0D2440] border border-dashed border-[#24C4E8]/35 text-[#4A6A84]'
        }`}
        style={{
          height,
          width: hasImage ? 'auto' : height,
          maxWidth: hasImage ? Math.round(height * 3.8) : height,
        }}
        title={hasImage ? brandName : 'No logo uploaded'}
      >
        {hasImage ? (
          <img
            src={logoUrl!}
            alt={brandName}
            loading={priority ? 'eager' : 'lazy'}
            onError={() => setImgError(true)}
            className="h-full w-auto max-w-full object-contain pointer-events-none"
          />
        ) : (
          <ImageOff size={Math.max(13, Math.round(height * 0.48))} />
        )}
      </div>

      {!hasImage && (
        <span
          className="font-bold tracking-tight text-white whitespace-nowrap leading-none"
          style={{ fontSize: Math.max(13, Math.round(height * 0.54)) }}
        >
          {brandName}
        </span>
      )}
    </div>
  );
};
