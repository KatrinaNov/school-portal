import type { SwordTier } from "../../services/trainers/progress";

const SWORD_SRC: Record<SwordTier, string> = {
  wood: "assets/media/swords/wood.png",
  stone: "assets/media/swords/stone.png",
  iron: "assets/media/swords/iron.png",
  gold: "assets/media/swords/gold.png",
  diamond: "assets/media/swords/diamond.png",
  netherite: "assets/media/swords/netherite.png",
};

export function SwordIcon({ tier, title }: { tier: SwordTier | string; title: string }) {
  const safeTier: SwordTier = (tier in SWORD_SRC ? tier : "wood") as SwordTier;

  return (
    <div className={`progress-sword progress-sword--${safeTier}`} title={title}>
      <img src={SWORD_SRC[safeTier]} alt={title} width={56} height={56} draggable={false} />
    </div>
  );
}
