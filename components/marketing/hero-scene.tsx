import Image from "next/image"

export function HeroScene() {
  return (
    <div className="hero-banner-media">
      <Image
        src="/assets/hero.png"
        alt="Two people sort waste into recycling bins in a green neighbourhood beside a collection truck."
        width={1672}
        height={941}
        sizes="100vw"
        preload
        className="hero-banner-art"
      />
      <div className="hero-banner-shade" aria-hidden="true" />
    </div>
  )
}
