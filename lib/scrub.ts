export const TOTAL_FRAMES = 144;
export const FPS = 24;
export const VIDEO_DURATION_SECONDS = 6;
export const VIDEO_SRC =
  '/assets/aistudio/Camera_movement_and_girl_turning_b87f024b_b2395875.mp4';

export interface SequenceChapter {
  id: string;
  indexLabel: string;
  title: string;
  subtitle: string;
  threshold: number;
  targetProgress: number;
  frameRangeLabel: string;
}

export const SEQUENCE_CHAPTERS: readonly SequenceChapter[] = [
  {
    id: 'gaze',
    indexLabel: '01',
    title: 'Frontispiece',
    subtitle:
      'Direct lens confrontation carved by a single horizontal slit of key light across the eyes.',
    threshold: 0,
    targetProgress: 0,
    frameRangeLabel: '001 – 051',
  },
  {
    id: 'profile',
    indexLabel: '02',
    title: 'Lateral Turn',
    subtitle:
      'The camera orbits into deep silhouette as the subject pivots left and shadow bisects the profile.',
    threshold: 0.36,
    targetProgress: 0.45,
    frameRangeLabel: '052 – 103',
  },
  {
    id: 'veil',
    indexLabel: '03',
    title: 'Return in Veil',
    subtitle:
      'Draped in black fabric, the subject turns slowly back toward center frame as rim light catches the gaze.',
    threshold: 0.72,
    targetProgress: 0.94,
    frameRangeLabel: '104 – 144',
  },
] as const;

export interface StudyPlate {
  id: string;
  frameIndex: number;
  title: string;
  chapter: string;
  timecode: string;
  optics: string;
  lightingNote: string;
  featured?: boolean;
}

export const STUDY_PLATES: readonly StudyPlate[] = [
  {
    id: 'plate-frontispiece',
    frameIndex: 0,
    title: 'Plate I — Veiled Collar Slit',
    chapter: 'Chiaroscuro Tailoring',
    timecode: 'Plate 01 · ISO 400',
    optics: 'Leica 35mm · f/1.4 · Hard Slit Key',
    lightingNote:
      'Hard studio flag isolates a single horizontal ribbon across the sculpted double-faced wool collar, carving jaw and lapel against raw plaster.',
    featured: true,
  },
  {
    id: 'plate-turn',
    frameIndex: 58,
    title: 'Plate II — Meridian Drape Study',
    chapter: 'Textile Luminance',
    timecode: 'Plate 02 · ISO 200',
    optics: '50mm Macro · f/2.0 · Tungsten Rim',
    lightingNote:
      'Obsidian felted wool paired with unbleached Belgian linen; a warm 3200K edge lamp skims the weave without washing deep creases.',
  },
  {
    id: 'plate-drape',
    frameIndex: 96,
    title: 'Plate III — Soundstage Rig & Fresnel',
    chapter: 'Optical Apparatus',
    timecode: 'Plate 03 · 24 fps',
    optics: '35mm Anamorphic · 2K Fresnel · 1/48s',
    lightingNote:
      'Barn-door tungsten fresnel projects a collimated amber beam past the 35mm gate, balancing silver-halide contrast with practical haze.',
  },
  {
    id: 'plate-return',
    frameIndex: 141,
    title: 'Plate IV — Brutalist Atelier Corridor',
    chapter: 'Spatial Geometry',
    timecode: 'Plate 04 · Wide',
    optics: '28mm Prime · f/4.0 · Hard Sun',
    lightingNote:
      'A razor-clean diagonal shaft cuts across cast concrete and dark stone flooring, framing the drifting silhouette against archive rails.',
  },
] as const;

export function getFrameSrc(frameIndex: number): string {
  const clamped = Math.max(0, Math.min(TOTAL_FRAMES - 1, Math.round(frameIndex)));
  const oneBased = String(clamped + 1).padStart(4, '0');
  return `/assets/frames/frame_${oneBased}.webp`;
}

export function progressToFrameIndex(
  progress: number,
  totalFrames: number = TOTAL_FRAMES
): number {
  if (!Number.isFinite(progress) || totalFrames <= 1) {
    return 0;
  }
  const clamped = Math.max(0, Math.min(1, progress));
  return Math.round(clamped * (totalFrames - 1));
}

export function frameIndexToTimecode(
  frameIndex: number,
  fps: number = FPS
): string {
  const safeIndex = Math.max(0, Math.min(TOTAL_FRAMES - 1, Math.round(frameIndex)));
  const safeFps = fps > 0 ? fps : FPS;
  const totalSeconds = Math.floor(safeIndex / safeFps);
  const remainderFrames = safeIndex % safeFps;
  const mins = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const secs = String(totalSeconds % 60).padStart(2, '0');
  const frames = String(remainderFrames).padStart(2, '0');
  return `${mins}:${secs}:${frames}`;
}

export interface CoverRect {
  dx: number;
  dy: number;
  dw: number;
  dh: number;
}

