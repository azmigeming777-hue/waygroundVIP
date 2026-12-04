import { GodStyleId, OwnerNameEffect, ThemeId } from '../types';

export interface GodStyleConfig {
  id: GodStyleId;
  name: string;
  shortLabel: string;
  effectLabel: string;
  description: string;
  pageThemeId: ThemeId;
  linkedNameEffect: OwnerNameEffect;
  previewGradient: string;
  swatchPrimary: string;
  swatchSecondary: string;
  swatchHighlight: string;
  accentTextClass: string;
  // Border Dragon & Elemental Glow Aura
  borderAuraClass: string;
  borderEffectClass: string;
  borderMetalStops: [string, string, string, string, string];
  borderMetalDarkStops: [string, string, string];
  borderDragonStops: [string, string, string, string];
  borderWingStops: [string, string, string];
  borderGemStops: [string, string, string, string];
  borderEyeStops: [string, string, string];
  borderStrokeDark: string;
  borderInnerRingClass: string;
  borderGlowShadow: string;
  borderFlameStops: [string, string, string];
  borderCardShellGradient: string;
  borderCardChannelBg: string;
  borderCardInnerBg: string;
  borderCardRingClass: string;
  // Title GOD Badge
  badgePillClass: string;
  badgeAnimClass: string;
  badgeTextStops: [string, string, string, string];
  badgeGlintColor: string;
  badgeHornStops: [string, string, string];
  badgeCrownFill: string;
  badgeCrownFlame: string;
  badgeCrownGem: string;
  // GOD Name Elemental Aura, Crown, Energy Wall, Lightning & Particles
  nameAuraRadial: string;
  nameHaloOuter: string;
  nameHaloInner: string;
  nameCrownMetalStops: [string, string, string, string];
  nameCrownFlameStops: [string, string, string, string];
  nameCrownGemStops: [string, string, string];
  nameCrownBaseFill: string;
  nameCrownBaseStroke: string;
  nameCrownStudColor: string;
  nameFlameOuterStops: [string, string, string, string];
  nameFlameCoreStops: [string, string, string];
  nameFlameDropShadow: string;
  nameLightningFill: string;
  nameLightningStroke: string;
  nameLightningGlow: string;
  nameParticleColors: [string, string, string, string];
  nameTextGradient: string;
  nameTextDropShadow: string;
  nameEffectClass: string;
}

export const GOD_STYLE_IDS: GodStyleId[] = [
  'inferno-red',
  'celestial-blue',
  'emerald-venom',
  'solar-gold',
  'abyss-violet',
  'frost-cyan',
  'sakura-phantom',
];

