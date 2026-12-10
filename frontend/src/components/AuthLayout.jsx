import React, { useMemo } from 'react';
import Logo from './Logo';
import { useStore } from '../context/StoreContext';

const OrangeWave = ({ flip }) => (
  <svg
    viewBox="0 0 400 48"
    preserveAspectRatio="none"
    style={{ width: '100%', height: '42px', display: 'block', transform: flip ? 'scaleY(-1)' : 'none' }}
  >
    <path d="M0,16 C110,52 290,0 400,26 L400,48 L0,48 Z" fill="var(--auth-orange)" />
  </svg>
);

// Large monochrome-blue construction scene used as a background wash behind
// the logo and brand row in the header - crane, a building under
// construction, and a site worker checking a clipboard, plus a small sun
// accent in the brand orange.
const HeroIllustration = ({ className }) => (
  <svg viewBox="0 0 400 200" className={className} role="img" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
    <circle cx="350" cy="26" r="12" fill="var(--auth-orange)" opacity="0.85" />

    {/* crane */}
    <rect x="251" y="172" width="18" height="10" rx="1" fill="#1E3A6E" />
    <line x1="260" y1="175" x2="260" y2="36" stroke="#3D63A6" strokeWidth="5" />
    <line x1="170" y1="36" x2="392" y2="36" stroke="#3D63A6" strokeWidth="5" />
    <line x1="260" y1="36" x2="200" y2="52" stroke="#3D63A6" strokeWidth="3" />
    <line x1="260" y1="36" x2="320" y2="52" stroke="#3D63A6" strokeWidth="3" />
    <rect x="165" y="31" width="14" height="10" rx="1" fill="#1E3A6E" />
    <line x1="375" y1="36" x2="375" y2="86" stroke="#7EA0D8" strokeWidth="2" />
    <rect x="369" y="86" width="12" height="8" rx="1" fill="#1E3A6E" />

    {/* building under construction */}
    {[195, 207, 219, 231, 243, 255].map((x, i) => (
      <line key={x} x1={x} y1="170" x2={x} y2={150 - (i % 3) * 7} stroke="#AEC4EA" strokeWidth="2" />
    ))}
    <rect x="190" y="118" width="80" height="52" fill="#6E93CE" opacity="0.95" />
    {[0, 1].map((row) => [0, 1, 2, 3].map((col) => (
      <rect key={`${row}-${col}`} x={198 + col * 18} y={126 + row * 22} width="10" height="12" fill="#D9E6F7" opacity="0.85" />
    )))}
    <line x1="150" y1="175" x2="400" y2="175" stroke="#C9D7EC" strokeWidth="2" />

    {/* site worker with a clipboard */}
    <circle cx="328" cy="140" r="9" fill="#9FB9E6" />
    <rect x="316" y="131" width="24" height="6" rx="3" fill="#9FB9E6" />
    <rect x="318" y="149" width="20" height="28" rx="6" fill="#9FB9E6" />
    <rect x="319" y="177" width="7" height="16" fill="#86A3D9" />
    <rect x="330" y="177" width="7" height="16" fill="#86A3D9" />
    <rect x="337" y="155" width="13" height="17" rx="1.5" fill="#D9E6F7" stroke="#86A3D9" strokeWidth="1" />
  </svg>
);

// Faint skyline watermark behind the bottom of the page, echoing the header
// illustration as a closing bookend.
const SkylineWatermark = ({ className }) => {
  const bars = [
    { x: 0, w: 40, h: 30 }, { x: 44, w: 30, h: 45 }, { x: 78, w: 35, h: 25 },
    { x: 117, w: 45, h: 50 }, { x: 166, w: 30, h: 20 }, { x: 200, w: 40, h: 35 },
    { x: 244, w: 25, h: 48 }, { x: 273, w: 50, h: 28 }, { x: 327, w: 30, h: 40 },
    { x: 361, w: 39, h: 22 },
  ];
  return (
    <svg viewBox="0 0 400 60" className={className} role="img" aria-hidden="true" preserveAspectRatio="none">
      {bars.map((b) => (
        <rect key={b.x} x={b.x} y={60 - b.h} width={b.w} height={b.h} fill="var(--auth-navy)" />
      ))}
    </svg>
  );
};

const TrustedBrands = () => {
  const { products } = useStore();

  // Real brands actually stocked in our own catalog, ranked by how many
  // listings carry them - not a guessed/generic brand list.
  const topBrands = useMemo(() => {
    const counts = new Map();
    (products || []).forEach((p) => {
      const brand = typeof p.brand === 'string' ? p.brand.trim() : '';
      if (!brand) return;
      counts.set(brand, (counts.get(brand) || 0) + 1);
    });
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([brand]) => brand);
  }, [products]);

  if (topBrands.length === 0) return null;

  return (
    <div className="auth-trust-row">
      {topBrands.map((brand, i) => (
        <React.Fragment key={brand}>
          {i > 0 && <span className="auth-trust-divider" />}
          <span className="auth-trust-item">{brand}</span>
        </React.Fragment>
      ))}
    </div>
  );
};

/**
 * Shared shell for Login / Register, matching the MISTRI premium mockup: a
 * light header with the logo over a construction-site illustration and the
 * brand row, an orange wave divider, and a matching skyline + wave at the
 * very bottom of the page.
 */
export const AuthLayout = ({ children }) => {
  return (
    <div className="auth-page auth-page-light">
      <div className="auth-page-inner">
        <div className="auth-hero">
          <HeroIllustration className="auth-hero-bg" />
          <div className="auth-hero-content">
            <Logo size="medium" />
            <TrustedBrands />
          </div>
        </div>
        <OrangeWave />

        <div className="auth-content">
          {children}
        </div>

        <div className="auth-footer-art">
          <SkylineWatermark className="auth-footer-skyline" />
          <OrangeWave flip />
          <div className="auth-footer-bar" />
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;
