import React from 'react';
import { OwnerNameEffect, OwnerNameAnimation, OwnerThemeId, GodStyleId } from '../types';
import { getGodStyleConfig } from '../utils/godStyles';

export const OWNER_THEME_CONFIGS: Record<
  OwnerThemeId,
  {
    id: OwnerThemeId;
    name: string;
    description: string;
    cardBgClass: string;
    borderClass: string;
    glowClass: string;
    accentColor: string;
    accentBadgeClass: string;
    ambientOrbClass: string;
  }
> = {
  'royal-gold': {
    id: 'royal-gold',
    name: 'Royal Gold Glass',
    description: 'Nuansa kaca emas mewah dengan border & aura berkilau',
    cardBgClass: 'bg-gradient-to-br from-amber-950/60 via-yellow-950/45 to-slate-950/75 backdrop-blur-2xl',
    borderClass: 'border-amber-400/60 ring-1 ring-amber-400/35',
    glowClass: 'shadow-[0_0_30px_rgba(245,158,11,0.35)]',
    accentColor: '#fbbf24',
    accentBadgeClass: 'bg-amber-500/20 text-amber-300 border-amber-400/50',
    ambientOrbClass: 'bg-amber-500/25',
  },
  'cyberpunk-void': {
    id: 'cyberpunk-void',
    name: 'Cyberpunk Void Glass',
    description: 'Nuansa kaca futuristik gelap dengan bias neon cyan-magenta',
    cardBgClass: 'bg-gradient-to-br from-slate-950/70 via-cyan-950/45 to-fuchsia-950/55 backdrop-blur-2xl',
    borderClass: 'border-cyan-400/60 ring-1 ring-fuchsia-400/35',
    glowClass: 'shadow-[0_0_30px_rgba(6,182,212,0.35)]',
    accentColor: '#06b6d4',
    accentBadgeClass: 'bg-cyan-500/20 text-cyan-300 border-cyan-400/50',
    ambientOrbClass: 'bg-cyan-500/25',
  },
  'galactic-cosmos': {
    id: 'galactic-cosmos',
    name: 'Galactic Cosmos Glass',
    description: 'Nuansa kaca ruang angkasa dengan aura bintang & nebula',
    cardBgClass: 'bg-gradient-to-br from-purple-950/60 via-indigo-950/55 to-slate-950/75 backdrop-blur-2xl',
    borderClass: 'border-purple-400/60 ring-1 ring-indigo-400/35',
    glowClass: 'shadow-[0_0_30px_rgba(168,85,247,0.35)]',
    accentColor: '#a855f7',
    accentBadgeClass: 'bg-purple-500/20 text-purple-300 border-purple-400/50',
    ambientOrbClass: 'bg-purple-500/25',
  },
  'inferno-lava': {
    id: 'inferno-lava',
    name: 'Inferno Lava Glass',
    description: 'Nuansa kaca bara api dengan aura merah-oranye menyala',
    cardBgClass: 'bg-gradient-to-br from-rose-950/60 via-orange-950/50 to-slate-950/75 backdrop-blur-2xl',
    borderClass: 'border-orange-500/60 ring-1 ring-rose-500/35',
    glowClass: 'shadow-[0_0_30px_rgba(249,115,22,0.35)]',
    accentColor: '#f97316',
    accentBadgeClass: 'bg-orange-500/20 text-orange-300 border-orange-500/50',
    ambientOrbClass: 'bg-orange-500/25',
  },
  'aurora-glass': {
    id: 'aurora-glass',
    name: 'Aurora Frost Glass',
    description: 'Kaca kristal kutub dengan kilau mint, cyan & violet lembut',
    cardBgClass: 'bg-gradient-to-br from-teal-950/55 via-sky-950/50 to-violet-950/65 backdrop-blur-2xl',
    borderClass: 'border-teal-300/55 ring-1 ring-sky-300/30',
    glowClass: 'shadow-[0_0_30px_rgba(45,212,191,0.32)]',
    accentColor: '#2dd4bf',
    accentBadgeClass: 'bg-teal-500/20 text-teal-200 border-teal-300/45',
    ambientOrbClass: 'bg-teal-400/25',
  },
  'sakura-crystal': {
    id: 'sakura-crystal',
    name: 'Sakura Crystal Glass',
    description: 'Kaca kelopak mawar pastel dengan bias mutiara berkilau',
    cardBgClass: 'bg-gradient-to-br from-pink-950/55 via-rose-950/50 to-slate-950/75 backdrop-blur-2xl',
    borderClass: 'border-pink-300/55 ring-1 ring-rose-300/30',
    glowClass: 'shadow-[0_0_30px_rgba(244,114,182,0.34)]',
    accentColor: '#f472b6',
    accentBadgeClass: 'bg-pink-500/20 text-pink-200 border-pink-300/45',
    ambientOrbClass: 'bg-pink-400/25',
  },
  'emerald-glass': {
    id: 'emerald-glass',
    name: 'Emerald Jade Glass',
    description: 'Kaca zamrud elegan transparan dengan cahaya botanical',
    cardBgClass: 'bg-gradient-to-br from-emerald-950/55 via-teal-950/50 to-slate-950/75 backdrop-blur-2xl',
    borderClass: 'border-emerald-300/55 ring-1 ring-teal-300/30',
    glowClass: 'shadow-[0_0_30px_rgba(16,185,129,0.32)]',
    accentColor: '#34d399',
    accentBadgeClass: 'bg-emerald-500/20 text-emerald-200 border-emerald-300/45',
    ambientOrbClass: 'bg-emerald-400/25',
  },
  'frosted-obsidian': {
    id: 'frosted-obsidian',
    name: 'Frosted Obsidian Glass',
    description: 'Kaca gelap smoky minimalist dengan garis putih platinum',
    cardBgClass: 'bg-gradient-to-br from-slate-900/65 via-zinc-900/55 to-black/75 backdrop-blur-2xl',
    borderClass: 'border-white/25 ring-1 ring-white/15',
    glowClass: 'shadow-[0_0_26px_rgba(255,255,255,0.14)]',
    accentColor: '#e2e8f0',
    accentBadgeClass: 'bg-white/10 text-slate-100 border-white/25',
    ambientOrbClass: 'bg-white/12',
  },
  'default': {
    id: 'default',
    name: 'Default Sovereign Glass',
    description: 'Nuansa kaca klasik elegan profil Wayground',
    cardBgClass: 'bg-gradient-to-br from-slate-900/65 via-purple-950/35 to-slate-950/75 backdrop-blur-2xl',
    borderClass: 'border-white/18',
    glowClass: 'shadow-xl',
    accentColor: '#cbd5e1',
    accentBadgeClass: 'bg-white/10 text-slate-200 border-white/15',
    ambientOrbClass: 'bg-purple-500/15',
  },
};

export const OWNER_EFFECT_CONFIGS: Record<
  OwnerNameEffect,
  {
    id: OwnerNameEffect;
    name: string;
    description: string;
    gradientClass: string;
    glowColor: string;
    borderGlowClass: string;
    badgePillClass: string;
    sampleTextColor: string;
  }
