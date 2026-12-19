import type { CSSProperties } from 'react'
import { findWord } from '../data/vocabulary'

type Size = 'sm' | 'md' | 'lg' | 'xl' | 'fill'

/** A word's picture: its emoji on a soft tile tinted with the word's colour. */
export function Pic({ emoji, hue = 265, size = 'md', className = '', label }: {
  emoji: string
  hue?: number
  size?: Size
  className?: string
  label?: string
}) {
  return (
    <span className={`pic pic--${size} ${className}`} style={{ '--h': hue } as CSSProperties}
      role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <span className="pic__e">{emoji}</span>
    </span>
  )
}

/** The picture for an English word from the word bank, else the image saved with it. */
export function WordPic({ english, image, size = 'md', className = '' }: {
  english: string
  image?: string
  size?: Size
  className?: string
}) {
  const w = findWord(english)
  if (w) return <Pic emoji={w.emoji} hue={w.hue} size={size} className={className} label={w.english} />
  if (image) return <img className={`pic pic--${size} pic--img ${className}`} src={image} alt={english} />
  return <Pic emoji="📝" size={size} className={className} label={english} />
}
