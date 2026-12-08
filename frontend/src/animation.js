const easing = 'cubic-bezier(.2,.72,.22,1)'

export function mountLandingMotion(root) {
  if (!root) return () => {}

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const animations = []

  if (!reduced && typeof Element.prototype.animate === 'function') {
    root.querySelectorAll('.motion-in').forEach((element, index) => {
      animations.push(element.animate(
        [
          { opacity: 0, transform: 'translateY(22px)' },
          { opacity: 1, transform: 'translateY(0)' },
        ],
        { duration: 760, delay: 80 + index * 115, easing, fill: 'both' },
      ))
    })
  }

  const scene = root.querySelector('[data-motion-scene]')
  const canTilt = !reduced && window.matchMedia('(hover: hover) and (pointer: fine)').matches
  if (!scene || !canTilt) return () => animations.forEach(animation => animation.cancel())

  const onPointerMove = event => {
    const bounds = scene.getBoundingClientRect()
    const x = (event.clientX - bounds.left) / bounds.width - 0.5
    const y = (event.clientY - bounds.top) / bounds.height - 0.5
    scene.style.setProperty('--px', `${(-x * 14).toFixed(2)}px`)
    scene.style.setProperty('--py', `${(-y * 14).toFixed(2)}px`)
    scene.style.setProperty('--px-alt', `${(x * 8).toFixed(2)}px`)
    scene.style.setProperty('--py-alt', `${(y * 8).toFixed(2)}px`)
  }
  const resetPointer = () => {
    scene.style.setProperty('--px', '0px')
    scene.style.setProperty('--py', '0px')
    scene.style.setProperty('--px-alt', '0px')
    scene.style.setProperty('--py-alt', '0px')
  }

  scene.addEventListener('pointermove', onPointerMove)
  scene.addEventListener('pointerleave', resetPointer)
  return () => {
    scene.removeEventListener('pointermove', onPointerMove)
    scene.removeEventListener('pointerleave', resetPointer)
    animations.forEach(animation => animation.cancel())
  }
}