> = {
  'gold-glow': {
    id: 'gold-glow',
    name: 'Gold Glow',
    description: 'Gradien Emas Neon Bersinar',
    gradientClass: 'bg-gradient-to-r from-amber-200 via-yellow-300 to-amber-500 bg-clip-text text-transparent',
    glowColor: 'rgba(245, 158, 11, 0.85)',
    borderGlowClass: 'border-amber-400/50 shadow-[0_0_15px_rgba(251,191,36,0.3)]',
    badgePillClass: 'bg-amber-500/20 text-amber-300 border-amber-400/40',
    sampleTextColor: '#fbbf24',
  },
  'cyberpunk-rgb': {
    id: 'cyberpunk-rgb',
    name: 'Cyberpunk RGB',
    description: 'Gradien Warna Aurora Neon Futuristik',
    gradientClass: 'bg-gradient-to-r from-fuchsia-400 via-cyan-300 to-emerald-400 bg-clip-text text-transparent',
    glowColor: 'rgba(6, 182, 212, 0.85)',
    borderGlowClass: 'border-cyan-400/50 shadow-[0_0_15px_rgba(34,211,238,0.3)]',
    badgePillClass: 'bg-cyan-500/20 text-cyan-300 border-cyan-400/40',
    sampleTextColor: '#22d3ee',
  },
  'fire-lava': {
    id: 'fire-lava',
    name: 'Fire / Lava',
    description: 'Gradien Warna Api Menyala',
    gradientClass: 'bg-gradient-to-r from-yellow-300 via-orange-500 to-red-600 bg-clip-text text-transparent',
    glowColor: 'rgba(239, 68, 68, 0.85)',
    borderGlowClass: 'border-orange-500/50 shadow-[0_0_15px_rgba(249,115,22,0.3)]',
    badgePillClass: 'bg-orange-500/20 text-orange-300 border-orange-500/40',
    sampleTextColor: '#f97316',
  },
  'holographic': {
    id: 'holographic',
    name: 'Holographic',
    description: 'Efek Warna Pelangi Holografik Berpindah',
    gradientClass: 'bg-gradient-to-r from-rose-300 via-violet-300 via-teal-200 to-amber-200 bg-clip-text text-transparent',
    glowColor: 'rgba(192, 132, 252, 0.85)',
    borderGlowClass: 'border-purple-400/50 shadow-[0_0_15px_rgba(192,132,252,0.3)]',
    badgePillClass: 'bg-purple-500/20 text-purple-300 border-purple-400/40',
    sampleTextColor: '#c084fc',
  },
  'diamond-ice': {
    id: 'diamond-ice',
    name: 'Diamond Ice',
    description: 'Gradien Biru Muda Es Berkilau',
    gradientClass: 'bg-gradient-to-r from-white via-cyan-200 to-sky-400 bg-clip-text text-transparent',
    glowColor: 'rgba(56, 189, 248, 0.9)',
    borderGlowClass: 'border-cyan-300/50 shadow-[0_0_15px_rgba(56,189,248,0.35)]',
    badgePillClass: 'bg-sky-500/20 text-sky-200 border-sky-400/40',
    sampleTextColor: '#7dd3fc',
  },
  'amethyst-void': {
    id: 'amethyst-void',
    name: 'Amethyst Void',
    description: 'Gradien Ungu Kehitaman Bernuansa Misterius',
    gradientClass: 'bg-gradient-to-r from-violet-300 via-purple-500 to-indigo-700 bg-clip-text text-transparent',
    glowColor: 'rgba(168, 85, 247, 0.9)',
    borderGlowClass: 'border-purple-500/50 shadow-[0_0_15px_rgba(168,85,247,0.35)]',
    badgePillClass: 'bg-purple-500/20 text-purple-300 border-purple-400/40',
    sampleTextColor: '#a855f7',
  },
  'emerald-matrix': {
    id: 'emerald-matrix',
    name: 'Emerald Matrix',
    description: 'Gradien Zamrud Hijau Neon Terang',
    gradientClass: 'bg-gradient-to-r from-emerald-300 via-green-400 to-teal-400 bg-clip-text text-transparent',
    glowColor: 'rgba(16, 185, 129, 0.85)',
    borderGlowClass: 'border-emerald-400/50 shadow-[0_0_15px_rgba(16,185,129,0.3)]',
    badgePillClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40',
    sampleTextColor: '#34d399',
  },
  'ocean-abyss': {
    id: 'ocean-abyss',
    name: 'Ocean Abyss',
    description: 'Gradien Biru Samudra Elektrik',
    gradientClass: 'bg-gradient-to-r from-cyan-400 via-blue-400 to-indigo-400 bg-clip-text text-transparent',
    glowColor: 'rgba(59, 130, 246, 0.85)',
    borderGlowClass: 'border-blue-400/50 shadow-[0_0_15px_rgba(59,130,246,0.3)]',
    badgePillClass: 'bg-blue-500/20 text-blue-300 border-blue-400/40',
    sampleTextColor: '#60a5fa',
  },
  'sunset-flare': {
    id: 'sunset-flare',
    name: 'Sunset Flare',
    description: 'Gradien Lembayung Senja Emas-Oranye',
    gradientClass: 'bg-gradient-to-r from-amber-300 via-orange-400 to-pink-500 bg-clip-text text-transparent',
    glowColor: 'rgba(251, 146, 60, 0.85)',
    borderGlowClass: 'border-amber-400/50 shadow-[0_0_15px_rgba(251,146,60,0.3)]',
    badgePillClass: 'bg-amber-500/20 text-amber-300 border-amber-400/40',
    sampleTextColor: '#fb923c',
  },
  'ruby-rose': {
    id: 'ruby-rose',
    name: 'Ruby Rose',
    description: 'Gradien Merah Delima & Magenta Mewah',
    gradientClass: 'bg-gradient-to-r from-rose-400 via-pink-500 to-rose-600 bg-clip-text text-transparent',
    glowColor: 'rgba(244, 63, 94, 0.85)',
    borderGlowClass: 'border-rose-400/50 shadow-[0_0_15px_rgba(244,63,94,0.3)]',
    badgePillClass: 'bg-rose-500/20 text-rose-300 border-rose-400/40',
    sampleTextColor: '#fb7185',
  },
  'purple-galaxy': {
    id: 'purple-galaxy',
    name: 'Purple Galaxy',
    description: 'Gradien Ungu Nebula Elektrik Kosmik',
    gradientClass: 'bg-gradient-to-r from-purple-300 via-violet-400 to-fuchsia-400 bg-clip-text text-transparent',
    glowColor: 'rgba(168, 85, 247, 0.85)',
    borderGlowClass: 'border-purple-400/50 shadow-[0_0_15px_rgba(168,85,247,0.3)]',
    badgePillClass: 'bg-purple-500/20 text-purple-300 border-purple-400/40',
    sampleTextColor: '#c084fc',
  },
  'neon-mint': {
    id: 'neon-mint',
    name: 'Neon Mint',
    description: 'Gradien Hijau Mint Cyan Segar',
    gradientClass: 'bg-gradient-to-r from-teal-200 via-emerald-300 to-cyan-300 bg-clip-text text-transparent',
    glowColor: 'rgba(45, 212, 191, 0.85)',
    borderGlowClass: 'border-teal-400/50 shadow-[0_0_15px_rgba(45,212,191,0.3)]',
    badgePillClass: 'bg-teal-500/20 text-teal-300 border-teal-400/40',
    sampleTextColor: '#2dd4bf',
  },
  'ice-blue': {
    id: 'ice-blue',
    name: 'Ice Crystal Blue',
    description: 'Gradien Es Arktik Kristal Bersinar',
    gradientClass: 'bg-gradient-to-r from-sky-200 via-cyan-300 to-blue-300 bg-clip-text text-transparent',
    glowColor: 'rgba(56, 189, 248, 0.85)',
    borderGlowClass: 'border-sky-400/50 shadow-[0_0_15px_rgba(56,189,248,0.3)]',
    badgePillClass: 'bg-sky-500/20 text-sky-300 border-sky-400/40',
    sampleTextColor: '#38bdf8',
  },
  'electric-violet': {
    id: 'electric-violet',
    name: 'Electric Violet',
    description: 'Gradien Violet Ultra Elektrik Dinamis',
    gradientClass: 'bg-gradient-to-r from-indigo-300 via-violet-400 to-purple-500 bg-clip-text text-transparent',
    glowColor: 'rgba(139, 92, 246, 0.85)',
    borderGlowClass: 'border-violet-400/50 shadow-[0_0_15px_rgba(139,92,246,0.3)]',
    badgePillClass: 'bg-violet-500/20 text-violet-300 border-violet-400/40',
    sampleTextColor: '#a78bfa',
  },
  'prism-glass': {
    id: 'prism-glass',
    name: 'Crystal Prism Glass',
    description: 'Bias Kaca Kristal Putih-Cyan-Lavender Bening',
    gradientClass: 'bg-gradient-to-r from-white via-sky-200 via-violet-200 to-rose-200 bg-clip-text text-transparent',
    glowColor: 'rgba(186, 230, 253, 0.92)',
    borderGlowClass: 'border-sky-200/60 shadow-[0_0_16px_rgba(186,230,253,0.38)]',
    badgePillClass: 'bg-sky-400/20 text-sky-100 border-sky-200/45',
    sampleTextColor: '#e0f2fe',
  },
  'sakura-blossom': {
    id: 'sakura-blossom',
    name: 'Sakura Blossom',
    description: 'Gradien Kelopak Sakura Pink Mutiara & Peach',
    gradientClass: 'bg-gradient-to-r from-pink-200 via-rose-300 to-fuchsia-400 bg-clip-text text-transparent',
    glowColor: 'rgba(244, 114, 182, 0.9)',
    borderGlowClass: 'border-pink-300/55 shadow-[0_0_15px_rgba(244,114,182,0.35)]',
    badgePillClass: 'bg-pink-500/20 text-pink-200 border-pink-300/45',
    sampleTextColor: '#f472b6',
  },
  'aurora-borealis': {
    id: 'aurora-borealis',
    name: 'Aurora Borealis',
    description: 'Spektrum Cahaya Kutub Mint, Cyan & Indigo',
    gradientClass: 'bg-gradient-to-r from-emerald-200 via-teal-300 via-sky-300 to-indigo-400 bg-clip-text text-transparent',
    glowColor: 'rgba(45, 212, 191, 0.9)',
    borderGlowClass: 'border-teal-300/55 shadow-[0_0_15px_rgba(45,212,191,0.35)]',
    badgePillClass: 'bg-teal-500/20 text-teal-200 border-teal-300/45',
    sampleTextColor: '#2dd4bf',
  },
  'cyber-lime': {
    id: 'cyber-lime',
    name: 'Cyber Lime Volt',
    description: 'Gradien Hijau Voltase Neon & Zamrud Cerah',
    gradientClass: 'bg-gradient-to-r from-lime-200 via-lime-400 to-emerald-400 bg-clip-text text-transparent',
    glowColor: 'rgba(163, 230, 53, 0.9)',
    borderGlowClass: 'border-lime-400/55 shadow-[0_0_15px_rgba(163,230,53,0.35)]',
    badgePillClass: 'bg-lime-500/20 text-lime-200 border-lime-400/45',
    sampleTextColor: '#a3e635',
  },
  'solar-eclipse': {
    id: 'solar-eclipse',
    name: 'Solar Eclipse',
    description: 'Gradien Korona Emas, Oranye & Merah Gerhana',
    gradientClass: 'bg-gradient-to-r from-amber-200 via-orange-400 to-rose-500 bg-clip-text text-transparent',
    glowColor: 'rgba(251, 146, 60, 0.92)',
    borderGlowClass: 'border-orange-400/55 shadow-[0_0_15px_rgba(251,146,60,0.35)]',
    badgePillClass: 'bg-orange-500/20 text-orange-200 border-orange-400/45',
    sampleTextColor: '#fb923c',
  },
  'nebula-dream': {
    id: 'nebula-dream',
    name: 'Nebula Dream',
    description: 'Gradien Kosmik Indigo, Orchid & Biru Langit',
    gradientClass: 'bg-gradient-to-r from-sky-300 via-violet-300 to-fuchsia-400 bg-clip-text text-transparent',
    glowColor: 'rgba(192, 132, 252, 0.9)',
    borderGlowClass: 'border-fuchsia-400/55 shadow-[0_0_15px_rgba(192,132,252,0.35)]',
    badgePillClass: 'bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-400/45',
    sampleTextColor: '#e879f9',
  },
  'frost-platinum': {
    id: 'frost-platinum',
    name: 'Frost Platinum',
    description: 'Logam Chrome Perak Cair & Kilau Es Arktik',
    gradientClass: 'bg-gradient-to-r from-white via-slate-200 via-sky-200 to-slate-400 bg-clip-text text-transparent',
    glowColor: 'rgba(226, 232, 240, 0.9)',
    borderGlowClass: 'border-slate-300/55 shadow-[0_0_15px_rgba(226,232,240,0.3)]',
    badgePillClass: 'bg-slate-400/20 text-slate-100 border-slate-300/45',
    sampleTextColor: '#e2e8f0',
  },
  'crimson-inferno': {
    id: 'crimson-inferno',
    name: 'GOD Crimson Inferno',
    description: 'Font Merah Menyala Melayang, Bertanduk, Stroke Gelap & Api Merah Eksklusif GOD',
    gradientClass: 'bg-gradient-to-b from-red-400 via-red-500 to-red-700 bg-clip-text text-transparent',
    glowColor: 'rgba(255, 15, 35, 0.98)',
    borderGlowClass: 'border-red-500/80 shadow-[0_0_20px_rgba(239,68,68,0.55)]',
    badgePillClass: 'bg-red-500/20 text-red-300 border-red-500/50',
    sampleTextColor: '#ff1a2b',
  },
  'seraphic-white': {
    id: 'seraphic-white',
    name: 'Seraphic Pearl White',
    description: 'Putih mutiara berkilau murni dengan cahaya perak halus & aura kristal elegan',
    gradientClass: 'bg-gradient-to-b from-white via-zinc-100 to-zinc-300 bg-clip-text text-transparent',
    glowColor: 'rgba(255, 255, 255, 0.72)',
    borderGlowClass: 'border-white/60 shadow-[0_0_16px_rgba(255,255,255,0.32)]',
    badgePillClass: 'bg-white/12 text-zinc-100 border-white/40',
    sampleTextColor: '#f8fafc',
  },
  'titanium-ash': {
    id: 'titanium-ash',
    name: 'Titanium Chrome Ash',
    description: 'Abu-abu titanium metalik dengan gradasi gunmetal halus & kilau baja',
    gradientClass: 'bg-gradient-to-b from-slate-200 via-slate-400 to-slate-600 bg-clip-text text-transparent',
    glowColor: 'rgba(148, 155, 168, 0.68)',
    borderGlowClass: 'border-slate-400/60 shadow-[0_0_16px_rgba(148,155,168,0.32)]',
    badgePillClass: 'bg-slate-500/20 text-slate-200 border-slate-400/45',
    sampleTextColor: '#949ba8',
  },
  'obsidian-black': {
    id: 'obsidian-black',
    name: 'Obsidian Eclipse Black',
    description: 'Hitam kaca obsidian mengilap dengan kabut gerhana lembut—tetap jelas terbaca tanpa pinggiran putih',
    gradientClass: 'bg-gradient-to-b from-zinc-400 via-zinc-800 to-zinc-950 bg-clip-text text-transparent [filter:drop-shadow(0_0_5px_rgba(182,190,214,0.52))_drop-shadow(0_0_12px_rgba(118,126,152,0.36))]',
    glowColor: 'rgba(176, 184, 208, 0.56)',
    borderGlowClass: 'border-zinc-400/55 shadow-[0_0_18px_rgba(172,180,204,0.28)]',
    badgePillClass: 'bg-zinc-950/95 text-zinc-200 border-zinc-500/60',
    sampleTextColor: '#12141a',
  },
  'sovereign-gold': {
    id: 'sovereign-gold',
    name: 'Owner Sovereign Gold',
    description: 'Emas Kerajaan Melayang, Sayap Agung, Stroke Obsidian & Debu Bintang Eksklusif Owner',
    gradientClass: 'bg-gradient-to-b from-amber-100 via-yellow-300 to-amber-600 bg-clip-text text-transparent',
    glowColor: 'rgba(251, 191, 36, 0.95)',
    borderGlowClass: 'border-amber-400/80 shadow-[0_0_20px_rgba(251,191,36,0.5)]',
    badgePillClass: 'bg-amber-500/20 text-amber-200 border-amber-400/60',
    sampleTextColor: '#fde047',
  },
  'celestial-aegis': {
    id: 'celestial-aegis',
    name: 'Owner Celestial Aegis',
    description: 'Kristal Safir & Perak Surgawi dengan Aura Bintang Biru-Emas Eksklusif Owner',
    gradientClass: 'bg-gradient-to-b from-sky-100 via-cyan-300 to-amber-300 bg-clip-text text-transparent',
    glowColor: 'rgba(56, 189, 248, 0.95)',
    borderGlowClass: 'border-cyan-400/80 shadow-[0_0_20px_rgba(56,189,248,0.5)]',
    badgePillClass: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/60',
    sampleTextColor: '#38bdf8',
  },
  'imperial-amethyst': {
    id: 'imperial-amethyst',
    name: 'Owner Imperial Amethyst',
    description: 'Ungu Bangsawan & Emas Kerajaan dengan Kilau Berlian Eksklusif Owner',
    gradientClass: 'bg-gradient-to-b from-purple-100 via-fuchsia-300 to-amber-300 bg-clip-text text-transparent',
    glowColor: 'rgba(192, 132, 252, 0.95)',
    borderGlowClass: 'border-purple-400/80 shadow-[0_0_20px_rgba(192,132,252,0.5)]',
    badgePillClass: 'bg-purple-500/20 text-purple-200 border-purple-400/60',
    sampleTextColor: '#c084fc',
  },
  'royal-emerald': {
    id: 'royal-emerald',
    name: 'Owner Royal Emerald',
    description: 'Zamrud Kekaisaran & Emas Murni dengan Sayap Cahaya Eksklusif Owner',
    gradientClass: 'bg-gradient-to-b from-emerald-100 via-emerald-300 to-amber-300 bg-clip-text text-transparent',
    glowColor: 'rgba(52, 211, 153, 0.95)',
    borderGlowClass: 'border-emerald-400/80 shadow-[0_0_20px_rgba(16,185,129,0.5)]',
    badgePillClass: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/60',
    sampleTextColor: '#34d399',
  },
  'default': {
    id: 'default',
    name: 'Default Klasik',
    description: 'Teks Putih Elegan Standar',
    gradientClass: 'text-white',
    glowColor: 'transparent',
    borderGlowClass: 'border-slate-700',
    badgePillClass: 'bg-slate-800 text-slate-300 border-slate-700',
    sampleTextColor: '#ffffff',
  },
};

