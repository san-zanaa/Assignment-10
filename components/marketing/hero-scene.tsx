"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import { Pause, Play } from "lucide-react"
import { Button } from "@/components/ui/button"

export function HeroScene() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const pausedByUser = useRef(false)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    const preference = window.matchMedia("(prefers-reduced-motion: reduce)")
    function syncPlayback() {
      if (preference.matches || pausedByUser.current) {
        video?.pause()
        return
      }
      void video?.play().catch(() => setPlaying(false))
    }

    syncPlayback()
    preference.addEventListener("change", syncPlayback)
    return () => {
      preference.removeEventListener("change", syncPlayback)
      video.pause()
    }
  }, [])

  function togglePlayback() {
    const video = videoRef.current
    if (!video) return
    pausedByUser.current = !video.paused
    if (pausedByUser.current) video.pause()
    else void video.play().catch(() => setPlaying(false))
  }

  return (
    <>
      <div className="hero-banner-media">
        <Image
          src="/illustrations/hero-banner-poster.webp"
          alt="Two people sort recyclables into three bins while a collection truck passes through a leafy neighbourhood."
          width={1106}
          height={618}
          preload
          unoptimized
          className="hero-banner-art"
        />
        <video
          ref={videoRef}
          className="hero-banner-art motion-reduce:hidden"
          src="/illustrations/hero-banner.webm"
          poster="/illustrations/hero-banner-poster.webp"
          aria-hidden="true"
          muted
          loop
          playsInline
          preload="metadata"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onError={() => setPlaying(false)}
        />
        <div className="hero-banner-shade" aria-hidden="true" />
      </div>
      <Button
        variant="secondary"
        size="icon"
        className="absolute bottom-5 left-5 z-10 bg-warm-white text-forest shadow-sm hover:bg-mint focus-visible:outline-forest motion-reduce:hidden"
        aria-label={playing ? "Pause hero video" : "Play hero video"}
        onClick={togglePlayback}
      >
        {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
      </Button>
    </>
  )
}
