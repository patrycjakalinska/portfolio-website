// All site copy lives here. Edit freely: components just render it.
// In `about.paragraphs`, wrap key phrases in **double asterisks** to highlight them.
import type { About, ClientProject, Contact, Craft, OwnProject } from './types'

export const site = {
  name: 'Patrycja Kalinska',
  monogram: 'PK',
  tagline: ['INDEPENDENT DEVELOPER', '& SERIAL MAKER'],
  headline: ['DEVELOPER BY DAY,', 'MAKER BY NIGHT'],
  typed: ['I build apps', 'I knit sweaters', 'I crochet things', 'I draw'],
}

export const clientProjects: ClientProject[] = [
  { name: 'Form & Field', client: 'Form & Field Studio', role: 'Front-end development', year: '2025', summary: 'An editorial concept for a design studio, with expressive typography and a clear, accessible browsing experience.', stack: ['React', 'TypeScript', 'CSS'], url: 'https://example.com/form-and-field', image: '/images/yarn.webp', alt: 'Preview of the Form & Field website' },
  { name: 'Common Ground', client: 'Common Ground', role: 'Creative development', year: '2024', summary: 'A community space that brings events, resources and neighbourhood stories together in one place.', stack: ['Next.js', 'Three.js', 'CMS'], url: 'https://example.com/common-ground', image: '/images/crochet.webp', alt: 'Preview of the Common Ground website' },
  { name: 'Soft Systems', client: 'Soft Systems', role: 'Web development', year: '2023', summary: 'A digital identity built around a lightweight layout and a small, reusable set of interface patterns.', stack: ['React', 'Design system', 'A11y'], url: 'https://example.com/soft-systems', image: '/images/knit.webp', alt: 'Preview of the Soft Systems website' },
]

export const ownProjects: OwnProject[] = [
  { name: 'Loop & Purl', tagline: 'APP CONCEPT', description: 'A little digital home for your works in progress. Keep projects, patterns and row counts together, so you can spend more time making.', stack: ['React Native', 'TypeScript'], url: 'https://example.com/loop-and-purl', images: ['/images/knit.webp'], featured: true },
  { name: 'Palette Notes', tagline: 'WEB EXPERIMENT', description: 'A colour notebook for collecting the combinations you notice out in the world.', stack: ['React', 'Canvas'], url: 'https://example.com/palette-notes', images: [], featured: false },
  { name: 'Tiny Type Lab', tagline: 'PLAYGROUND', description: 'A pocket-sized playground for seeing what type can do with just a few lines of CSS.', stack: ['CSS', 'Variable fonts'], url: 'https://example.com/tiny-type-lab', images: [], featured: false },
]

export const crafts: Craft[] = [
  { title: 'A slow Sunday scarf', type: 'knit', image: '/images/knit.webp', alt: 'Cream hand-knit fabric and a wooden knitting needle', caption: 'merino, 4mm needles, one very long weekend' },
  { title: 'In the granny square era', type: 'crochet', image: '/images/crochet.webp', alt: 'Pink crocheted granny square on forest-green fabric', caption: 'cotton, 3.5mm hook, square #14 of 60' },
  { title: 'Notes from the garden', type: 'draw', image: '/images/draw.webp', alt: 'Botanical pencil sketches in an open notebook', caption: 'pencil on paper, morning light' },
]

export const about: About = {
  paragraphs: [
    'I’m a **software developer** who likes making things that feel good to use.',
    'By day, I work with code for different clients. Off the clock, I’m usually knitting, crocheting, or filling a sketchbook. Different tools, same delight in figuring out **how things fit together.**',
    'I care about the details you feel even when you don’t see them: **clear interfaces, accessible interactions,** and thoughtful little finishing touches.',
  ],
  skills: ['TypeScript', 'React', 'Three.js', 'CSS', 'Accessibility', 'Node.js', 'Design systems'],
  photo: '/images/portrait.webp',
  photoAlt: 'Illustrative portrait of a maker in a cream knitted sweater',
}

export const contact: Contact = {
  email: 'hello@patrycjakalinska.com',
  socials: [
    { label: 'GitHub', url: 'https://github.com/patrycjakalinska' },
    { label: 'LinkedIn', url: 'https://www.linkedin.com/in/patrycjakalinska' },
    { label: 'Instagram', url: 'https://www.instagram.com/' },
  ],
}
