import type { StaticImageData } from 'next/image';
import studySlitPortrait from '@/src/assets/images/study_slit_portrait_1795751313277.jpg';
import studyDrapeFabric from '@/src/assets/images/study_drape_fabric_1795751313004.jpg';
import studyCinematographyRig from '@/src/assets/images/study_cinematography_rig_1795751313678.jpg';
import studyAtelierArchitecture from '@/src/assets/images/study_atelier_architecture_1795751313325.jpg';
import directionDarkroomFrame from '@/src/assets/images/direction_darkroom_frame_1795751313820.jpg';

import garment01ObsidianOvercoat from '@/src/assets/images/garment_01_obsidian_overcoat_1795752044488.jpg';
import garment02CarbonHoodie from '@/src/assets/images/garment_02_carbon_hoodie_1795752045814.jpg';
import garment03EcruShirt from '@/src/assets/images/garment_03_ecru_shirt_1795752046117.jpg';
import garment04SlateJacket from '@/src/assets/images/garment_04_slate_jacket_1795752046194.jpg';
import garment05BoneKnit from '@/src/assets/images/garment_05_bone_knit_1795752046726.jpg';
import garment06EspressoTrench from '@/src/assets/images/garment_06_espresso_trench_1795752048237.jpg';
import garment07TaupeTee from '@/src/assets/images/garment_07_taupe_tee_1797611583683.jpg';
import garment08NoirShirt from '@/src/assets/images/garment_08_noir_shirt_1795752048739.jpg';
import garment09PewterKnit from '@/src/assets/images/garment_09_pewter_knit_1795752048974.jpg';
import garment10BasaltBlouson from '@/src/assets/images/garment_10_basalt_blouson_1795752049907.jpg';
import garment11AshPullover from '@/src/assets/images/garment_11_ash_pullover_1795752050224.jpg';
import garment12StoneTrench from '@/src/assets/images/garment_12_stone_trench_1795752050559.jpg';

export const STUDY_PLATE_IMAGES: Record<string, StaticImageData> = {
  'plate-frontispiece': studySlitPortrait,
  'plate-turn': studyDrapeFabric,
  'plate-drape': studyCinematographyRig,
  'plate-return': studyAtelierArchitecture,
};

export const DIRECTION_DARKROOM_IMAGE = directionDarkroomFrame;

export const WARDROBE_GARMENT_IMAGES: Record<string, StaticImageData> = {
  'obsidian-draped-coat': garment01ObsidianOvercoat,
  'veil-shadow-hoodie': garment02CarbonHoodie,
  'raw-ecru-poplin-shirt': garment03EcruShirt,
  'slate-chore-jacket': garment04SlateJacket,
  'bone-ribbed-knit': garment05BoneKnit,
  'monolith-espresso-coat': garment06EspressoTrench,
  'tungsten-heavy-tee': garment07TaupeTee,
  'noir-poplin-shirt': garment08NoirShirt,
  'silver-mist-knit': garment09PewterKnit,
  'graphite-studio-jacket': garment10BasaltBlouson,
  'graphite-veil-hoodie': garment11AshPullover,
  'ash-monolith-coat': garment12StoneTrench,
};
