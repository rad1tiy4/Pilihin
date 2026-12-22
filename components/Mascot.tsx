import Image from "next/image";

export function Mascot() {
  return (
    <picture className="illustration">
      <source media="(prefers-reduced-motion: reduce)" srcSet="/piko-idle.svg#still" />
      <Image
        className="mascot-svg"
        src="/piko-idle.svg"
        width={360}
        height={290}
        alt=""
        unoptimized
      />
    </picture>
  );
}
