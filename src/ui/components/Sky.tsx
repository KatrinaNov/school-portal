import comet from "../../media/backgrounds/comet.svg?raw";
import constellation from "../../media/backgrounds/constellation.svg?raw";
import orbit from "../../media/backgrounds/orbit.svg?raw";
import planet from "../../media/backgrounds/planet.svg?raw";
import sparkles from "../../media/backgrounds/sparkles.svg?raw";
import stardust from "../../media/backgrounds/stardust.svg?raw";

function markup(svg: string) {
  return svg.replace(/\scolor="[^"]*"/, "");
}

function Sky({ svg, className }: { svg: string; className?: string }) {
  const cls = className ? `sky ${className}` : "sky";
  return <span className={cls} aria-hidden="true" dangerouslySetInnerHTML={{ __html: markup(svg) }} />;
}

export function Orbit(props: { className?: string }) {
  return <Sky svg={orbit} {...props} />;
}

export function Constellation(props: { className?: string }) {
  return <Sky svg={constellation} {...props} />;
}

export function Comet(props: { className?: string }) {
  return <Sky svg={comet} {...props} />;
}

export function Sparkles(props: { className?: string }) {
  return <Sky svg={sparkles} {...props} />;
}

export function Stardust(props: { className?: string }) {
  return <Sky svg={stardust} {...props} />;
}

export function PlanetArt(props: { className?: string }) {
  return <Sky svg={planet} {...props} />;
}
