import type { Timestamp } from 'firebase/firestore';

export const GENRES = [
  'K-Pop',
  '힙합',
  '발라드',
  '록',
  'Lo-fi',
  '일렉트로닉',
  '재즈',
  '기타',
] as const;

export type Genre = (typeof GENRES)[number];

export const CLASS_OPTIONS = [
  '1학년 1반',
  '1학년 2반',
  '1학년 3반',
  '1학년 4반',
  '1학년 5반',
] as const;

export const LIMITS = {
  TITLE_MAX: 50,
  ARTIST_MAX: 20,
  STUDENT_INFO_MAX: 30,
  CLASS_MAX: 20,
  DESCRIPTION_MAX: 300,
  COMMENT_MAX: 150,
  URL_MAX: 500,
  MAX_AUDIO_FILE_BYTES: 3 * 1024 * 1024, // legacy compatibility
  DIRECT_AUDIO_MAX_BYTES: 480 * 1024,
  CHUNK_CHAR_SIZE: 600_000,
} as const;

export type ReactionKey = 'fire' | 'heart' | 'headphones' | 'clap';

export interface ReactionsMap {
  fire: number;
  heart: number;
  headphones: number;
  clap: number;
}

export const REACTION_META: {
  key: ReactionKey;
  emoji: string;
  label: string;
}[] = [
  { key: 'fire', emoji: '🔥', label: '불타오르네' },
  { key: 'heart', emoji: '💖', label: '감동이에요' },
  { key: 'headphones', emoji: '🎧', label: '명곡각' },
  { key: 'clap', emoji: '👏', label: '박수짝짝' },
];

export interface Song {
  id: string;
  title: string;
  artistName: string;
  className: string;
  genre: Genre;
  description: string;
  sourceType: 'link' | 'file';
  audioUrl: string;
  hasChunks: boolean;
  chunkCount: number;
  mimeType?: string;
  coverIndex: number;
  views: number;
  likes: number;
  reactions: ReactionsMap;
  status: 'active' | 'deleted';
  createdAt: Timestamp | null;
}

export interface CommentItem {
  id: string;
  authorName: string;
  content: string;
  status: 'active' | 'deleted';
  createdAt: Timestamp | null;
}

export type SortOption = 'latest' | 'popular' | 'views';

export const HERO_BACKDROP_IMAGE = '/src/assets/images/hero_neon_studio_1796007099544.jpg';

export const COVER_ARTWORKS = [
  {
    src: '/src/assets/images/cover_cyber_synth_1796007099953.jpg',
    label: '사이버 웨이브',
    accent: 'cyan' as const,
  },
  {
    src: '/src/assets/images/cover_magenta_pulse_1796007099829.jpg',
    label: '마젠타 펄스',
    accent: 'magenta' as const,
  },
  {
    src: '/src/assets/images/cover_lofi_midnight_1796007101391.jpg',
    label: '미드나잇 신스',
    accent: 'violet' as const,
  },
  {
    src: '/src/assets/images/cover_city_pop_1796191950356.jpg',
    label: '시티팝 선셋',
    accent: 'magenta' as const,
  },
  {
    src: '/src/assets/images/cover_golden_vinyl_1796191951959.jpg',
    label: '레트로 바이닐',
    accent: 'cyan' as const,
  },
  {
    src: '/src/assets/images/cover_acoustic_dawn_1796191952114.jpg',
    label: '어쿠스틱 새벽',
    accent: 'violet' as const,
  },
  {
    src: '/src/assets/images/cover_cosmic_aurora_1796191951778.jpg',
    label: '코스믹 오로라',
    accent: 'cyan' as const,
  },
  {
    src: '/src/assets/images/cover_street_hiphop_1796191952476.jpg',
    label: '스트릿 그루브',
    accent: 'magenta' as const,
  },
  {
    src: '/src/assets/images/cover_jazz_lounge_1796191952602.jpg',
    label: '재즈 라운지',
    accent: 'violet' as const,
  },
];

export function getPopularityScore(song: Song): number {
  return song.likes * 2 + song.views;
}