export const OWNER_ANIMATION_CONFIGS: Record<
  OwnerNameAnimation,
  {
    id: OwnerNameAnimation;
    name: string;
    description: string;
    animationClass: string;
    iconSymbol: string;
  }
> = {
  'shimmer': {
    id: 'shimmer',
    name: 'Shimmer / Glossy',
    description: 'Efek kilauan cahaya melintasi teks secara berkala',
    animationClass: 'animate-owner-shimmer',
    iconSymbol: '✦',
  },
  'neon-glow': {
    id: 'neon-glow',
    name: 'Neon Glow Pulse',
    description: 'Efek pendaran bayangan neon berkedip lembut',
    animationClass: 'animate-owner-neon',
    iconSymbol: '✺',
  },
  'pulse-wave': {
    id: 'pulse-wave',
    name: 'Text Pulse / Wave',
    description: 'Efek teks bergelombang & berdenyut mengikuti irama',
    animationClass: 'animate-owner-pulse-wave',
    iconSymbol: '≋',
  },
  'flame-flicker': {
    id: 'flame-flicker',
    name: 'Flame Flicker',
    description: 'Efek bayangan bergetar lembut seperti kobaran api',
    animationClass: 'animate-owner-flame-flicker',
    iconSymbol: '❖',
  },
  'glitch': {
    id: 'glitch',
    name: 'Glitch Effect',
    description: 'Efek teks terdistorsi singkat khas cyberpunk',
    animationClass: 'animate-owner-glitch',
    iconSymbol: 'ϟ',
  },
  'aurora-flow': {
    id: 'aurora-flow',
    name: 'Aurora Flow',
    description: 'Efek pergeseran spektrum aurora bernapas dinamis',
    animationClass: 'animate-owner-aurora-flow',
    iconSymbol: '◎',
  },
  'cosmic-sparkle': {
    id: 'cosmic-sparkle',
    name: 'Cosmic Sparkle',
    description: 'Pendaran kerlap-kerlip bintang celestial berkilau',
    animationClass: 'animate-owner-cosmic-sparkle',
    iconSymbol: '✧',
  },
  'electric-spark': {
    id: 'electric-spark',
    name: 'Lightning Bolt',
    description: 'Sentakan kilat listrik voltase tinggi futuristik',
    animationClass: 'animate-owner-electric-spark',
    iconSymbol: '⚡',
  },
  'rainbow-cycle': {
    id: 'rainbow-cycle',
    name: 'Rainbow Cycle',
    description: 'Aliran spektrum warna pelangi 360° dinamis',
    animationClass: 'animate-owner-rainbow-cycle',
    iconSymbol: '◉',
  },
  'floating-levitate': {
    id: 'floating-levitate',
    name: 'Floating Levitate',
    description: 'Efek teks melayang mengambang vertikal lembut',
    animationClass: 'animate-owner-floating-levitate',
    iconSymbol: '▲',
  },
  'heartbeat-pulse': {
    id: 'heartbeat-pulse',
    name: 'Heartbeat Rhythm',
    description: 'Detak jantung ritmik kinetik bertenaga',
    animationClass: 'animate-owner-heartbeat-pulse',
    iconSymbol: '♥',
  },
  'neon-breathe': {
    id: 'neon-breathe',
    name: 'Deep Neon Breath',
    description: 'Pendaran napas neon memudar dan menguat elegan',
    animationClass: 'animate-owner-neon-breathe',
    iconSymbol: '❂',
  },
  'crystal-prism': {
    id: 'crystal-prism',
    name: 'Crystal Prism',
    description: 'Pantulan kilau kristal berlian berkerlip',
    animationClass: 'animate-owner-crystal-prism',
    iconSymbol: '⟡',
  },
  'liquid-glass': {
    id: 'liquid-glass',
    name: 'Liquid Glass Sheen',
    description: 'Pantulan cahaya kaca cair halus melintasi teks',
    animationClass: 'animate-owner-liquid-glass',
    iconSymbol: '◇',
  },
  'cyber-scan': {
    id: 'cyber-scan',
    name: 'Cyber Scanline',
    description: 'Sapuan laser holografik futuristik berkedip tajam',
    animationClass: 'animate-owner-cyber-scan',
    iconSymbol: '⊞',
  },
  'meteor-glow': {
    id: 'meteor-glow',
    name: 'Meteor Trail Glow',
    description: 'Kilatan ekor meteor menyala lembut ke atas',
    animationClass: 'animate-owner-meteor-glow',
    iconSymbol: '☄',
  },
  'wave-glide': {
    id: 'wave-glide',
    name: 'Silk Wave Glide',
    description: 'Aliran gelombang sutra dinamis penuh warna',
    animationClass: 'animate-owner-wave-glide',
    iconSymbol: '∿',
  },
  'frost-shimmer': {
    id: 'frost-shimmer',
    name: 'Arctic Frost Shimmer',
    description: 'Pendaran es kristal dingin berpendar bening',
    animationClass: 'animate-owner-frost-shimmer',
    iconSymbol: '❄',
  },
  'solar-flare-pulse': {
    id: 'solar-flare-pulse',
    name: 'Solar Corona Pulse',
    description: 'Denyutan korona matahari hangat berenergi',
    animationClass: 'animate-owner-solar-flare-pulse',
    iconSymbol: '☀',
  },
  'sovereign-float': {
    id: 'sovereign-float',
    name: 'Sovereign Levitate',
    description: 'Efek melayang agung dengan pendaran emas bangsawan',
    animationClass: 'animate-owner-sovereign-float',
    iconSymbol: '♛',
  },
  'royal-aurora': {
    id: 'royal-aurora',
    name: 'Royal Aura Pulse',
    description: 'Aura mahkota berkilau lembut dengan pantulan megah',
    animationClass: 'animate-owner-royal-aurora-anim',
    iconSymbol: '✦',
  },
  'starlight-drift': {
    id: 'starlight-drift',
    name: 'Starlight Drift',
    description: 'Kerlap debu bintang surgawi melayang elegan',
    animationClass: 'animate-owner-starlight-drift-anim',
    iconSymbol: '✧',
  },
  'none': {
    id: 'none',
    name: 'Tanpa Animasi',
    description: 'Tampilan statik jernih elegan',
    animationClass: '',
    iconSymbol: '—',
  },
};

