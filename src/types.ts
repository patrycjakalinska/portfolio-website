export type CraftType = 'knit' | 'crochet' | 'draw'

export interface ClientProject {
  name: string
  client: string
  role: string
  year: string
  summary: string
  stack: string[]
  url: string
  image: string
  alt: string
}

export interface OwnProject {
  name: string
  tagline: string
  description: string
  stack: string[]
  url: string
  images: string[]
  featured: boolean
}

export interface Craft {
  title: string
  type: CraftType
  image: string
  alt: string
  caption: string
}

export interface Social { label: string; url: string }

export interface About {
  paragraphs: string[] // **double asterisks** mark the full-opacity key phrases
  skills: string[]
  photo: string
  photoAlt: string
}

export interface Contact { email: string; socials: Social[] }
