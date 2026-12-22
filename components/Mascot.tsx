import Image from "next/image";

const scenes = {
  agenda: "/piko-idle.svg",
  complete: "/piko-selesai.svg",
  login: "/piko-masuk.svg",
};

export function Mascot({ scene }: { scene: keyof typeof scenes }) {
  const src = scenes[scene];
  return (
    <picture className="illustration">
      <source media="(prefers-reduced-motion: reduce)" srcSet={src + "#still"} />
      <Image
        className="mascot-svg"
        src={src}
        width={360}
        height={290}
        alt=""
        unoptimized
      />
    </picture>
  );
}
