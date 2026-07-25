/**
 * Practice photography for the landing page.
 *
 * Every slot is null until the real image exists, which makes the striped
 * placeholder render instead. To ship a photo: drop the file in
 * `frontend/public/photos/` and replace the null with its path.
 *
 * Target sizes (2x for retina, then let the browser downscale):
 *   hero            1120 × 880   (5:4-ish, safe area top-right and bottom third)
 *   sticky-scroll     700 × 208   (~3.4:1 letterbox, reads at 104px tall)
 */
export interface PracticePhoto {
  src: string;
  /** Describes the scene for screen readers. */
  alt: string;
}

type PhotoSlot = PracticePhoto | null;

export const HERO_PHOTO: PhotoSlot = null;
// e.g. { src: '/photos/hero-front-desk.jpg', alt: 'Front desk of a dental practice in morning light' }

export const CALL_TYPE_PHOTOS: Record<string, PhotoSlot> = {
  'reception desk': null,
  'calendar view': null,
  'insurance card': null,
  'office at night': null,
  'phone handoff': null,
};
