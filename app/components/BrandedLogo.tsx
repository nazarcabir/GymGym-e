import React from "react";
import { PremiumLogo } from "./PremiumLogo";

interface BrandedLogoProps {
  size?: number;
  className?: string;
  textSize?: string;
  textColor?: string;
  subText?: string;
  vertical?: boolean;
}

export const BrandedLogo: React.FC<BrandedLogoProps> = ({
  size = 40,
  className = "",
  textSize = "text-2xl",
  textColor = "text-amber-500",
  subText,
  vertical = false
}) => {
  if (vertical) {
    return (
      <div className={`flex flex-col items-center ${className}`}>
        <PremiumLogo variant="monogram" size={size} className="transition-transform duration-500" />
        <div className="flex flex-col items-center mt-2">
          <span className={`${textSize} font-black tracking-tighter ${textColor} leading-none`}>Gymgym'e</span>
          {subText && (
            <span className="text-[10px] font-black tracking-[0.2em] text-text-muted uppercase mt-1">{subText}</span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <PremiumLogo variant="monogram" size={size} className="transition-transform duration-500" />
      <div className="flex flex-col">
        <span className={`${textSize} font-black tracking-tighter ${textColor} leading-none`}>Gymgym'e</span>
        {subText && (
          <span className="text-[10px] font-black tracking-[0.2em] text-text-muted uppercase">{subText}</span>
        )}
      </div>
    </div>
  );
};
