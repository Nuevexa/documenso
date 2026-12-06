import type { SVGAttributes } from 'react';

export type LogoProps = SVGAttributes<SVGSVGElement>;

export const BrandingLogoIcon = ({ ...props }: LogoProps) => {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="33 33 446 446" role="img" aria-label="Nuevexa" {...props}>
      <defs>
        <linearGradient id="nvx-icon-left" gradientUnits="userSpaceOnUse" x1="40" y1="60" x2="256" y2="256">
          <stop offset="0" stopColor="#16143A" />
          <stop offset="0.6" stopColor="#3B3690" />
          <stop offset="1" stopColor="#8F86FF" />
        </linearGradient>
        <linearGradient id="nvx-icon-right" gradientUnits="userSpaceOnUse" x1="256" y1="256" x2="479" y2="400">
          <stop offset="0" stopColor="#0F0E2B" />
          <stop offset="1" stopColor="#2B2875" />
        </linearGradient>
        <linearGradient id="nvx-icon-corner" gradientUnits="userSpaceOnUse" x1="369" y1="146" x2="479" y2="33">
          <stop offset="0" stopColor="#F2F2F7" />
          <stop offset="1" stopColor="#B9B8CC" />
        </linearGradient>
      </defs>
      <path fill="url(#nvx-icon-left)" d="M33 33A223 223 0 0 1 256 256L143 366A223 223 0 0 0 33 173.7Z" />
      <path fill="#1F1D58" d="M33 366H143A110 110 0 0 1 33 476Z" />
      <path fill="url(#nvx-icon-right)" d="M479 479A223 223 0 0 1 256 256L369 146A223 223 0 0 0 479 338.3Z" />
      <path fill="url(#nvx-icon-corner)" d="M479 146H369A110 110 0 0 1 479 36Z" />
    </svg>
  );
};
