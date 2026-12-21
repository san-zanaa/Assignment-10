"use client"

import { useState } from "react"
import Image from "next/image"
import { Pause, Play } from "lucide-react"
import { Button } from "@/components/ui/button"

export function HeroScene() {
  const [paused, setPaused] = useState(false)

  return (
    <div className="relative min-w-0">
      <div
        className="hero-scene relative isolate overflow-hidden"
        data-paused={paused}
      >
        <Image
          src="/illustrations/hero-stationary.png"
          alt="Two people sort recyclables into three bins while a collection truck passes through a leafy neighbourhood."
          width={553}
          height={309}
          preload
          unoptimized
          className="block h-auto w-full"
        />
        <div className="hero-road" aria-hidden="true">
          <div className="hero-truck" />
        </div>
      </div>
      <Button
        variant="secondary"
        size="icon"
        className="absolute bottom-3 left-3 bg-warm-white text-forest shadow-sm hover:bg-mint motion-reduce:hidden"
        aria-label={paused ? "Play truck animation" : "Pause truck animation"}
        onClick={() => setPaused((value) => !value)}
      >
        {paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
      </Button>
    </div>
  )
}