/**
 * Computes object-fit: cover drawImage coordinates, preserving slight upper-center
 * vertical framing bias (0.42) so portrait eyes remain centered on narrow viewports.
 */
export function computeCoverRect(
  srcWidth: number,
  srcHeight: number,
  dstWidth: number,
  dstHeight: number,
  focusY: number = 0.42
): CoverRect {
  if (srcWidth <= 0 || srcHeight <= 0 || dstWidth <= 0 || dstHeight <= 0) {
    return { dx: 0, dy: 0, dw: dstWidth, dh: dstHeight };
  }

  const srcRatio = srcWidth / srcHeight;
  const dstRatio = dstWidth / dstHeight;

  let dw = dstWidth;
  let dh = dstHeight;

  if (dstRatio > srcRatio) {
    dw = dstWidth;
    dh = dstWidth / srcRatio;
  } else {
    dh = dstHeight;
    dw = dstHeight * srcRatio;
  }

  const dx = (dstWidth - dw) / 2;
  const dy = (dstHeight - dh) * focusY;

  return { dx, dy, dw, dh };
}

/**
 * Builds a progressive stride load order so coarse keyframes across the entire
 * 144-frame timeline decode immediately, followed by finer interstitial frames.
 */
export function buildPriorityLoadOrder(totalFrames: number = TOTAL_FRAMES): number[] {
  const seen = new Set<number>();
  const order: number[] = [];

  const push = (idx: number) => {
    if (idx >= 0 && idx < totalFrames && !seen.has(idx)) {
      seen.add(idx);
      order.push(idx);
    }
  };

  // Frame 0 and final frame first
  push(0);
  push(totalFrames - 1);

  // Coarse-to-fine strides: 16 -> 8 -> 4 -> 2 -> 1
  for (const step of [16, 8, 4, 2, 1]) {
    for (let i = 0; i < totalFrames; i += step) {
      push(i);
    }
  }

  return order;
}

export function findNearestReadyFrame(
  readyFlags: readonly boolean[],
  targetIndex: number
): number {
  const len = readyFlags.length;
  if (len === 0) return 0;
  const clamped = Math.max(0, Math.min(len - 1, Math.round(targetIndex)));
  if (readyFlags[clamped]) return clamped;

  for (let offset = 1; offset < len; offset++) {
    const prev = clamped - offset;
    if (prev >= 0 && readyFlags[prev]) return prev;
    const next = clamped + offset;
    if (next < len && readyFlags[next]) return next;
  }
  return 0;
}

export function getActiveChapterIndex(
  progress: number,
  chapters: readonly SequenceChapter[] = SEQUENCE_CHAPTERS
): number {
  if (!Number.isFinite(progress) || chapters.length === 0) return 0;
  let active = 0;
  for (let i = 0; i < chapters.length; i++) {
    if (progress >= chapters[i].threshold) {
      active = i;
    }
  }
  return active;
}

export interface InquiryFormInput {
  name: string;
  email: string;
  brief: string;
}

export interface InquiryValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof InquiryFormInput, string>>;
}