// Cycle of vibrant distinct presets to guarantee no two people share identical colors if they haven't chosen yet
export const DISTINCT_NAME_PALETTES: OwnerNameEffect[] = [
  'cyberpunk-rgb',
  'emerald-matrix',
  'sunset-flare',
  'ocean-abyss',
  'ruby-rose',
  'purple-galaxy',
  'neon-mint',
  'fire-lava',
  'ice-blue',
  'gold-glow',
  'electric-violet',
  'holographic',
];

/**
 * Calculates a deterministic distinct color preset based on username hash
 * Ensures every single person has a unique, stylish color on the web by default!
 */
export function getDeterministicEffectForUsername(username: string): OwnerNameEffect {
  if (!username) return 'cyberpunk-rgb';
  const clean = username.replace(/^@/, '').toLowerCase().trim();
  let hash = 0;
  for (let i = 0; i < clean.length; i++) {
    hash = (hash << 5) - hash + clean.charCodeAt(i);
    hash |= 0;
  }
  const index = Math.abs(hash) % DISTINCT_NAME_PALETTES.length;
  return DISTINCT_NAME_PALETTES[index];
}

export interface OwnerNameTextProps {
  name: string;
  isGod?: boolean;
  isOwner?: boolean;
  isVip?: boolean;
  effect?: OwnerNameEffect;
  animation?: OwnerNameAnimation;
  godStyle?: GodStyleId;
  className?: string;
  style?: React.CSSProperties;
  title?: string;
}

