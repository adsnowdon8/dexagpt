export interface BodyCompositionSummary {
  scan_date: string;
  weight_lb: number;
  body_fat_percent: number;
  fat_mass_lb: number;
  lean_mass_lb: number;
  bmi: number;
  lean_mass_index: number;
  appendicular_lean_index: number;
  visceral_fat_mass_g: number;
  visceral_fat_area_cm2: number;
  android_fat_percent: number;
  gynoid_fat_percent: number;
  android_gynoid_ratio: number;
  trunk_limb_fat_ratio: number;
}

export interface BodySegment {
  segment: string;
  fat_mass_lb: number;
  lean_mass_lb: number;
  total_mass_lb: number;
  body_fat_percent: number;
}

export interface ParsedDexaScan {
  summary: BodyCompositionSummary;
  segments: BodySegment[];
}