export const GOD_STYLE_CONFIGS: Record<GodStyleId, GodStyleConfig> = {
  'inferno-red': {
    id: 'inferno-red',
    name: 'Crimson Hellfire',
    shortLabel: 'Merah Api',
    effectLabel: 'Blazing Fire Glow',
    description: 'Glow api neraka membara dengan naga crimson, mahkota api & bara emas',
    pageThemeId: 'god-infernal',
    linkedNameEffect: 'crimson-inferno',
    previewGradient: 'linear-gradient(135deg, #fff3bf 0%, #ff6a1a 38%, #dc2626 72%, #7f1d1d 100%)',
    swatchPrimary: '#ef4444',
    swatchSecondary: '#f59e0b',
    swatchHighlight: '#fff3bf',
    accentTextClass: 'text-red-300',
    borderAuraClass: 'god-border-aura-fire',
    borderEffectClass: 'god-border-fx-fire',
    borderMetalStops: ['#fff7cc', '#fbbf24', '#d97706', '#92400e', '#fde047'],
    borderMetalDarkStops: ['#fef08a', '#b45309', '#451a03'],
    borderDragonStops: ['#ef4444', '#b91c1c', '#7f1d1d', '#3b050a'],
    borderWingStops: ['#dc2626', '#881337', '#2a0309'],
    borderGemStops: ['#ffe4e6', '#ff1e42', '#991b1b', '#3b040c'],
    borderEyeStops: ['#ff4d4d', '#dc2626', '#450a0a'],
    borderStrokeDark: '#2a0308',
    borderInnerRingClass: 'ring-amber-300/90',
    borderGlowShadow: '0 0 20px rgba(239,68,68,0.85), 0 0 36px rgba(249,115,22,0.55)',
    borderFlameStops: ['#fff7cc', '#ff6a00', '#dc2626'],
    borderCardShellGradient: 'from-amber-300 via-red-600 to-orange-500',
    borderCardChannelBg: 'from-red-900 via-[#5a0710] to-red-950',
    borderCardInnerBg: 'from-[#1b0307]/95 via-[#110205]/95 to-[#22040a]/95',
    borderCardRingClass: 'ring-amber-400/90 border-amber-300/80',
    badgePillClass:
      'bg-gradient-to-b from-[#3d000a]/88 via-[#180004]/85 to-[#2f0007]/88 border-red-400/90 border-t-amber-300/85',
    badgeAnimClass: 'god-badge-fx-fire',
    badgeTextStops: ['#fff3bf', '#ff8833', '#ff1424', '#99000d'],
    badgeGlintColor: '#ffb366',
    badgeHornStops: ['#5c0008', '#ff1424', '#ffd43b'],
    badgeCrownFill: '#ffd43b',
    badgeCrownFlame: '#ff9e1b',
    badgeCrownGem: '#ff1424',
    nameAuraRadial:
      'radial-gradient(ellipse at center, rgba(255, 65, 20, 0.72) 0%, rgba(220, 0, 28, 0.45) 48%, transparent 78%)',
    nameHaloOuter: '#ffae33',
    nameHaloInner: '#ff2438',
    nameCrownMetalStops: ['#fff9db', '#ffd43b', '#ff5500', '#8f000d'],
    nameCrownFlameStops: ['#c90016', '#ff2a1a', '#ff9e1b', '#fff8b8'],
    nameCrownGemStops: ['#ffffff', '#ff4d5a', '#7a000c'],
    nameCrownBaseFill: '#5e0009',
    nameCrownBaseStroke: '#ffbe3b',
    nameCrownStudColor: '#ffe066',
    nameFlameOuterStops: ['#7a000a', '#f00018', '#ff6a1a', '#ffe066'],
    nameFlameCoreStops: ['#ff2211', '#ff9e2c', '#fff7cc'],
    nameFlameDropShadow: 'drop-shadow(0 0 6px rgba(255,40,20,0.95))',
    nameLightningFill: '#fff3bf',
    nameLightningStroke: '#ff2438',
    nameLightningGlow: '#ffae33',
    nameParticleColors: ['#fcd34d', '#f87171', '#fef08a', '#fb923c'],
    nameTextGradient: 'linear-gradient(180deg, #fff5cc 0%, #ffb347 28%, #ff2438 64%, #99000d 100%)',
    nameTextDropShadow: 'drop-shadow(0 0 8px rgba(255,35,35,0.95)) drop-shadow(0 0 18px rgba(255,140,0,0.65))',
    nameEffectClass: 'god-name-fx-fire',
  },

  'celestial-blue': {
    id: 'celestial-blue',
    name: 'Azure Thunder',
    shortLabel: 'Biru Petir',
    effectLabel: 'Electric Storm Surge',
    description: 'Aura petir biru elektrik dengan kilatan plasma & naga badai surgawi',
    pageThemeId: 'god-azure',
    linkedNameEffect: 'ice-blue',
    previewGradient: 'linear-gradient(135deg, #e0f2fe 0%, #38bdf8 38%, #2563eb 72%, #1e1b4b 100%)',
    swatchPrimary: '#3b82f6',
    swatchSecondary: '#38bdf8',
    swatchHighlight: '#e0f2fe',
    accentTextClass: 'text-sky-300',
    borderAuraClass: 'god-border-aura-thunder',
    borderEffectClass: 'god-border-fx-thunder',
    borderMetalStops: ['#f0f9ff', '#7dd3fc', '#0284c7', '#1e3a8a', '#bae6fd'],
    borderMetalDarkStops: ['#e0f2fe', '#0369a1', '#0c1938'],
    borderDragonStops: ['#38bdf8', '#2563eb', '#1d4ed8', '#0f172a'],
    borderWingStops: ['#0ea5e9', '#1e40af', '#090d24'],
    borderGemStops: ['#f0f9ff', '#38bdf8', '#1d4ed8', '#0c1938'],
    borderEyeStops: ['#7dd3fc', '#0284c7', '#082f49'],
    borderStrokeDark: '#061229',
    borderInnerRingClass: 'ring-sky-300/90',
    borderGlowShadow: '0 0 20px rgba(56,189,248,0.85), 0 0 38px rgba(37,99,235,0.6)',
    borderFlameStops: ['#f0f9ff', '#38bdf8', '#2563eb'],
    borderCardShellGradient: 'from-sky-200 via-blue-500 to-indigo-600',
    borderCardChannelBg: 'from-blue-900 via-[#081b44] to-slate-950',
    borderCardInnerBg: 'from-[#040d21]/95 via-[#030917]/95 to-[#081533]/95',
    borderCardRingClass: 'ring-sky-400/90 border-sky-300/80',
    badgePillClass:
      'bg-gradient-to-b from-[#041d3d]/88 via-[#020c1f]/85 to-[#061838]/88 border-sky-400/90 border-t-cyan-200/85',
    badgeAnimClass: 'god-badge-fx-thunder',
    badgeTextStops: ['#f0f9ff', '#7dd3fc', '#3b82f6', '#1e3a8a'],
    badgeGlintColor: '#bae6fd',
    badgeHornStops: ['#0f172a', '#2563eb', '#7dd3fc'],
    badgeCrownFill: '#7dd3fc',
    badgeCrownFlame: '#38bdf8',
    badgeCrownGem: '#2563eb',
    nameAuraRadial:
      'radial-gradient(ellipse at center, rgba(56, 189, 248, 0.7) 0%, rgba(37, 99, 235, 0.45) 50%, transparent 78%)',
    nameHaloOuter: '#7dd3fc',
    nameHaloInner: '#3b82f6',
    nameCrownMetalStops: ['#f0f9ff', '#7dd3fc', '#2563eb', '#172554'],
    nameCrownFlameStops: ['#1d4ed8', '#38bdf8', '#7dd3fc', '#f0f9ff'],
    nameCrownGemStops: ['#ffffff', '#38bdf8', '#1e3a8a'],
    nameCrownBaseFill: '#0c234d',
    nameCrownBaseStroke: '#7dd3fc',
    nameCrownStudColor: '#bae6fd',
    nameFlameOuterStops: ['#172554', '#2563eb', '#38bdf8', '#e0f2fe'],
    nameFlameCoreStops: ['#0284c7', '#7dd3fc', '#ffffff'],
    nameFlameDropShadow: 'drop-shadow(0 0 7px rgba(56,189,248,0.95))',
    nameLightningFill: '#f0f9ff',
    nameLightningStroke: '#38bdf8',
    nameLightningGlow: '#38bdf8',
    nameParticleColors: ['#e0f2fe', '#38bdf8', '#60a5fa', '#bae6fd'],
    nameTextGradient: 'linear-gradient(180deg, #f0f9ff 0%, #7dd3fc 30%, #3b82f6 65%, #1d4ed8 100%)',
    nameTextDropShadow: 'drop-shadow(0 0 8px rgba(56,189,248,0.95)) drop-shadow(0 0 18px rgba(37,99,235,0.75))',
    nameEffectClass: 'god-name-fx-thunder',
  },

  'emerald-venom': {
    id: 'emerald-venom',
    name: 'Emerald Venom',
    shortLabel: 'Hijau Giok',
    effectLabel: 'Mystic Jade Vortex',
    description: 'Pusaran aura zamrud mistis dengan energi racun neon & naga giok',
    pageThemeId: 'god-emerald',
    linkedNameEffect: 'emerald-matrix',
    previewGradient: 'linear-gradient(135deg, #d1fae5 0%, #34d399 38%, #059669 72%, #022c22 100%)',
    swatchPrimary: '#10b981',
    swatchSecondary: '#84cc16',
    swatchHighlight: '#d1fae5',
    accentTextClass: 'text-emerald-300',
    borderAuraClass: 'god-border-aura-venom',
    borderEffectClass: 'god-border-fx-venom',
    borderMetalStops: ['#ecfdf5', '#6ee7b7', '#10b981', '#065f46', '#a7f3d0'],
    borderMetalDarkStops: ['#d1fae5', '#047857', '#022c22'],
    borderDragonStops: ['#34d399', '#059669', '#065f46', '#022c22'],
    borderWingStops: ['#10b981', '#047857', '#021f17'],
    borderGemStops: ['#ecfccb', '#84cc16', '#059669', '#022c22'],
    borderEyeStops: ['#a3e635', '#10b981', '#022c22'],
    borderStrokeDark: '#021c14',
    borderInnerRingClass: 'ring-emerald-300/90',
    borderGlowShadow: '0 0 20px rgba(16,185,129,0.85), 0 0 36px rgba(132,204,22,0.5)',
    borderFlameStops: ['#ecfccb', '#34d399', '#059669'],
    borderCardShellGradient: 'from-lime-200 via-emerald-500 to-teal-600',
    borderCardChannelBg: 'from-emerald-900 via-[#042f24] to-teal-950',
    borderCardInnerBg: 'from-[#021812]/95 via-[#02120e]/95 to-[#04241b]/95',
    borderCardRingClass: 'ring-emerald-400/90 border-emerald-300/80',
    badgePillClass:
      'bg-gradient-to-b from-[#033325]/88 via-[#011711]/85 to-[#04291e]/88 border-emerald-400/90 border-t-lime-300/85',
    badgeAnimClass: 'god-badge-fx-venom',
    badgeTextStops: ['#ecfdf5', '#a3e635', '#10b981', '#065f46'],
    badgeGlintColor: '#a7f3d0',
    badgeHornStops: ['#022c22', '#059669', '#a3e635'],
    badgeCrownFill: '#6ee7b7',
    badgeCrownFlame: '#a3e635',
    badgeCrownGem: '#10b981',
    nameAuraRadial:
      'radial-gradient(ellipse at center, rgba(52, 211, 153, 0.7) 0%, rgba(5, 150, 105, 0.45) 50%, transparent 78%)',
    nameHaloOuter: '#a3e635',
    nameHaloInner: '#10b981',
    nameCrownMetalStops: ['#ecfdf5', '#6ee7b7', '#059669', '#064e3b'],
    nameCrownFlameStops: ['#065f46', '#10b981', '#a3e635', '#ecfccb'],
    nameCrownGemStops: ['#ffffff', '#34d399', '#064e3b'],
    nameCrownBaseFill: '#043828',
    nameCrownBaseStroke: '#6ee7b7',
    nameCrownStudColor: '#bef264',
    nameFlameOuterStops: ['#022c22', '#059669', '#34d399', '#d9f99d'],
    nameFlameCoreStops: ['#10b981', '#a3e635', '#f7fee7'],
    nameFlameDropShadow: 'drop-shadow(0 0 7px rgba(16,185,129,0.95))',
    nameLightningFill: '#ecfccb',
    nameLightningStroke: '#10b981',
    nameLightningGlow: '#84cc16',
    nameParticleColors: ['#bef264', '#34d399', '#a7f3d0', '#4ade80'],
    nameTextGradient: 'linear-gradient(180deg, #ecfccb 0%, #6ee7b7 30%, #10b981 65%, #047857 100%)',
    nameTextDropShadow: 'drop-shadow(0 0 8px rgba(16,185,129,0.95)) drop-shadow(0 0 18px rgba(132,204,22,0.65))',
    nameEffectClass: 'god-name-fx-venom',
  },

  'solar-gold': {
    id: 'solar-gold',
    name: 'Solar Sovereign',
    shortLabel: 'Emas Surya',
    effectLabel: 'Radiant Solar Halo',
    description: 'Kilau cahaya emas kerajaan dengan halo matahari berputar & naga emas',
    pageThemeId: 'god-solar',
    linkedNameEffect: 'sovereign-gold',
    previewGradient: 'linear-gradient(135deg, #fffbeb 0%, #fde047 38%, #f59e0b 72%, #78350f 100%)',
    swatchPrimary: '#f59e0b',
    swatchSecondary: '#fde047',
    swatchHighlight: '#fffbeb',
    accentTextClass: 'text-amber-300',
    borderAuraClass: 'god-border-aura-solar',
    borderEffectClass: 'god-border-fx-solar',
    borderMetalStops: ['#ffffff', '#fef08a', '#f59e0b', '#92400e', '#fde047'],
    borderMetalDarkStops: ['#fef9c3', '#d97706', '#451a03'],
    borderDragonStops: ['#fde047', '#f59e0b', '#b45309', '#451a03'],
    borderWingStops: ['#f59e0b', '#b45309', '#3b1502'],
    borderGemStops: ['#ffffff', '#fde047', '#d97706', '#451a03'],
    borderEyeStops: ['#fef08a', '#f59e0b', '#451a03'],
    borderStrokeDark: '#2b0f02',
    borderInnerRingClass: 'ring-yellow-200/95',
    borderGlowShadow: '0 0 22px rgba(251,191,36,0.9), 0 0 40px rgba(245,158,11,0.55)',
    borderFlameStops: ['#ffffff', '#fde047', '#f59e0b'],
    borderCardShellGradient: 'from-yellow-100 via-amber-400 to-yellow-600',
    borderCardChannelBg: 'from-amber-800 via-[#4d2604] to-amber-950',
    borderCardInnerBg: 'from-[#1a0f02]/95 via-[#120a01]/95 to-[#241503]/95',
    borderCardRingClass: 'ring-yellow-300/95 border-amber-200/85',
    badgePillClass:
      'bg-gradient-to-b from-[#3d2302]/88 via-[#1a0e01]/85 to-[#301b02]/88 border-amber-300/95 border-t-yellow-100/90',
    badgeAnimClass: 'god-badge-fx-solar',
    badgeTextStops: ['#ffffff', '#fef08a', '#f59e0b', '#92400e'],
    badgeGlintColor: '#fef9c3',
    badgeHornStops: ['#451a03', '#f59e0b', '#fef08a'],
    badgeCrownFill: '#fef08a',
    badgeCrownFlame: '#fbbf24',
    badgeCrownGem: '#f59e0b',
    nameAuraRadial:
      'radial-gradient(ellipse at center, rgba(253, 224, 71, 0.72) 0%, rgba(245, 158, 11, 0.45) 50%, transparent 78%)',
    nameHaloOuter: '#fef08a',
    nameHaloInner: '#f59e0b',
    nameCrownMetalStops: ['#ffffff', '#fef08a', '#f59e0b', '#92400e'],
    nameCrownFlameStops: ['#b45309', '#f59e0b', '#fde047', '#ffffff'],
    nameCrownGemStops: ['#ffffff', '#fde047', '#92400e'],
    nameCrownBaseFill: '#5c2d04',
    nameCrownBaseStroke: '#fef08a',
    nameCrownStudColor: '#ffffff',
    nameFlameOuterStops: ['#78350f', '#d97706', '#fbbf24', '#fef9c3'],
    nameFlameCoreStops: ['#f59e0b', '#fef08a', '#ffffff'],
    nameFlameDropShadow: 'drop-shadow(0 0 7px rgba(251,191,36,0.95))',
    nameLightningFill: '#ffffff',
    nameLightningStroke: '#f59e0b',
    nameLightningGlow: '#fde047',
    nameParticleColors: ['#fef9c3', '#fde047', '#fbbf24', '#ffffff'],
    nameTextGradient: 'linear-gradient(180deg, #ffffff 0%, #fef08a 30%, #f59e0b 65%, #b45309 100%)',
    nameTextDropShadow: 'drop-shadow(0 0 9px rgba(251,191,36,0.95)) drop-shadow(0 0 18px rgba(245,158,11,0.7))',
    nameEffectClass: 'god-name-fx-solar',
  },

  'abyss-violet': {
    id: 'abyss-violet',
    name: 'Void Nebula',
    shortLabel: 'Ungu Kosmik',
    effectLabel: 'Cosmic Rift Pulse',
    description: 'Gelombang energi galaksi ungu-magenta dengan naga void & bintang kosmik',
    pageThemeId: 'god-void',
    linkedNameEffect: 'imperial-amethyst',
    previewGradient: 'linear-gradient(135deg, #f5d0fe 0%, #c084fc 38%, #9333ea 72%, #2e1065 100%)',
    swatchPrimary: '#a855f7',
    swatchSecondary: '#e879f9',
    swatchHighlight: '#f5d0fe',
    accentTextClass: 'text-purple-300',
    borderAuraClass: 'god-border-aura-void',
    borderEffectClass: 'god-border-fx-void',
    borderMetalStops: ['#fae8ff', '#e879f9', '#a855f7', '#581c87', '#f0abfc'],
    borderMetalDarkStops: ['#f5d0fe', '#7e22ce', '#2e1065'],
    borderDragonStops: ['#d946ef', '#9333ea', '#6b21a8', '#1e0638'],
    borderWingStops: ['#a855f7', '#6b21a8', '#1a0533'],
    borderGemStops: ['#fdf4ff', '#e879f9', '#9333ea', '#2e1065'],
    borderEyeStops: ['#f0abfc', '#a855f7', '#2e1065'],
    borderStrokeDark: '#190430',
    borderInnerRingClass: 'ring-fuchsia-300/90',
    borderGlowShadow: '0 0 22px rgba(168,85,247,0.88), 0 0 38px rgba(232,121,249,0.55)',
    borderFlameStops: ['#fdf4ff', '#e879f9', '#9333ea'],
    borderCardShellGradient: 'from-fuchsia-200 via-purple-500 to-violet-700',
    borderCardChannelBg: 'from-purple-900 via-[#2b0952] to-violet-950',
    borderCardInnerBg: 'from-[#120424]/95 via-[#0c021a]/95 to-[#1a0533]/95',
    borderCardRingClass: 'ring-fuchsia-400/90 border-purple-300/80',
    badgePillClass:
      'bg-gradient-to-b from-[#2c0752]/88 via-[#120224]/85 to-[#240645]/88 border-purple-400/90 border-t-fuchsia-300/85',
    badgeAnimClass: 'god-badge-fx-void',
    badgeTextStops: ['#fdf4ff', '#f0abfc', '#a855f7', '#581c87'],
    badgeGlintColor: '#f5d0fe',
    badgeHornStops: ['#2e1065', '#a855f7', '#f0abfc'],
    badgeCrownFill: '#e879f9',
    badgeCrownFlame: '#c084fc',
    badgeCrownGem: '#9333ea',
    nameAuraRadial:
      'radial-gradient(ellipse at center, rgba(192, 132, 252, 0.72) 0%, rgba(147, 51, 234, 0.45) 50%, transparent 78%)',
    nameHaloOuter: '#f0abfc',
    nameHaloInner: '#a855f7',
    nameCrownMetalStops: ['#fdf4ff', '#f0abfc', '#9333ea', '#3b0764'],
    nameCrownFlameStops: ['#581c87', '#a855f7', '#f0abfc', '#fdf4ff'],
    nameCrownGemStops: ['#ffffff', '#e879f9', '#4c1d95'],
    nameCrownBaseFill: '#3b0764',
    nameCrownBaseStroke: '#e879f9',
    nameCrownStudColor: '#f5d0fe',
    nameFlameOuterStops: ['#2e1065', '#9333ea', '#d946ef', '#f5d0fe'],
    nameFlameCoreStops: ['#a855f7', '#f0abfc', '#ffffff'],
    nameFlameDropShadow: 'drop-shadow(0 0 7px rgba(192,132,252,0.95))',
    nameLightningFill: '#fdf4ff',
    nameLightningStroke: '#d946ef',
    nameLightningGlow: '#c084fc',
    nameParticleColors: ['#f5d0fe', '#d946ef', '#c084fc', '#e879f9'],
    nameTextGradient: 'linear-gradient(180deg, #fdf4ff 0%, #f0abfc 30%, #a855f7 65%, #6b21a8 100%)',
    nameTextDropShadow: 'drop-shadow(0 0 9px rgba(168,85,247,0.95)) drop-shadow(0 0 18px rgba(232,121,249,0.7))',
    nameEffectClass: 'god-name-fx-void',
  },

  'frost-cyan': {
    id: 'frost-cyan',
    name: 'Glacial Crystal',
    shortLabel: 'Cyan Es',
    effectLabel: 'Crystalline Frost Shimmer',
    description: 'Kilau berlian es prismatik dengan naga kristal & serpihan frost',
    pageThemeId: 'god-frost',
    linkedNameEffect: 'diamond-ice',
    previewGradient: 'linear-gradient(135deg, #ffffff 0%, #67e8f9 38%, #06b6d4 72%, #164e63 100%)',
    swatchPrimary: '#06b6d4',
    swatchSecondary: '#67e8f9',
    swatchHighlight: '#ecfeff',
    accentTextClass: 'text-cyan-300',
    borderAuraClass: 'god-border-aura-frost',
    borderEffectClass: 'god-border-fx-frost',
    borderMetalStops: ['#ffffff', '#a5f3fc', '#22d3ee', '#0e7490', '#cffafe'],
    borderMetalDarkStops: ['#ecfeff', '#0891b2', '#083344'],
    borderDragonStops: ['#67e8f9', '#06b6d4', '#0e7490', '#083344'],
    borderWingStops: ['#22d3ee', '#0e7490', '#04202b'],
    borderGemStops: ['#ffffff', '#67e8f9', '#0891b2', '#083344'],
    borderEyeStops: ['#cffafe', '#06b6d4', '#083344'],
    borderStrokeDark: '#041c24',
    borderInnerRingClass: 'ring-cyan-200/95',
    borderGlowShadow: '0 0 22px rgba(34,211,238,0.88), 0 0 38px rgba(103,232,249,0.55)',
    borderFlameStops: ['#ffffff', '#67e8f9', '#06b6d4'],
    borderCardShellGradient: 'from-white via-cyan-300 to-teal-500',
    borderCardChannelBg: 'from-cyan-900 via-[#073645] to-slate-950',
    borderCardInnerBg: 'from-[#041821]/95 via-[#03121a]/95 to-[#062330]/95',
    borderCardRingClass: 'ring-cyan-300/95 border-cyan-200/85',
    badgePillClass:
      'bg-gradient-to-b from-[#063645]/88 via-[#02171f]/85 to-[#052936]/88 border-cyan-300/95 border-t-white/90',
    badgeAnimClass: 'god-badge-fx-frost',
    badgeTextStops: ['#ffffff', '#a5f3fc', '#22d3ee', '#0e7490'],
    badgeGlintColor: '#ffffff',
    badgeHornStops: ['#083344', '#06b6d4', '#cffafe'],
    badgeCrownFill: '#a5f3fc',
    badgeCrownFlame: '#67e8f9',
    badgeCrownGem: '#06b6d4',
    nameAuraRadial:
      'radial-gradient(ellipse at center, rgba(103, 232, 249, 0.72) 0%, rgba(6, 182, 212, 0.45) 50%, transparent 78%)',
    nameHaloOuter: '#cffafe',
    nameHaloInner: '#22d3ee',
    nameCrownMetalStops: ['#ffffff', '#a5f3fc', '#06b6d4', '#155e75'],
    nameCrownFlameStops: ['#0e7490', '#22d3ee', '#a5f3fc', '#ffffff'],
    nameCrownGemStops: ['#ffffff', '#67e8f9', '#0e7490'],
    nameCrownBaseFill: '#083344',
    nameCrownBaseStroke: '#a5f3fc',
    nameCrownStudColor: '#ffffff',
    nameFlameOuterStops: ['#083344', '#0891b2', '#22d3ee', '#ecfeff'],
    nameFlameCoreStops: ['#06b6d4', '#a5f3fc', '#ffffff'],
    nameFlameDropShadow: 'drop-shadow(0 0 7px rgba(34,211,238,0.95))',
    nameLightningFill: '#ffffff',
    nameLightningStroke: '#22d3ee',
    nameLightningGlow: '#67e8f9',
    nameParticleColors: ['#ffffff', '#a5f3fc', '#67e8f9', '#22d3ee'],
    nameTextGradient: 'linear-gradient(180deg, #ffffff 0%, #a5f3fc 30%, #22d3ee 65%, #0e7490 100%)',
    nameTextDropShadow: 'drop-shadow(0 0 9px rgba(34,211,238,0.95)) drop-shadow(0 0 18px rgba(103,232,249,0.75))',
    nameEffectClass: 'god-name-fx-frost',
  },

  'sakura-phantom': {
    id: 'sakura-phantom',
    name: 'Rose Phantom',
    shortLabel: 'Pink Phantom',
    effectLabel: 'Phantom Petal Flame',
    description: 'Api hantu pink-crimson lembut dengan naga rose & kelopak cahaya neon',
    pageThemeId: 'god-phantom',
    linkedNameEffect: 'sakura-blossom',
    previewGradient: 'linear-gradient(135deg, #ffe4e6 0%, #fb7185 38%, #e11d48 72%, #4c0519 100%)',
    swatchPrimary: '#f43f5e',
    swatchSecondary: '#f472b6',
    swatchHighlight: '#ffe4e6',
    accentTextClass: 'text-pink-300',
    borderAuraClass: 'god-border-aura-phantom',
    borderEffectClass: 'god-border-fx-phantom',
    borderMetalStops: ['#fff1f2', '#fda4af', '#f43f5e', '#881337', '#fbcfe8'],
    borderMetalDarkStops: ['#ffe4e6', '#be123c', '#4c0519'],
    borderDragonStops: ['#f472b6', '#e11d48', '#9f1239', '#3b0417'],
    borderWingStops: ['#ec4899', '#9f1239', '#2e0312'],
    borderGemStops: ['#fff1f2', '#f472b6', '#be123c', '#4c0519'],
    borderEyeStops: ['#fbcfe8', '#f43f5e', '#4c0519'],
    borderStrokeDark: '#290310',
    borderInnerRingClass: 'ring-pink-300/90',
    borderGlowShadow: '0 0 22px rgba(244,63,94,0.85), 0 0 38px rgba(244,114,182,0.55)',
    borderFlameStops: ['#fff1f2', '#f472b6', '#e11d48'],
    borderCardShellGradient: 'from-pink-200 via-rose-500 to-fuchsia-600',
    borderCardChannelBg: 'from-rose-900 via-[#470620] to-pink-950',
    borderCardInnerBg: 'from-[#1a030d]/95 via-[#120209]/95 to-[#240414]/95',
    borderCardRingClass: 'ring-pink-300/90 border-rose-300/80',
    badgePillClass:
      'bg-gradient-to-b from-[#450620]/88 via-[#1c020c]/85 to-[#36051a]/88 border-pink-400/90 border-t-rose-200/85',
    badgeAnimClass: 'god-badge-fx-phantom',
    badgeTextStops: ['#fff1f2', '#fbcfe8', '#f43f5e', '#881337'],
    badgeGlintColor: '#fbcfe8',
    badgeHornStops: ['#4c0519', '#e11d48', '#fbcfe8'],
    badgeCrownFill: '#fbcfe8',
    badgeCrownFlame: '#f472b6',
    badgeCrownGem: '#f43f5e',
    nameAuraRadial:
      'radial-gradient(ellipse at center, rgba(244, 114, 182, 0.72) 0%, rgba(225, 29, 72, 0.45) 50%, transparent 78%)',
    nameHaloOuter: '#fbcfe8',
    nameHaloInner: '#f43f5e',
    nameCrownMetalStops: ['#fff1f2', '#fbcfe8', '#f43f5e', '#881337'],
    nameCrownFlameStops: ['#881337', '#f43f5e', '#f472b6', '#fff1f2'],
    nameCrownGemStops: ['#ffffff', '#f472b6', '#881337'],
    nameCrownBaseFill: '#4c0519',
    nameCrownBaseStroke: '#fbcfe8',
    nameCrownStudColor: '#ffe4e6',
    nameFlameOuterStops: ['#4c0519', '#e11d48', '#f472b6', '#ffe4e6'],
    nameFlameCoreStops: ['#f43f5e', '#fbcfe8', '#ffffff'],
    nameFlameDropShadow: 'drop-shadow(0 0 7px rgba(244,114,182,0.95))',
    nameLightningFill: '#fff1f2',
    nameLightningStroke: '#f43f5e',
    nameLightningGlow: '#f472b6',
    nameParticleColors: ['#ffe4e6', '#f472b6', '#fda4af', '#fb7185'],
    nameTextGradient: 'linear-gradient(180deg, #fff1f2 0%, #fbcfe8 30%, #f43f5e 65%, #9f1239 100%)',
    nameTextDropShadow: 'drop-shadow(0 0 9px rgba(244,63,94,0.95)) drop-shadow(0 0 18px rgba(244,114,182,0.7))',
    nameEffectClass: 'god-name-fx-phantom',
  },
};

