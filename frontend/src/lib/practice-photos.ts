/**
 * Practice photography for the landing page.
 *
 * A null slot renders the striped placeholder instead. To ship a photo, drop
 * the file in `frontend/public/photos/` and point the slot at it.
 *
 * Source sizes: hero 1120 × 880, call types 700 × 208 (~3.4:1 letterbox, they
 * render 104px tall).
 */
export interface PracticePhoto {
  /** Path to the .jpg; a .webp sibling is served to browsers that take it. */
  src: string;
  /** Describes the scene for screen readers. */
  alt: string;
  /** Above the fold — load it eagerly instead of lazily. */
  eager?: boolean;
}

type PhotoSlot = PracticePhoto | null;

export const HERO_PHOTO: PhotoSlot = {
  src: '/photos/01-hero.jpg',
  alt: 'Reception counter of a dental practice in morning light, with a treatment room beyond',
  eager: true,
};

export const CALL_TYPE_PHOTOS: Record<string, PhotoSlot> = {
  'reception desk': {
    src: '/photos/02-reception-desk.jpg',
    alt: 'A tablet and pen resting on a practice reception counter',
  },
  'calendar view': {
    src: '/photos/03-calendar.jpg',
    alt: 'An open week planner on a desk beside a coffee cup',
  },
  'insurance card': {
    src: '/photos/04-insurance.jpg',
    alt: 'Hands holding a card over a reception counter next to a clipboard',
  },
  'office at night': {
    src: '/photos/05-after-hours.jpg',
    alt: 'A dental practice reception at night, lit by a single lamp',
  },
  'phone handoff': {
    src: '/photos/06-phone-handoff.jpg',
    alt: 'A desk phone handset lifted from its cradle',
  },
};
