import React from "react";

interface LogoProps {
  variant?: "infinity" | "shield" | "monogram";
  className?: string;
  size?: number;
}

export const PremiumLogo: React.FC<LogoProps> = ({ 
  variant = "monogram", 
  className = "", 
  size = 200 
}) => {
  // Brand colors - Amber/Orange spectrum for a premium gold-like feel
  const colors = {
    primary: "#f59e0b",   // Amber-500
    light: "#fbbf24",     // Amber-400
    dark: "#d97706",      // Amber-600
    accent: "#f97316",    // Orange-500
  };
  
  if (variant === "infinity") {
    return (
      <svg 
        width={size} 
        height={size} 
        viewBox="0 0 100 100" 
        fill="none" 
        xmlns="http://www.w3.org/2000/svg"
        className={className}
      >
        <path 
          d="M80 50C80 66.5685 66.5685 80 50 80C33.4315 80 20 66.5685 20 50C20 33.4315 33.4315 20 50 20C60 20 68 25 74 32" 
          stroke={colors.primary} 
          strokeWidth="12" 
          strokeLinecap="square" 
        />
        <path d="M50 50H80" stroke={colors.primary} strokeWidth="12" strokeLinecap="square" />
      </svg>
    );
  }

  if (variant === "shield") {
    return (
      <svg 
        width={size} 
        height={size} 
        viewBox="0 0 100 100" 
        fill="none" 
        xmlns="http://www.w3.org/2000/svg"
        className={className}
      >
        <path d="M50 5L90 25V55C90 75 50 95 50 95C50 95 10 75 10 55V25L50 5Z" fill={`${colors.primary}10`} stroke={colors.primary} strokeWidth="2"/>
        <path d="M35 45V55C35 63 40 68 50 68C60 68 65 63 65 55V50H50" stroke={colors.primary} strokeWidth="8" strokeLinecap="square" strokeLinejoin="bevel"/>
        <path d="M65 40C65 35 60 30 50 30C40 30 35 35 35 40" stroke={colors.primary} strokeWidth="8" strokeLinecap="square"/>
      </svg>
    );
  }

  // "Master Crest" - Redesigned with two interlocking 'G' letters
  return (
    <svg 
      width={size} 
      height={size} 
      viewBox="0 0 200 200" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <defs>
        <linearGradient id="goldGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={colors.accent} />
          <stop offset="50%" stopColor={colors.light} />
          <stop offset="100%" stopColor={colors.dark} />
        </linearGradient>
        <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>
      
      {/* Background Decorative Ring */}
      <circle cx="100" cy="100" r="90" stroke="url(#goldGradient)" strokeWidth="1" opacity="0.2" />
      <circle cx="100" cy="100" r="82" stroke="url(#goldGradient)" strokeWidth="2" strokeDasharray="4 4" opacity="0.4" />

      {/* Interlocking GG Monogram */}
      <g filter="url(#glow)">
        {/* First G - Left-leaning / Background-ish */}
        <path 
          d="M110 70C110 58.9543 101.046 50 90 50C73.4315 50 60 63.4315 60 80V120C60 136.569 73.4315 150 90 150C106.569 150 120 136.569 120 120V110H90" 
          stroke="url(#goldGradient)" 
          strokeWidth="14" 
          strokeLinecap="round" 
          strokeLinejoin="round"
          opacity="0.8"
        />
        
        {/* Second G - Right-leaning / Foreground-ish / Interlocked */}
        <path 
          d="M90 130C90 141.046 98.9543 150 110 150C126.569 150 140 136.569 140 120V80C140 63.4315 126.569 50 110 50C93.4315 50 80 63.4315 80 80V90H110" 
          stroke="url(#goldGradient)" 
          strokeWidth="14" 
          strokeLinecap="round" 
          strokeLinejoin="round"
        />
        
        {/* Connection Highlight - Overlap detail to emphasize interlocking */}
        <path 
          d="M80 80V90" 
          stroke={colors.light} 
          strokeWidth="14" 
          strokeLinecap="round"
          opacity="0.5"
        />
      </g>

      {/* Industrial Accents (Barbell Style) */}
      <rect x="15" y="85" width="4" height="30" rx="2" fill="url(#goldGradient)" opacity="0.6" />
      <rect x="181" y="85" width="4" height="30" rx="2" fill="url(#goldGradient)" opacity="0.6" />
      
      {/* Subtle Laurel Base */}
      <path d="M60 170Q100 185 140 170" stroke="url(#goldGradient)" strokeWidth="1" opacity="0.3" />
    </svg>
  );
};