export function isValidGodStyleId(val: unknown): val is GodStyleId {
  return typeof val === 'string' && val in GOD_STYLE_CONFIGS;
}

export function getGodStyleConfig(styleId?: GodStyleId | string): GodStyleConfig {
  if (isValidGodStyleId(styleId)) {
    return GOD_STYLE_CONFIGS[styleId];
  }
  return GOD_STYLE_CONFIGS['inferno-red'];
}

export function getGodPageThemeId(styleId?: GodStyleId | string): ThemeId {
  return getGodStyleConfig(styleId).pageThemeId;
}

/**
 * Resolves the primary GOD elemental style from a user's chosen name/title/border style
 * (prioritizing name -> title -> border -> default inferno-red).
 */
export function resolvePrimaryGodStyle(user?: {
  godNameStyle?: GodStyleId;
  godTitleStyle?: GodStyleId;
  godBorderStyle?: GodStyleId;
} | null): GodStyleId {
  if (!user) return 'inferno-red';
  if (isValidGodStyleId(user.godNameStyle)) return user.godNameStyle;
  if (isValidGodStyleId(user.godTitleStyle)) return user.godTitleStyle;
  if (isValidGodStyleId(user.godBorderStyle)) return user.godBorderStyle;
  return 'inferno-red';
}
