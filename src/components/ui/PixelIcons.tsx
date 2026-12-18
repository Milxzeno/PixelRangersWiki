interface IconProps {
  className?: string;
}


/** Custom Unit Icon (Units Category & Nav) */
export function PixelRangerIcon({ className = 'w-10 h-10' }: IconProps) {
  return (
    <img
      src="/assets/icons/unit.png"
      alt=""
      aria-hidden="true"
      draggable={false}
      className={`${className} object-contain select-none pointer-events-none`}
    />
  );
}

/** Custom Gear Icon (Gear Category & Nav) */
export function PixelSwordsIcon({ className = 'w-10 h-10' }: IconProps) {
  return (
    <img
      src="/assets/icons/gear.png"
      alt=""
      aria-hidden="true"
      draggable={false}
      className={`${className} object-contain select-none pointer-events-none`}
    />
  );
}

/** Custom Materials Icon (Materials Category & Nav) */
export function PixelCrystalIcon({ className = 'w-10 h-10' }: IconProps) {
  return (
    <img
      src="/assets/icons/materials.png"
      alt=""
      aria-hidden="true"
      draggable={false}
      className={`${className} object-contain select-none pointer-events-none`}
    />
  );
}

/** Custom Tierlist Trophy Icon (Tierlist Category & Nav) */
export function PixelTrophyIcon({ className = 'w-10 h-10' }: IconProps) {
  return (
    <img
      src="/assets/icons/tierlist.png"
      alt=""
      aria-hidden="true"
      draggable={false}
      className={`${className} object-contain select-none pointer-events-none`}
    />
  );
}

/** Pixel-art Treasure Chest Illustration (Sidebar Community Card) */
export function PixelChestIllustration({ className = 'w-12 h-12' }: IconProps) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      {/* Shadow */}
      <rect x="3" y="17" width="14" height="2" fill="#0B1020" opacity="0.6" />
      {/* Chest Lid */}
      <rect x="3" y="4" width="14" height="2" fill="#92400E" />
      <rect x="2" y="6" width="16" height="4" fill="#B45309" />
      {/* Lid Gold Trim */}
      <rect x="2" y="6" width="2" height="4" fill="#F59E0B" />
      <rect x="16" y="6" width="2" height="4" fill="#F59E0B" />
      <rect x="5" y="5" width="10" height="1" fill="#D97706" />
      {/* Chest Body */}
      <rect x="2" y="10" width="16" height="7" fill="#78350F" />
      <rect x="2" y="10" width="16" height="1" fill="#FBBF24" />
      <rect x="2" y="11" width="2" height="6" fill="#F59E0B" />
      <rect x="16" y="11" width="2" height="6" fill="#F59E0B" />
      <rect x="2" y="16" width="16" height="1" fill="#D97706" />
      {/* Lock & Gem */}
      <rect x="8" y="9" width="4" height="4" fill="#FBBF24" />
      <rect x="9" y="10" width="2" height="2" fill="#3B82F6" />
      {/* Sparkles */}
      <rect x="16" y="2" width="1" height="1" fill="#60A5FA" />
      <rect x="17" y="1" width="1" height="1" fill="#60A5FA" />
      <rect x="17" y="3" width="1" height="1" fill="#60A5FA" />
      <rect x="15" y="2" width="1" height="1" fill="#93C5FD" />
      <rect x="3" y="2" width="1" height="1" fill="#A78BFA" />
    </svg>
  );
}
