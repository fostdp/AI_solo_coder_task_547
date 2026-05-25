import { useEffect, useRef } from 'react'

function SimulationCanvas({ particles, isRunning }) {
  const canvasRef = useRef(null)
  const animationRef = useRef(null)
  const particlesRef = useRef([])

  useEffect(() => {
    particlesRef.current = particles.map(p => ({
      ...p,
      vx: (Math.random() - 0.5) * 0.3,
      vy: (Math.random() - 0.5) * 0.3,
      targetSize: p.isActivated ? p.currentDiameter * 8 : p.diameter * 3,
      currentSize: p.diameter * 3
    }))
  }, [particles])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    const width = canvas.width
    const height = canvas.height

    function drawBackground() {
      const gradient = ctx.createLinearGradient(0, 0, 0, height)
      gradient.addColorStop(0, '#0a1628')
      gradient.addColorStop(0.5, '#1a365d')
      gradient.addColorStop(1, '#0a1628')
      ctx.fillStyle = gradient
      ctx.fillRect(0, 0, width, height)

      for (let i = 0; i < 50; i++) {
        const x = Math.random() * width
        const y = Math.random() * height
        const size = Math.random() * 1.5
        ctx.beginPath()
        ctx.arc(x, y, size, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(255, 255, 255, ${0.3 + Math.random() * 0.4})`
        ctx.fill()
      }
    }

    function drawCloud(x, y, size) {
      ctx.save()
      const cloudGradient = ctx.createRadialGradient(x, y, 0, x, y, size)
      cloudGradient.addColorStop(0, 'rgba(255, 255, 255, 0.4)')
      cloudGradient.addColorStop(0.5, 'rgba(200, 220, 255, 0.2)')
      cloudGradient.addColorStop(1, 'rgba(150, 190, 255, 0)')
      
      ctx.fillStyle = cloudGradient
      ctx.beginPath()
      ctx.arc(x, y, size, 0, Math.PI * 2)
      ctx.fill()

      for (let i = 0; i < 5; i++) {
        const offsetX = (Math.random() - 0.5) * size * 0.8
        const offsetY = (Math.random() - 0.5) * size * 0.5
        const subSize = size * (0.4 + Math.random() * 0.3)
        ctx.beginPath()
        ctx.arc(x + offsetX, y + offsetY, subSize, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()
    }

    function drawParticle(p) {
      const x = (p.x / 100) * width
      const y = (p.y / 100) * height
      const size = Math.max(2, Math.min(20, p.currentSize * 50))

      if (p.isActivated) {
        drawCloud(x, y, size * 2)
        
        const glowGradient = ctx.createRadialGradient(x, y, 0, x, y, size * 1.5)
        glowGradient.addColorStop(0, 'rgba(99, 179, 237, 0.8)')
        glowGradient.addColorStop(0.5, 'rgba(99, 179, 237, 0.4)')
        glowGradient.addColorStop(1, 'rgba(99, 179, 237, 0)')
        ctx.fillStyle = glowGradient
        ctx.beginPath()
        ctx.arc(x, y, size * 1.5, 0, Math.PI * 2)
        ctx.fill()

        ctx.beginPath()
        ctx.arc(x, y, size * 0.7, 0, Math.PI * 2)
        ctx.fillStyle = '#63b3ed'
        ctx.fill()
      } else {
        ctx.beginPath()
        ctx.arc(x, y, size, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(247, 250, 252, 0.9)'
        ctx.fill()
        
        ctx.beginPath()
        ctx.arc(x, y, size * 0.6, 0, Math.PI * 2)
        ctx.fillStyle = '#cbd5e0'
        ctx.fill()
      }
    }

    function animate() {
      drawBackground()

      particlesRef.current.forEach(p => {
        if (isRunning) {
          p.x += p.vx
          p.y += p.vy

          if (p.x < 0 || p.x > 100) p.vx *= -1
          if (p.y < 0 || p.y > 100) p.vy *= -1

          p.x = Math.max(0, Math.min(100, p.x))
          p.y = Math.max(0, Math.min(100, p.y))
        }

        const sizeDiff = p.targetSize - p.currentSize
        p.currentSize += sizeDiff * 0.05

        drawParticle(p)
      })

      animationRef.current = requestAnimationFrame(animate)
    }

    animate()

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current)
      }
    }
  }, [isRunning])

  return (
    <canvas
      ref={canvasRef}
      width={800}
      height={600}
      className="w-full rounded-xl shadow-2xl border border-sky-light/20"
    />
  )
}

export default SimulationCanvas
