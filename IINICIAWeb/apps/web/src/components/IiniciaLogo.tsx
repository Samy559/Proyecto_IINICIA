import React from 'react';

interface IiniciaLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'light' | 'dark';
}

/**
 * Official I²NICIA — Instituto de Innovación y Ciencias Aplicadas Logo
 * Exact vector reconstruction of the original brand mark from the screenshots:
 * - Upper-left network arc: dark nodes & struts with a crisp white outer contour
 *   on dark backgrounds (variant="light"), and solid black on light backgrounds (variant="dark").
 * - Lower-left network arc: cyan (#18a3e6) nodes & struts.
 * - Right loop: thick cyan (#18a3e6) open ring.
 * - Typography: "²INICIA" with "2" stacked directly over the vertical bar of "I",
 *   and two-line subtitle "Instituto de Innovación / y Ciencias Aplicadas".
 */
export default function IiniciaLogo({
  className = '',
  size = 'md',
  variant = 'light',
}: IiniciaLogoProps) {
  const isLight = variant === 'light';
  const textColor = isLight ? '#ffffff' : '#000000';
  const cyanColor = '#18a3e6';
  const holeFill = isLight ? '#181c2e' : '#ffffff';

  const widthClass = {
    sm: 'w-[92px]',
    md: 'w-[116px]',
    lg: 'w-[140px]',
  }[size];

  return (
    <div className={`inline-flex flex-col items-center select-none ${className}`}>
      <svg
        viewBox="0 0 116 108"
        className={`${widthClass} h-auto overflow-visible`}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* ─── UPPER-LEFT NETWORK ARC ─── */}
        {/* White outer halo when on dark background (matches header logo screenshot exactly) */}
        {isLight && (
          <g stroke="#ffffff" strokeLinecap="round" strokeLinejoin="round">
            <path
              d="M 16 45 C 8 36, 9 19, 20 11 C 29 5, 43 5, 52 13"
              strokeWidth="5.2"
              fill="none"
            />
            <path
              d="M 19 22 C 24 14, 37 12, 49 20"
              strokeWidth="5"
              fill="none"
            />
            <line x1="11.5" y1="27" x2="20" y2="21" strokeWidth="4.8" />
            <line x1="20" y1="21" x2="20" y2="12" strokeWidth="4.8" />
            <line x1="20" y1="12" x2="30" y2="13.5" strokeWidth="5" />
            <line x1="30" y1="13.5" x2="37" y2="7" strokeWidth="4.8" />
            <line x1="37" y1="7" x2="42.5" y2="14.5" strokeWidth="4.8" />
            <line x1="42.5" y1="14.5" x2="52" y2="13" strokeWidth="4.8" />
            <circle cx="11.5" cy="27" r="4.3" fill="#ffffff" stroke="none" />
            <circle cx="20" cy="21" r="4.2" fill="#ffffff" stroke="none" />
            <circle cx="20" cy="12" r="4.5" fill="#ffffff" stroke="none" />
            <circle cx="30" cy="13.5" r="4.5" fill="#ffffff" stroke="none" />
            <circle cx="37" cy="7" r="4.2" fill="#ffffff" stroke="none" />
            <circle cx="42.5" cy="14.5" r="4.2" fill="#ffffff" stroke="none" />
            <circle cx="52" cy="13" r="4.5" fill="#ffffff" stroke="none" />
          </g>
        )}

        {/* Inner dark network lines & nodes on upper-left */}
        <g stroke="#0b0f19" strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M 16 45 C 8 36, 9 19, 20 11 C 29 5, 43 5, 52 13"
            strokeWidth="2.3"
            fill="none"
          />
          <path
            d="M 19 22 C 24 14, 37 12, 49 20"
            strokeWidth="2.2"
            fill="none"
          />
          <line x1="11.5" y1="27" x2="20" y2="21" strokeWidth="2" />
          <line x1="20" y1="21" x2="20" y2="12" strokeWidth="2" />
          <line x1="20" y1="12" x2="30" y2="13.5" strokeWidth="2.2" />
          <line x1="30" y1="13.5" x2="37" y2="7" strokeWidth="2" />
          <line x1="37" y1="7" x2="42.5" y2="14.5" strokeWidth="2" />
          <line x1="42.5" y1="14.5" x2="52" y2="13" strokeWidth="2" />

          <circle cx="11.5" cy="27" r="2.6" fill="#ffffff" stroke="#0b0f19" strokeWidth="2" />
          <circle cx="20" cy="21" r="2.5" fill="#ffffff" stroke="#0b0f19" strokeWidth="2" />
          <circle cx="20" cy="12" r="3" fill="#0b0f19" stroke="none" />
          <circle cx="30" cy="13.5" r="3" fill="#0b0f19" stroke="none" />
          <circle cx="37" cy="7" r="2.5" fill="#ffffff" stroke="#0b0f19" strokeWidth="2" />
          <circle cx="42.5" cy="14.5" r="2.5" fill="#ffffff" stroke="#0b0f19" strokeWidth="2" />
          <circle cx="52" cy="13" r="3" fill="#0b0f19" stroke="none" />
        </g>

        {/* ─── LOWER-LEFT CYAN NETWORK ARC ─── */}
        <path
          d="M 13.5 30 C 17 40, 25 50, 37.5 50 C 48 50, 55 44, 59 35"
          stroke={cyanColor}
          strokeWidth="2.3"
          strokeLinecap="round"
        />
        <path
          d="M 18 24 C 17 35, 25 45, 37.5 45 C 46 45, 52 40, 55 30"
          stroke={cyanColor}
          strokeWidth="2.2"
          strokeLinecap="round"
        />

        <line x1="19.5" y1="36.5" x2="21.5" y2="47.5" stroke={cyanColor} strokeWidth="2.1" />
        <line x1="21.5" y1="47.5" x2="33.5" y2="46" stroke={cyanColor} strokeWidth="2.2" />
        <line x1="33.5" y1="46" x2="45" y2="49.5" stroke={cyanColor} strokeWidth="2.1" />
        <line x1="45" y1="49.5" x2="48.5" y2="40" stroke={cyanColor} strokeWidth="2.1" />
        <line x1="48.5" y1="40" x2="59" y2="35.5" stroke={cyanColor} strokeWidth="2.1" />

        <circle cx="19.5" cy="36.5" r="2.7" fill={holeFill} stroke={cyanColor} strokeWidth="2" />
        <circle cx="21.5" cy="47.5" r="3.1" fill={cyanColor} />
        <circle cx="33.5" cy="46" r="3.1" fill={cyanColor} />
        <circle cx="45" cy="49.5" r="2.7" fill={holeFill} stroke={cyanColor} strokeWidth="2" />
        <circle cx="48.5" cy="40" r="2.7" fill={holeFill} stroke={cyanColor} strokeWidth="2" />
        <circle cx="59" cy="35.5" r="2.9" fill={cyanColor} />

        {/* ─── RIGHT THICK SOLID CYAN RING ─── */}
        <path
          d="M 56 30 C 56 17, 66 9, 78 9 C 91 9, 100 18, 100 29.5 C 100 41, 91 50, 78 50 C 71.5 50, 66 47.5, 63 44"
          stroke={cyanColor}
          strokeWidth="9.8"
          strokeLinecap="round"
          fill="none"
        />

        {/* ─── BRAND TYPOGRAPHY: ²INICIA ─── */}
        {/* Superscript "2" directly over the vertical stem of "I" */}
        <text
          x="10.5"
          y="67"
          fill={textColor}
           fontFamily="Poppins, Montserrat, 'Plus Jakarta Sans', Arial, sans-serif"
          fontWeight="800"
          fontSize="13.5"
          textAnchor="middle"
        >
          2
        </text>
        {/* Vertical stem of "I" right below "2" */}
        <rect x="7.5" y="69.5" width="6" height="16.5" fill={textColor} />

        {/* "NICIA" */}
        <text
          x="17"
          y="86"
          fill={textColor}
          fontFamily="Poppins, Montserrat, 'Plus Jakarta Sans', Arial, sans-serif"
          fontWeight="800"
          fontSize="29.5"
          letterSpacing="0.5"
        >
          NICIA
        </text>

        {/* Subtitle Line 1: Instituto de Innovación */}
        <text
          x="58"
          y="96.5"
          fill={textColor}
          fontFamily="Poppins, Montserrat, 'Plus Jakarta Sans', Arial, sans-serif"
          fontWeight="700"
          fontSize="8.7"
          textAnchor="middle"
        >
          Instituto de Innovación
        </text>

        {/* Subtitle Line 2: y Ciencias Aplicadas */}
        <text
          x="58"
          y="106"
          fill={textColor}
          fontFamily="Poppins, Montserrat, 'Plus Jakarta Sans', Arial, sans-serif"
          fontWeight="700"
          fontSize="8.7"
          textAnchor="middle"
        >
          y Ciencias Aplicadas
        </text>
      </svg>
    </div>
  );
}
