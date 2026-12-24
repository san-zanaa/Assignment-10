"use client"

import { useEffect } from "react"

export function ScrollMotion() {
  useEffect(() => {
    const site = document.querySelector(".public-site")
    if (!site || !("IntersectionObserver" in window)) return

    const observed = new WeakSet<Element>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          entry.target.setAttribute("data-motion-visible", "")
          observer.unobserve(entry.target)
        }
      },
      { threshold: 0.08 }
    )

    function observeContent() {
      site?.querySelectorAll("[data-reveal]").forEach((element) => {
        if (observed.has(element)) return
        observed.add(element)
        observer.observe(element)
      })
    }

    observeContent()
    const mutations = new MutationObserver(observeContent)
    mutations.observe(site, { childList: true, subtree: true })

    return () => {
      observer.disconnect()
      mutations.disconnect()
    }
  }, [])

  return null
}
