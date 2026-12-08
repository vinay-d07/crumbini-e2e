import type { ArtName, Tone } from '@crumbini/core'

/**
 * Photo slots. Put files in apps/web/public/photos and set the path, e.g. '/photos/hero.jpg'.
 * An empty path shows the mascot art instead.
 */
export interface MediaTile {
  photo: string
  art: ArtName
  tone: Tone
}

export const heroMedia: MediaTile = { photo: '', art: 'treat', tone: 'checker' }