export function validateInquiryForm(
  input: InquiryFormInput
): InquiryValidationResult {
  const errors: Partial<Record<keyof InquiryFormInput, string>> = {};
  const trimmedName = input.name.trim();
  const trimmedEmail = input.email.trim();
  const trimmedBrief = input.brief.trim();

  if (trimmedName.length < 2) {
    errors.name = 'Please enter your name or studio.';
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (trimmedBrief.length < 10) {
    errors.brief = 'Please include a short project or screening note (at least 10 characters).';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export type WardrobeCategory = 'all' | 'outerwear' | 'tailoring' | 'knitwear';

export interface ArchiveGarmentSpec {
  id: string;
  name: string;
  description: string;
  kind: 'tee' | 'knit' | 'hoodie' | 'shirt' | 'jacket' | 'coat';
  category: Exclude<WardrobeCategory, 'all'>;
  color: string;
  trim: string;
  tag: string;
  details: string[];
}

export const WARDROBE_CATEGORIES: readonly {
  id: WardrobeCategory;
  label: string;
}[] = [
  { id: 'all', label: 'All Looks' },
  { id: 'outerwear', label: 'Outerwear' },
  { id: 'knitwear', label: 'Knitwear & Jersey' },
  { id: 'tailoring', label: 'Shirting & Tailoring' },
] as const;

export const NOCTURNE_WARDROBE_ITEMS: readonly ArchiveGarmentSpec[] = [
  {
    id: 'obsidian-draped-coat',
    name: 'Draped Overcoat · Obsidian',
    description:
      'Floor-sweeping matte wool overcoat tailored to hold sharp silhouette lines against hard key light.',
    kind: 'coat',
    category: 'outerwear',
    color: '#17171A',
    trim: '#0A0A0C',
    tag: 'Look 01',
    details: ['Double-faced wool', 'Dropped lapel', 'Atelier Archive'],
  },
  {
    id: 'veil-shadow-hoodie',
    name: 'Veil Hoodie · Carbon',
    description:
      'Deep-cowled heavyweight fleece engineered for the third-chapter veiled counter-turn.',
    kind: 'hoodie',
    category: 'knitwear',
    color: '#262528',
    trim: '#D4A359',
    tag: 'Look 02',
    details: ['460 gsm fleece', 'Oversized cowl', 'Brass aglets'],
  },
  {
    id: 'raw-ecru-poplin-shirt',
    name: 'Gallery Shirt · Warm Ecru',
    description:
      'Crisp long-staple cotton overshirt providing high-value tonal separation in side-lit movement studies.',
    kind: 'shirt',
    category: 'tailoring',
    color: '#DDD7CB',
    trim: '#B7B0A1',
    tag: 'Look 03',
    details: ['120s washed cotton', 'Concealed placket', 'Extended cuff'],
  },
  {
    id: 'slate-chore-jacket',
    name: 'Field Jacket · Gunmetal Slate',
    description:
      'Structured twill utility jacket worn during lateral camera orbit lighting tests.',
    kind: 'jacket',
    category: 'outerwear',
    color: '#3A3A40',
    trim: '#1C1C20',
    tag: 'Look 04',
    details: ['Japanese twill', 'Four-pocket front', 'Horn hardware'],
  },
  {
    id: 'bone-ribbed-knit',
    name: 'Studio Knit · Alabaster Bone',
    description:
      'Unbleached merino knit that catches soft plaster bounce without blowing out highlights.',
    kind: 'knit',
    category: 'knitwear',
    color: '#E7E2D8',
    trim: '#C9C2B5',
    tag: 'Look 05',
    details: ['Virgin merino', 'Heavy rib cuff', 'Boxy drape'],
  },
  {
    id: 'monolith-espresso-coat',
    name: 'Sculpted Trench · Smoked Umber',
    description:
      'Full-length architectural storm trench dyed to bridge obsidian shadows and warm tungsten key.',
    kind: 'coat',
    category: 'outerwear',
    color: '#342C24',
    trim: '#1E1914',
    tag: 'Look 06',
    details: ['Waxed gabardine', 'Storm welt', 'Full cupro lining'],
  },
  {
    id: 'tungsten-heavy-tee',
    name: 'Atelier Tee · Smoked Bronze',
    description:
      'Heavyweight combed jersey garment-dyed in muted bronze-taupe for quiet mid-tone relief against raw obsidian.',
    kind: 'tee',
    category: 'knitwear',
    color: '#5C5042',
    trim: '#3D342B',
    tag: 'Look 07',
    details: ['280 gsm jersey', 'Bound collar', 'Edition of 50'],
  },
  {
    id: 'noir-poplin-shirt',
    name: 'Crisp Shirt · Charcoal Poplin',
    description:
      'High-twist cotton poplin cut with a sharp point collar to frame vertical shadow falloff.',
    kind: 'shirt',
    category: 'tailoring',
    color: '#2B2B30',
    trim: '#141417',
    tag: 'Look 08',
    details: ['140s cotton poplin', 'Horn buttons', 'Curved hem'],
  },
  {
    id: 'silver-mist-knit',
    name: 'Drop-Shoulder Knit · Pewter Mist',
    description:
      'Fine-gauge alpaca blend engineered to register subtle concrete wall reflections at 1/48s shutter.',
    kind: 'knit',
    category: 'knitwear',
    color: '#8E8B84',
    trim: '#62605A',
    tag: 'Look 09',
    details: ['Brushed alpaca', 'Saddle shoulder', 'Ribbed hem'],
  },
  {
    id: 'graphite-studio-jacket',
    name: 'Cropped Blouson · Basalt',
    description:
      'Compact matte wool blouson proportioned to keep collarbones and jawline unobstructed.',
    kind: 'jacket',
    category: 'tailoring',
    color: '#222227',
    trim: '#101014',
    tag: 'Look 10',
    details: ['Barathea wool', 'Matte snap cuff', 'Relaxed chest'],
  },
  {
    id: 'graphite-veil-hoodie',
    name: 'Monochrome Pullover · Deep Ash',
    description:
      'Double-layered jersey hood designed to silhouette cleanly during rapid 180-degree turns.',
    kind: 'hoodie',
    category: 'knitwear',
    color: '#4E4C48',
    trim: '#2E2D2A',
    tag: 'Look 11',
    details: ['Double jersey', 'Drop sleeve', 'Raw seam binding'],
  },
  {
    id: 'ash-monolith-coat',
    name: 'Monolith Trench · Ash Stone',
    description:
      'Architectural stone trench calibrated for mid-tone separation against raw concrete walls.',
    kind: 'coat',
    category: 'outerwear',
    color: '#6C6962',
    trim: '#3E3C37',
    tag: 'Look 12',
    details: ['Brushed gabardine', 'Storm welt', 'Full cupro lining'],
  },
] as const;

export function filterWardrobeItems(
  items: readonly ArchiveGarmentSpec[],
  category: WardrobeCategory
): readonly ArchiveGarmentSpec[] {
  if (category === 'all') return items;
  return items.filter((item) => item.category === category);
}
