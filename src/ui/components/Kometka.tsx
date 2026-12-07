import { assetUrl } from "../../core/site";

export type KometkaMood = "hello" | "celebrating" | "thinking" | "encouraging";

type Props = {
  width: number;
  priority?: boolean;
  className?: string;
  alt?: string;
  mood?: KometkaMood;
};

const MOODS: Record<KometkaMood, { file: string; ratio: number }> = {
  hello: { file: "kometka", ratio: 1292 / 1218 },
  celebrating: { file: "kometka-celebrating", ratio: 1315 / 1196 },
  thinking: { file: "kometka-thinking", ratio: 1292 / 1218 },
  encouraging: { file: "kometka-encouraging", ratio: 1292 / 1218 },
};

export function Kometka({ width, priority, className, alt = "", mood = "hello" }: Props) {
  const pose = MOODS[mood];
  const small = assetUrl(`media/${pose.file}-320.webp`);
  const large = assetUrl(`media/${pose.file}-640.webp`);
  return (
    <img
      className={className}
      src={small}
      srcSet={`${small} 320w, ${large} 640w`}
      sizes={`${width}px`}
      width={width}
      height={Math.round(width * pose.ratio)}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      decoding="async"
    />
  );
}
