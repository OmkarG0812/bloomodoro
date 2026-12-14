import { useEffect, useState } from 'react'
import Blossom from './Blossom.jsx'

const BLOOM_MS = 10000 // time to go from empty to full bloom
const REST_MS = 2000 // time to stay in full bloom before starting again

// A sped-up blossom for the landing page: a 25-minute session squeezed into 10 seconds.
function BloomingDemo({ size = 260 }) {
  const [progress, setProgress] = useState(0.4)

  useEffect(() => {
    // People who turned on "reduce motion" see a still blossom instead
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let frame
    const start = performance.now()

    function tick(now) {
      const elapsed = (now - start) % (BLOOM_MS + REST_MS)
      setProgress(Math.min(elapsed / BLOOM_MS, 1))
      frame = requestAnimationFrame(tick)
    }

    frame = requestAnimationFrame(tick)
    // Stop the loop when the component leaves the page
    return () => cancelAnimationFrame(frame)
  }, [])

  return <Blossom progress={progress} size={size} label="A blossom filling petal by petal" />
}

export default BloomingDemo