export const OwnerNameText: React.FC<OwnerNameTextProps> = ({
  name,
  isGod = false,
  isOwner = false,
  isVip = false,
  effect,
  animation,
  godStyle,
  className = '',
  style,
  title,
}) => {
  const uid = React.useId().replace(/:/g, '');
  const isPrivileged = Boolean(isGod || isOwner || isVip);

  // Non-VIP, non-Owner, and non-GOD accounts render with classic clean text
  if (!isPrivileged) {
    return (
      <span
        title={title || `@${name}`}
        style={style}
        className={`inline-flex items-center font-bold tracking-normal leading-normal text-white ${className}`}
      >
        {name}
      </span>
    );
  }

  const defaultEffect: OwnerNameEffect = isGod
    ? 'crimson-inferno'
    : isOwner
    ? 'sovereign-gold'
    : 'cyberpunk-rgb';

  const rawRequestedEffect: OwnerNameEffect =
    effect && effect !== 'default'
      ? effect
      : defaultEffect;

  const ownerOnlyEffects: OwnerNameEffect[] = ['sovereign-gold', 'celestial-aegis', 'imperial-amethyst', 'royal-emerald'];
  const effectiveEffect: OwnerNameEffect =
    !isGod && rawRequestedEffect === 'crimson-inferno'
      ? defaultEffect
      : !isOwner && !isGod && ownerOnlyEffects.includes(rawRequestedEffect)
      ? defaultEffect
      : rawRequestedEffect;

  const effectConfig = OWNER_EFFECT_CONFIGS[effectiveEffect] || OWNER_EFFECT_CONFIGS[defaultEffect];
  const effectiveAnim = animation || (isGod ? 'flame-flicker' : isOwner ? 'sovereign-float' : 'none');
  const animConfig = OWNER_ANIMATION_CONFIGS[effectiveAnim] || OWNER_ANIMATION_CONFIGS['none'];

  // Apply epic horned + fiery infernal name style EXCLUSIVELY for logged-in GOD accounts
  const showGodInfernalStyle = Boolean(isGod);
  // Apply regal winged-crown + golden stardust Sovereign style EXCLUSIVELY for Owner accounts
  const showOwnerSovereignStyle = Boolean(isOwner && !isGod);

  if (showGodInfernalStyle) {
    // Keep overflow-visible everywhere so floating crown, halo, lightning & sparks NEVER clip
    const outerClasses = className
      .replace(/\btruncate\b/g, '')
      .replace(/\boverflow-hidden\b/g, '')
      .trim();

    const cfg = getGodStyleConfig(godStyle);
    const redFlameOuterId = `name-rflame-out-${uid}`;
    const redFlameCoreId = `name-rflame-core-${uid}`;
    const crownMetalId = `god-crown-metal-${uid}`;
    const crownFireId = `god-crown-fire-${uid}`;
    const crownGemId = `god-crown-gem-${uid}`;

    // Float smoothly by default, or apply user-selected motion animation
    const extraMotionClass =
      effectiveAnim === 'none' || effectiveAnim === 'flame-flicker' || effectiveAnim === 'floating-levitate'
        ? 'animate-god-float'
        : animConfig.animationClass;

    // Use the selected GOD elemental gradient by default (or when synced with linkedNameEffect),
    // while still honoring custom VIP/Owner text gradients if user explicitly picked another one.
    const useGodElementalGradient =
      !effect ||
      effect === 'default' ||
      effect === 'crimson-inferno' ||
      effect === cfg.linkedNameEffect;

    const glowColor = cfg.id === 'obsidian-black' ? cfg.swatchSecondary : cfg.swatchPrimary;

    return (
      <span
        title={title || `@${name} (GOD — ${cfg.name})`}
        style={{ ['--owner-glow-color' as any]: glowColor }}
        className={`relative inline-flex items-center overflow-visible align-middle px-[0.32em] pt-[0.34em] pb-[0.12em] ${extraMotionClass} ${cfg.nameEffectClass} ${outerClasses}`}
      >
        {/* 1. BREATHING DIVINE ELEMENTAL NOVA AURA BEHIND NAME */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-x-[0.2em] top-[0.22em] -bottom-[0.06em] rounded-full blur-[10px] z-0 animate-god-nova-pulse"
          style={{
            background: cfg.nameAuraRadial,
          }}
        />

        {/* 2. SPINNING SACRED ELEMENTAL HALO RING BEHIND THE FLOATING CROWN */}
        <svg
          viewBox="0 0 44 44"
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 -top-[0.18em] w-[1.0em] h-[1.0em] overflow-visible z-10 animate-god-halo-spin"
        >
          <circle
            cx="22"
            cy="22"
            r="16"
            fill="none"
            stroke={cfg.nameHaloOuter}
            strokeWidth="1.2"
            strokeDasharray="4 3 1.5 3"
            opacity="0.88"
          />
          <circle
            cx="22"
            cy="22"
            r="11.5"
            fill="none"
            stroke={cfg.nameHaloInner}
            strokeWidth="1.4"
            strokeDasharray="6 4"
            opacity="0.92"
          />
        </svg>

        {/* 3. FLOATING ELEMENTAL CROWN EXCLUSIVE TO GOD */}
        <svg
          viewBox="0 0 80 56"
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 -top-[0.26em] w-[1.55em] h-[1.08em] overflow-visible z-30 animate-god-crown-levitate"
          style={{
            filter: `drop-shadow(0 0 6px ${glowColor}) drop-shadow(0 -2px 11px ${cfg.swatchSecondary})`,
          }}
        >
          <defs>
            <linearGradient id={crownMetalId} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={cfg.nameCrownMetalStops[0]} />
              <stop offset="30%" stopColor={cfg.nameCrownMetalStops[1]} />
              <stop offset="68%" stopColor={cfg.nameCrownMetalStops[2]} />
              <stop offset="100%" stopColor={cfg.nameCrownMetalStops[3]} />
            </linearGradient>
            <linearGradient id={crownFireId} x1="0%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stopColor={cfg.nameCrownFlameStops[0]} />
              <stop offset="40%" stopColor={cfg.nameCrownFlameStops[1]} />
              <stop offset="75%" stopColor={cfg.nameCrownFlameStops[2]} />
              <stop offset="100%" stopColor={cfg.nameCrownFlameStops[3]} />
            </linearGradient>
            <radialGradient id={crownGemId} cx="50%" cy="40%" r="60%">
              <stop offset="0%" stopColor={cfg.nameCrownGemStops[0]} />
              <stop offset="40%" stopColor={cfg.nameCrownGemStops[1]} />
              <stop offset="100%" stopColor={cfg.nameCrownGemStops[2]} />
            </radialGradient>
          </defs>

          {/* Live Erupting Elemental Tongues Rising From Crown Spires */}
          <g className="animate-god-crown-flame">
            <path
              d="M40 0 C44 8, 48 13, 45 23 C43.5 27, 41.5 28, 40 28 C38.5 28, 36.5 27, 35 23 C32 13, 36 8, 40 0 Z"
              fill={`url(#${crownFireId})`}
            />
            <path
              d="M21 8 C24.5 14, 27 19, 24.5 27 C23 29.5, 20 29.5, 18.5 27 C16 20, 18 14, 21 8 Z"
              fill={`url(#${crownFireId})`}
            />
            <path
              d="M59 8 C62 14, 64 20, 61.5 27 C60 29.5, 57 29.5, 55.5 27 C53 19, 55.5 14, 59 8 Z"
              fill={`url(#${crownFireId})`}
            />
            <path
              d="M9 17 C12 20, 14 25, 12.5 31 C10 31, 8 28, 9 17 Z"
              fill={`url(#${crownFireId})`}
              opacity="0.9"
            />
            <path
              d="M71 17 C68 20, 66 25, 67.5 31 C70 31, 72 28, 71 17 Z"
              fill={`url(#${crownFireId})`}
              opacity="0.9"
            />
          </g>

          {/* Sculpted 5-Spire Imperial Elemental Crown Frame */}
          <path
            d="M14 45 L10 25 L24 34 L31 20 L40 31 L49 20 L56 34 L70 25 L66 45 Q40 50 14 45 Z"
            fill={`url(#${crownMetalId})`}
            stroke={cfg.borderStrokeDark}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />

          {/* Crown Base Band */}
          <path
            d="M15 44 Q40 48.5 65 44 L64 48.5 Q40 53 16 48.5 Z"
            fill={cfg.nameCrownBaseFill}
            stroke={cfg.nameCrownBaseStroke}
            strokeWidth="1.1"
          />

          {/* Glowing Center Diamond Core Gem & Side Studs */}
          <polygon
            points="40,34 44,39.5 40,45 36,39.5"
            fill={`url(#${crownGemId})`}
            stroke={cfg.swatchHighlight}
            strokeWidth="1"
          />
          <circle cx="26" cy="41.5" r="2.2" fill={cfg.nameCrownStudColor} />
          <circle cx="54" cy="41.5" r="2.2" fill={cfg.nameCrownStudColor} />
        </svg>

        {/* 4. ROARING MULTI-LAYERED ELEMENTAL ENERGY WALL BEHIND TEXT */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-[0.12em] top-[0.24em] bottom-[0.06em] flex items-end justify-between overflow-visible z-0"
          style={{ filter: cfg.nameFlameDropShadow }}
        >
          <svg
            viewBox="0 0 24 30"
            className="w-[0.86em] h-[1.12em] overflow-visible animate-god-flame-dance"
          >
            <defs>
              <linearGradient id={redFlameOuterId} x1="0%" y1="100%" x2="0%" y2="0%">
                <stop offset="0%" stopColor={cfg.nameFlameOuterStops[0]} stopOpacity="0.96" />
                <stop offset="45%" stopColor={cfg.nameFlameOuterStops[1]} stopOpacity="0.98" />
                <stop offset="82%" stopColor={cfg.nameFlameOuterStops[2]} stopOpacity="1" />
                <stop offset="100%" stopColor={cfg.nameFlameOuterStops[3]} stopOpacity="1" />
              </linearGradient>
              <linearGradient id={redFlameCoreId} x1="0%" y1="100%" x2="0%" y2="0%">
                <stop offset="0%" stopColor={cfg.nameFlameCoreStops[0]} stopOpacity="0.96" />
                <stop offset="60%" stopColor={cfg.nameFlameCoreStops[1]} stopOpacity="0.98" />
                <stop offset="100%" stopColor={cfg.nameFlameCoreStops[2]} stopOpacity="1" />
              </linearGradient>
            </defs>
            <path
              d="M12 2 C16 8, 21 13, 19 22 C18 27, 15 29, 12 29 C9 29, 6 27, 5 22 C3 14, 8 8, 12 2 Z"
              fill={`url(#${redFlameOuterId})`}
            />
            <path
              d="M12 9 C14 13, 16 17, 15 23 C14 26, 13 27, 12 27 C11 27, 10 26, 9 23 C8 18, 10 13, 12 9 Z"
              fill={`url(#${redFlameCoreId})`}
            />
          </svg>

          <svg
            viewBox="0 0 24 30"
            className="w-[0.98em] h-[1.24em] -mx-[0.14em] overflow-visible animate-god-flame-tongue"
            style={{ animationDelay: '0.16s' }}
          >
            <path
              d="M12 1 C17 7, 22 13, 19 23 C18 27, 15 29, 12 29 C9 29, 6 27, 5 23 C2 13, 7 7, 12 1 Z"
              fill={`url(#${redFlameOuterId})`}
            />
            <path
              d="M12 8 C15 12, 17 17, 15 23 C14 26, 13 27, 12 27 C11 27, 10 26, 9 23 C7 17, 9 12, 12 8 Z"
              fill={`url(#${redFlameCoreId})`}
            />
          </svg>

          <svg
            viewBox="0 0 24 30"
            className="w-[1.12em] h-[1.36em] -mx-[0.16em] overflow-visible animate-god-flame-tongue-alt"
          >
            <path
              d="M12 0.5 C17.5 7, 23 13.5, 19.5 23.5 C18 27.5, 15 29.5, 12 29.5 C9 29.5, 6 27.5, 4.5 23.5 C1 13.5, 6.5 7, 12 0.5 Z"
              fill={`url(#${redFlameOuterId})`}
            />
            <path
              d="M12 7.5 C15 12, 17.5 17, 15 23.5 C14 26.5, 13 27.5, 12 27.5 C11 27.5, 10 26.5, 9 23.5 C6.5 17, 9 12, 12 7.5 Z"
              fill={`url(#${redFlameCoreId})`}
            />
          </svg>

          <svg
            viewBox="0 0 24 30"
            className="w-[0.98em] h-[1.24em] -mx-[0.14em] overflow-visible animate-god-flame-dance"
            style={{ animationDelay: '0.32s' }}
          >
            <path
              d="M12 1 C17 7, 22 13, 19 23 C18 27, 15 29, 12 29 C9 29, 6 27, 5 23 C2 13, 7 7, 12 1 Z"
              fill={`url(#${redFlameOuterId})`}
            />
            <path
              d="M12 8 C15 12, 17 17, 15 23 C14 26, 13 27, 12 27 C11 27, 10 26, 9 23 C7 17, 9 12, 12 8 Z"
              fill={`url(#${redFlameCoreId})`}
            />
          </svg>

          <svg
            viewBox="0 0 24 30"
            className="w-[0.86em] h-[1.12em] overflow-visible animate-god-flame-tongue"
            style={{ animationDelay: '0.48s' }}
          >
            <path
              d="M12 2 C16 8, 21 13, 19 22 C18 27, 15 29, 12 29 C9 29, 6 27, 5 22 C3 14, 8 8, 12 2 Z"
              fill={`url(#${redFlameOuterId})`}
            />
            <path
              d="M12 9 C14 13, 16 17, 15 23 C14 26, 13 27, 12 27 C11 27, 10 26, 9 23 C8 18, 10 13, 12 9 Z"
              fill={`url(#${redFlameCoreId})`}
            />
          </svg>
        </span>

        {/* 5. CRACKLING ELEMENTAL LIGHTNING ARCS ON FLANKS */}
        <svg
          viewBox="0 0 20 32"
          aria-hidden="true"
          className="pointer-events-none absolute -left-[0.26em] top-[0.26em] w-[0.58em] h-[0.98em] overflow-visible z-20 animate-god-lightning-flash"
          style={{ filter: `drop-shadow(0 0 6px ${cfg.nameLightningGlow})` }}
        >
          <path
            d="M15 2 L6 13 L12 15 L4 30 L14 16 L8 14 Z"
            fill={cfg.nameLightningFill}
            stroke={cfg.nameLightningStroke}
            strokeWidth="0.9"
          />
        </svg>
        <svg
          viewBox="0 0 20 32"
          aria-hidden="true"
          className="pointer-events-none absolute -right-[0.26em] top-[0.26em] w-[0.58em] h-[0.98em] overflow-visible z-20 animate-god-lightning-flash"
          style={{ animationDelay: '1.25s', filter: `drop-shadow(0 0 6px ${cfg.nameLightningGlow})` }}
        >
          <path
            d="M5 2 L14 13 L8 15 L16 30 L6 16 L12 14 Z"
            fill={cfg.nameLightningFill}
            stroke={cfg.nameLightningStroke}
            strokeWidth="0.9"
          />
        </svg>

        {/* 6. RISING ELEMENTAL SPARKS & STARLIGHT */}
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible z-30">
          <span
            className="absolute left-[6%] bottom-[22%] w-[3px] h-[3px] rounded-full animate-god-ember"
            style={{ backgroundColor: cfg.nameParticleColors[0], boxShadow: `0 0 8px ${cfg.nameParticleColors[0]}` }}
          />
          <span
            className="absolute left-[22%] bottom-[36%] w-[3px] h-[3px] rounded-full animate-god-ember-alt"
            style={{ animationDelay: '0.25s', backgroundColor: cfg.nameParticleColors[1], boxShadow: `0 0 8px ${cfg.nameParticleColors[1]}` }}
          />
          <span
            className="absolute left-[38%] top-[24%] w-[2.5px] h-[2.5px] rounded-full animate-god-ember"
            style={{ animationDelay: '0.55s', backgroundColor: cfg.nameParticleColors[2], boxShadow: `0 0 8px ${cfg.nameParticleColors[2]}` }}
          />
          <span
            className="absolute left-[54%] top-[18%] w-[3px] h-[3px] rounded-full animate-god-ember-alt"
            style={{ animationDelay: '0.85s', backgroundColor: cfg.nameParticleColors[3], boxShadow: `0 0 8px ${cfg.nameParticleColors[3]}` }}
          />
          <span
            className="absolute left-[72%] bottom-[34%] w-[3px] h-[3px] rounded-full animate-god-ember"
            style={{ animationDelay: '0.12s', backgroundColor: cfg.nameParticleColors[0], boxShadow: `0 0 8px ${cfg.nameParticleColors[0]}` }}
          />
          <span
            className="absolute left-[88%] bottom-[24%] w-[3px] h-[3px] rounded-full animate-god-ember-alt"
            style={{ animationDelay: '0.68s', backgroundColor: cfg.nameParticleColors[1], boxShadow: `0 0 8px ${cfg.nameParticleColors[1]}` }}
          />
          {/* 4-Point Mythic Star Sparks flanking the Crown */}
          <svg
            viewBox="0 0 12 12"
            className="absolute left-[24%] top-[0.02em] w-[0.38em] h-[0.38em] animate-owner-starlight"
            style={{ color: cfg.swatchHighlight, filter: `drop-shadow(0 0 6px ${cfg.swatchSecondary})` }}
          >
            <path d="M6 0 L7.5 4.5 L12 6 L7.5 7.5 L6 12 L4.5 7.5 L0 6 L4.5 4.5 Z" fill="currentColor" />
          </svg>
          <svg
            viewBox="0 0 12 12"
            className="absolute right-[24%] top-[0.04em] w-[0.38em] h-[0.38em] animate-owner-starlight-alt"
            style={{ animationDelay: '0.45s', color: cfg.swatchHighlight, filter: `drop-shadow(0 0 6px ${cfg.swatchPrimary})` }}
          >
            <path d="M6 0 L7.5 4.5 L12 6 L7.5 7.5 L6 12 L4.5 7.5 L0 6 L4.5 4.5 Z" fill="currentColor" />
          </svg>
        </span>

        {/* 8. 4-LAYER ELEMENTAL DIVINE TYPOGRAPHY */}
        <span className="relative z-10 inline-block overflow-visible whitespace-nowrap">
          {/* Layer 1: Heavy Dark Stroke + Living Elemental Glow */}
          <span
            aria-hidden="true"
            style={{
              color: cfg.nameTextStroke || cfg.borderStrokeDark,
              WebkitTextStroke: `${cfg.nameTextStrokeWidth || '0.14em'} ${cfg.nameTextStroke || cfg.borderStrokeDark}`,
              paintOrder: 'stroke fill',
              filter: cfg.nameTextDropShadow,
            }}
            className="inline-block font-god-infernal text-[1.14em] font-black leading-normal py-0.5 whitespace-nowrap select-none"
          >
            {name}
          </span>

          {/* Layer 2: Elemental Divine Gradient Core Fill */}
          <span
            style={{
              ...(useGodElementalGradient
                ? {
                    backgroundImage: cfg.nameTextGradient,
                  }
                : {}),
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              boxDecorationBreak: 'clone',
              WebkitBoxDecorationBreak: 'clone',
              ...style,
            }}
            className={`absolute inset-0 inline-block font-god-infernal text-[1.14em] font-black leading-normal py-0.5 whitespace-nowrap ${!useGodElementalGradient ? effectConfig.gradientClass : ''}`}
          >
            {name}
          </span>

          {/* Layer 3: Sweeping Elemental Molten Glint */}
          <span
            aria-hidden="true"
            style={{
              backgroundImage: `linear-gradient(110deg, transparent 30%, ${cfg.swatchSecondary}99 45%, ${cfg.nameGlintCenter || '#fffffffa'} 50%, ${cfg.swatchPrimary}99 55%, transparent 70%)`,
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
            className="pointer-events-none absolute inset-0 inline-block font-god-infernal text-[1.14em] font-black leading-normal py-0.5 whitespace-nowrap select-none animate-god-molten-sweep"
          >
            {name}
          </span>

          {/* Layer 4: Pulsing Elemental Energy Rift Underline */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-[4%] right-[4%] -bottom-[0.06em] h-[2.5px] rounded-full animate-god-plasma-bar"
            style={{
              background: `linear-gradient(90deg, transparent 0%, ${glowColor} 18%, ${cfg.swatchHighlight} 50%, ${glowColor} 82%, transparent 100%)`,
              boxShadow: `0 0 9px ${glowColor}, 0 0 15px ${cfg.swatchSecondary}`,
            }}
          />
        </span>
      </span>
    );
  }

  if (showOwnerSovereignStyle) {
    const outerClasses = className
      .replace(/\btruncate\b/g, '')
      .replace(/\boverflow-hidden\b/g, '')
      .trim();

    const wingGradId = `owner-wing-${uid}`;
    const crestGradId = `owner-crest-${uid}`;
    const isCelestial = effectiveEffect === 'celestial-aegis';
    const isAmethyst = effectiveEffect === 'imperial-amethyst';
    const isRoyalEmerald = effectiveEffect === 'royal-emerald';
    const isGoldSovereign = effectiveEffect === 'sovereign-gold' || effectiveEffect === 'gold-glow';

    const extraMotionClass =
      effectiveAnim === 'none' || effectiveAnim === 'shimmer' || effectiveAnim === 'sovereign-float' || effectiveAnim === 'floating-levitate'
        ? 'animate-owner-sovereign-float'
        : animConfig.animationClass;

    const customGradientFill = isGoldSovereign
      ? 'linear-gradient(180deg, #fffbeb 0%, #fde047 24%, #f59e0b 58%, #b45309 84%, #fef08a 100%)'
      : isCelestial
      ? 'linear-gradient(180deg, #f0f9ff 0%, #7dd3fc 28%, #0284c7 62%, #fbbf24 100%)'
      : isAmethyst
      ? 'linear-gradient(180deg, #faf5ff 0%, #e879f9 28%, #9333ea 64%, #fde047 100%)'
      : isRoyalEmerald
      ? 'linear-gradient(180deg, #ecfdf5 0%, #6ee7b7 28%, #10b981 62%, #fde047 100%)'
      : null;

    const wingStopTop = isCelestial ? '#e0f2fe' : isAmethyst ? '#f5d0fe' : isRoyalEmerald ? '#d1fae5' : '#fef08a';
    const wingStopMid = isCelestial ? '#38bdf8' : isAmethyst ? '#c084fc' : isRoyalEmerald ? '#34d399' : '#f59e0b';
    const wingStopBase = isCelestial ? '#0369a1' : isAmethyst ? '#6b21a8' : isRoyalEmerald ? '#065f46' : '#92400e';
    const sparkColorClass = isCelestial
      ? 'text-sky-200 drop-shadow-[0_0_5px_rgba(56,189,248,0.95)]'
      : isAmethyst
      ? 'text-purple-200 drop-shadow-[0_0_5px_rgba(192,132,252,0.95)]'
      : isRoyalEmerald
      ? 'text-emerald-200 drop-shadow-[0_0_5px_rgba(52,211,153,0.95)]'
      : 'text-amber-200 drop-shadow-[0_0_5px_rgba(251,191,36,0.95)]';

    return (
      <span
        title={title || `@${name} (Owner)`}
        style={{ ['--owner-glow-color' as any]: effectConfig.glowColor }}
        className={`relative inline-flex items-center overflow-visible align-middle px-[0.34em] py-[0.06em] ${extraMotionClass} ${outerClasses}`}
      >
        {/* Subtle Radiant Royal Crown Crest / Halo Rays Hugging Top Center */}
        <svg
          viewBox="0 0 60 18"
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 -translate-x-1/2 -top-[0.3em] w-[1.85em] h-[0.58em] overflow-visible z-0 animate-owner-royal-wing opacity-90"
        >
          <defs>
            <linearGradient id={crestGradId} x1="0%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stopColor={wingStopBase} stopOpacity="0.85" />
              <stop offset="55%" stopColor={wingStopMid} stopOpacity="0.95" />
              <stop offset="100%" stopColor={wingStopTop} stopOpacity="1" />
            </linearGradient>
          </defs>
          <path
            d="M30 1 L34 10 L46 5 L41 14 L54 13 L44 17 L16 17 L6 13 L19 14 L14 5 L26 10 Z"
            fill={`url(#${crestGradId})`}
            stroke="#140d02"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </svg>

        {/* Left Sovereign Golden Wing Flourish */}
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className="pointer-events-none absolute -left-[0.18em] -top-[0.14em] w-[0.82em] h-[0.82em] overflow-visible z-20 animate-owner-royal-wing"
        >
          <defs>
            <linearGradient id={wingGradId} x1="15%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={wingStopBase} />
              <stop offset="50%" stopColor={wingStopMid} />
              <stop offset="100%" stopColor={wingStopTop} />
            </linearGradient>
          </defs>
          <path
            d="M19 20 C13 18, 8 14, 2 5 C7 7, 12 9, 16 12 C11 8, 8 4, 6 1 C11 4, 16 9, 21 15 C19 17, 19 19, 19 20 Z"
            fill={`url(#${wingGradId})`}
            stroke="#160e02"
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
        </svg>

        {/* Right Sovereign Golden Wing Flourish */}
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className="pointer-events-none absolute -right-[0.18em] -top-[0.14em] w-[0.82em] h-[0.82em] overflow-visible z-20 animate-owner-royal-wing"
          style={{ animationDelay: '0.2s' }}
        >
          <path
            d="M5 20 C11 18, 16 14, 22 5 C17 7, 12 9, 8 12 C13 8, 16 4, 18 1 C13 4, 8 9, 3 15 C5 17, 5 19, 5 20 Z"
            fill={`url(#${wingGradId})`}
            stroke="#160e02"
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
        </svg>

        {/* Crisp 4-Point Royal Diamond Stardust Sparks */}
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible z-20">
          <svg
            viewBox="0 0 12 12"
            className={`absolute left-[14%] bottom-[34%] w-[0.42em] h-[0.42em] animate-owner-starlight ${sparkColorClass}`}
          >
            <path d="M6 0 L7.5 4.5 L12 6 L7.5 7.5 L6 12 L4.5 7.5 L0 6 L4.5 4.5 Z" fill="currentColor" />
          </svg>
          <svg
            viewBox="0 0 12 12"
            className={`absolute left-[48%] -top-[0.06em] w-[0.38em] h-[0.38em] animate-owner-starlight-alt ${sparkColorClass}`}
            style={{ animationDelay: '0.45s' }}
          >
            <path d="M6 0 L7.5 4.5 L12 6 L7.5 7.5 L6 12 L4.5 7.5 L0 6 L4.5 4.5 Z" fill="currentColor" />
          </svg>
          <svg
            viewBox="0 0 12 12"
            className={`absolute right-[14%] bottom-[32%] w-[0.42em] h-[0.42em] animate-owner-starlight ${sparkColorClass}`}
            style={{ animationDelay: '0.9s' }}
          >
            <path d="M6 0 L7.5 4.5 L12 6 L7.5 7.5 L6 12 L4.5 7.5 L0 6 L4.5 4.5 Z" fill="currentColor" />
          </svg>
          <span
            className="absolute left-[31%] bottom-[26%] w-[2.5px] h-[2.5px] rounded-full bg-amber-200 shadow-[0_0_6px_#fde047] animate-owner-starlight-alt"
            style={{ animationDelay: '0.25s' }}
          />
          <span
            className="absolute left-[68%] bottom-[38%] w-[2.5px] h-[2.5px] rounded-full bg-yellow-100 shadow-[0_0_6px_#fbbf24] animate-owner-starlight"
            style={{ animationDelay: '0.7s' }}
          />
        </span>

        {/* 3-Layer Stroked Royal Sovereign Typography */}
        <span className="relative z-10 inline-block overflow-visible whitespace-nowrap">
          {/* Layer 1: Dark Obsidian Outline + Hugging Golden Aura Glow */}
          <span
            aria-hidden="true"
            style={{
              color: '#160e02',
              WebkitTextStroke: '0.12em #160e02',
              paintOrder: 'stroke fill',
            }}
            className="inline-block font-owner-sovereign text-[1.06em] font-black leading-normal py-0.5 whitespace-nowrap select-none animate-owner-golden-text-shadow"
          >
            {name}
          </span>

          {/* Layer 2: Rich Metallic Sovereign Gradient Fill */}
          <span
            style={{
              ...(customGradientFill ? { backgroundImage: customGradientFill } : {}),
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              boxDecorationBreak: 'clone',
              WebkitBoxDecorationBreak: 'clone',
              ...style,
            }}
            className={`absolute inset-0 inline-block font-owner-sovereign text-[1.06em] font-black leading-normal py-0.5 whitespace-nowrap ${!customGradientFill ? effectConfig.gradientClass : ''}`}
          >
            {name}
          </span>

          {/* Layer 3: Sweeping Diamond-Gold Light Glint */}
          <span
            aria-hidden="true"
            style={{
              backgroundImage:
                'linear-gradient(110deg, transparent 34%, rgba(254, 240, 138, 0.55) 47%, rgba(255, 255, 255, 0.92) 50%, rgba(251, 191, 36, 0.55) 53%, transparent 66%)',
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
            className="pointer-events-none absolute inset-0 inline-block font-owner-sovereign text-[1.06em] font-black leading-normal py-0.5 whitespace-nowrap select-none animate-owner-royal-glint"
          >
            {name}
          </span>
        </span>
      </span>
    );
  }

  return (
    <span
      title={title || `@${name}${isOwner ? ' (Owner)' : ' (VIP)'}`}
      style={{
        ['--owner-glow-color' as any]: effectConfig.glowColor,
        WebkitBackgroundClip: 'text',
        backgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        boxDecorationBreak: 'clone',
        WebkitBoxDecorationBreak: 'clone',
        ...style,
      }}
      className={`inline-flex items-center font-extrabold tracking-normal leading-normal py-0.5 ${effectConfig.gradientClass} ${animConfig.animationClass} ${className}`}
    >
      {name}
    </span>
  );
};
