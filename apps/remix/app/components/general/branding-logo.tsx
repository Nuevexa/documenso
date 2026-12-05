import type { SVGAttributes } from 'react';

export type LogoProps = SVGAttributes<SVGSVGElement>;

// The Nuevexa wordmark is a raster image, so it is wrapped in an SVG to keep this component's
// props and sizing the same as Documenso's original vector logo.
export const BrandingLogo = ({ ...props }: LogoProps) => {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 316" role="img" aria-label="Nuevexa" {...props}>
      <image href="/static/nuevexa-logo.png" width="1200" height="316" className="dark:hidden" />
      <image href="/static/nuevexa-logo-white.png" width="1200" height="316" className="hidden dark:block" />
    </svg>
  );
};
