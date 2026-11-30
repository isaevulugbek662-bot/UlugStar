// Avtomatik yaratilgan: o'quvchilar sahifasi uchun orqa fonlar.
// shade: rasm qanchalik yorug' bo'lsa, matn o'qilishi uchun shuncha quyuqroq qoplama.
export interface Background {
  src: string;
  focus: string;
  fallback: string;
  shade: 'light' | 'medium' | 'strong';
}

export const STUDENT_BACKGROUNDS: Background[] = [
  {
    src: '/bg/students/eshik.webp',
    focus: '60% 32%',
    fallback: '#141c1c',
    shade: 'medium'
  },
  {
    src: '/bg/students/yol.webp',
    focus: '50% 62%',
    fallback: '#7c7c7c',
    shade: 'strong'
  },
  {
    src: '/bg/students/kosmos-bloklar.webp',
    focus: '62% 52%',
    fallback: '#040404',
    shade: 'medium'
  },
  {
    src: '/bg/students/matritsa.webp',
    focus: '60% 60%',
    fallback: '#040c04',
    shade: 'light'
  },
  {
    src: '/bg/students/formulalar.webp',
    focus: '35% 50%',
    fallback: '#040404',
    shade: 'light'
  },
  {
    src: '/bg/students/somon-yoli.webp',
    focus: '50% 45%',
    fallback: '#040404',
    shade: 'light'
  },
  {
    src: '/bg/students/galaktika.webp',
    focus: '65% 50%',
    fallback: '#040404',
    shade: 'light'
  },
  {
    src: '/bg/students/chaqmoq.webp',
    focus: '60% 40%',
    fallback: '#040404',
    shade: 'medium'
  },
  {
    src: '/bg/students/haykal.webp',
    focus: '50% 62%',
    fallback: '#040404',
    shade: 'light'
  },
  {
    src: '/bg/students/mushuk.webp',
    focus: '50% 40%',
    fallback: '#444444',
    shade: 'strong'
  },
  {
    src: '/bg/students/qora-qoy.webp',
    focus: '50% 52%',
    fallback: '#6c6c6c',
    shade: 'strong'
  },
  {
    src: '/bg/students/kopruk.webp',
    focus: '50% 50%',
    fallback: '#1c1c1c',
    shade: 'light'
  },
  {
    src: '/bg/students/pechenye.webp',
    focus: '50% 50%',
    fallback: '#140404',
    shade: 'light'
  },
  {
    src: '/bg/students/pomidor.webp',
    focus: '50% 50%',
    fallback: '#540404',
    shade: 'medium'
  },
  {
    src: '/bg/students/apelsin.webp',
    focus: '50% 50%',
    fallback: '#5c2404',
    shade: 'medium'
  },
  {
    src: '/bg/students/spiral.webp',
    focus: '50% 50%',
    fallback: '#6c2c04',
    shade: 'strong'
  }
];
