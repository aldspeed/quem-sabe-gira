import { WallpaperOption } from '../types/game';

export const WALLPAPERS: WallpaperOption[] = [
  {
    id: 'star_bethlehem',
    name: 'Estrela de Belém',
    description: 'Desenho noturno da estrela brilhando sobre Belém.',
    imageUrl: '/src/assets/images/biblical_star_bethlehem_1798732395801.jpg',
    cssBackground:
      'radial-gradient(circle at 50% 25%, #223561 0%, #0e172c 60%, #060b16 100%)',
    isLight: false,
    scrimClass: 'bg-gradient-to-b from-slate-950/38 via-slate-950/28 to-slate-950/55',
    cardClass: 'bg-slate-950/80 backdrop-blur-md border border-amber-200/22 text-slate-100 shadow-2xl shadow-black/40',
    subtleCardClass: 'bg-slate-900/76 border border-amber-100/18 text-slate-100',
    textClass: 'text-stone-50',
    mutedTextClass: 'text-slate-200/85',
    borderClass: 'border-amber-100/20',
  },
  {
    id: 'parting_sea',
    name: 'Travessia do Mar Vermelho',
    description: 'Aquarela das águas abertas sob o sol dourado.',
    imageUrl: '/src/assets/images/biblical_parting_sea_1798732394225.jpg',
    cssBackground:
      'linear-gradient(135deg, #0d5466 0%, #164e63 50%, #082f49 100%)',
    isLight: false,
    scrimClass: 'bg-gradient-to-b from-slate-950/42 via-slate-950/32 to-slate-950/58',
    cardClass: 'bg-cyan-950/82 backdrop-blur-md border border-amber-200/24 text-cyan-50 shadow-2xl shadow-black/35',
    subtleCardClass: 'bg-slate-950/70 border border-cyan-100/20 text-cyan-50',
    textClass: 'text-white',
    mutedTextClass: 'text-cyan-100/88',
    borderClass: 'border-cyan-100/22',
  },
  {
    id: 'noahs_ark',
    name: 'A Arca de Noé',
    description: 'Desenho em aquarela da Arca sob o arco-íris.',
    imageUrl: '/src/assets/images/biblical_noahs_ark_1798732394985.jpg',
    cssBackground:
      'linear-gradient(180deg, #faf1dc 0%, #e4eef5 60%, #b7cfe0 100%)',
    isLight: true,
    scrimClass: 'bg-stone-50/24',
    cardClass: 'bg-white/90 backdrop-blur-md border border-amber-900/16 text-stone-900 shadow-xl shadow-stone-900/12',
    subtleCardClass: 'bg-amber-50/92 border border-amber-900/12 text-stone-900',
    textClass: 'text-stone-900',
    mutedTextClass: 'text-stone-700',
    borderClass: 'border-stone-900/14',
  },
  {
    id: 'good_shepherd',
    name: 'O Bom Pastor',
    description: 'Ilustração serena de ovelhas e oliveiras na Galileia.',
    imageUrl: '/src/assets/images/biblical_good_shepherd_1798732394627.jpg',
    cssBackground:
      'linear-gradient(160deg, #f3f1e4 0%, #cde0bc 55%, #99ba82 100%)',
    isLight: true,
    scrimClass: 'bg-stone-50/22',
    cardClass: 'bg-white/90 backdrop-blur-md border border-emerald-950/15 text-stone-900 shadow-xl shadow-emerald-950/12',
    subtleCardClass: 'bg-stone-50/92 border border-emerald-950/12 text-stone-900',
    textClass: 'text-stone-900',
    mutedTextClass: 'text-stone-700',
    borderClass: 'border-emerald-950/14',
  },
  {
    id: 'creation_garden',
    name: 'Jardim da Criação',
    description: 'Aquarela luminosa do Éden com rio, flores e pombas.',
    imageUrl: '/src/assets/images/biblical_creation_garden_1798732395531.jpg',
    cssBackground:
      'linear-gradient(150deg, #fef9e7 0%, #c8e6c9 55%, #66bb6a 100%)',
    isLight: true,
    scrimClass: 'bg-stone-50/20',
    cardClass: 'bg-white/90 backdrop-blur-md border border-emerald-950/16 text-stone-900 shadow-xl shadow-emerald-950/14',
    subtleCardClass: 'bg-emerald-50/90 border border-emerald-950/12 text-stone-900',
    textClass: 'text-stone-900',
    mutedTextClass: 'text-stone-700',
    borderClass: 'border-emerald-950/14',
  },
  {
    id: 'new_jerusalem',
    name: 'Nova Jerusalém',
    description: 'Ilustração dourada da cidade santa junto ao rio.',
    imageUrl: '/src/assets/images/biblical_new_jerusalem_1798732395125.jpg',
    cssBackground:
      'linear-gradient(165deg, #fff5dc 0%, #f5dfb2 52%, #b8d2df 100%)',
    isLight: true,
    scrimClass: 'bg-stone-50/22',
    cardClass: 'bg-white/90 backdrop-blur-md border border-amber-950/16 text-stone-900 shadow-xl shadow-amber-950/14',
    subtleCardClass: 'bg-amber-50/92 border border-amber-950/12 text-stone-900',
    textClass: 'text-stone-900',
    mutedTextClass: 'text-stone-700',
    borderClass: 'border-amber-950/14',
  },
];

export function getWallpaperById(id: string): WallpaperOption {
  return WALLPAPERS.find((w) => w.id === id) ?? WALLPAPERS[0];
}
