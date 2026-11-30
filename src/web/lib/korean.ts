/**
 * Koreys tilini o'rganish uchun boshlang'ich material.
 * O'qilishi — rasmiy lotin transkripsiyasi (Revised Romanization), darsliklarda shunday yoziladi.
 */

export interface Letter {
  char: string;
  hint: string; // o'zbekcha talaffuz ishorasi
  say: string; // ovoz bilan aytiladigan bo'g'in
  example: { ko: string; rr: string; uz: string };
}

export const CONSONANTS: Letter[] = [
  { char: 'ㄱ', hint: 'g / k', say: '가', example: { ko: '가방', rr: 'gabang', uz: 'sumka' } },
  { char: 'ㄴ', hint: 'n', say: '나', example: { ko: '나비', rr: 'nabi', uz: 'kapalak' } },
  { char: 'ㄷ', hint: 'd / t', say: '다', example: { ko: '다리', rr: 'dari', uz: 'oyoq' } },
  { char: 'ㄹ', hint: 'r / l', say: '라', example: { ko: '라디오', rr: 'radio', uz: 'radio' } },
  { char: 'ㅁ', hint: 'm', say: '마', example: { ko: '물', rr: 'mul', uz: 'suv' } },
  { char: 'ㅂ', hint: 'b / p', say: '바', example: { ko: '바다', rr: 'bada', uz: 'dengiz' } },
  { char: 'ㅅ', hint: 's', say: '사', example: { ko: '사과', rr: 'sagwa', uz: 'olma' } },
  { char: 'ㅇ', hint: 'boshda o‘qilmaydi, oxirida “ng”', say: '아', example: { ko: '우유', rr: 'uyu', uz: 'sut' } },
  { char: 'ㅈ', hint: 'j', say: '자', example: { ko: '집', rr: 'jip', uz: 'uy' } },
  { char: 'ㅊ', hint: 'ch', say: '차', example: { ko: '친구', rr: 'chingu', uz: 'do‘st' } },
  { char: 'ㅋ', hint: 'k (nafas bilan)', say: '카', example: { ko: '커피', rr: 'keopi', uz: 'kofe' } },
  { char: 'ㅌ', hint: 't (nafas bilan)', say: '타', example: { ko: '토끼', rr: 'tokki', uz: 'quyon' } },
  { char: 'ㅍ', hint: 'p (nafas bilan)', say: '파', example: { ko: '포도', rr: 'podo', uz: 'uzum' } },
  { char: 'ㅎ', hint: 'h', say: '하', example: { ko: '하늘', rr: 'haneul', uz: 'osmon' } },
];

export const VOWELS: Letter[] = [
  { char: 'ㅏ', hint: 'a', say: '아', example: { ko: '아이', rr: 'ai', uz: 'bola' } },
  { char: 'ㅑ', hint: 'ya', say: '야', example: { ko: '야구', rr: 'yagu', uz: 'beysbol' } },
  { char: 'ㅓ', hint: 'o (og‘iz ochiq)', say: '어', example: { ko: '어머니', rr: 'eomeoni', uz: 'ona' } },
  { char: 'ㅕ', hint: 'yo (og‘iz ochiq)', say: '여', example: { ko: '여자', rr: 'yeoja', uz: 'ayol' } },
  { char: 'ㅗ', hint: 'o (lablar yumaloq)', say: '오', example: { ko: '오이', rr: 'oi', uz: 'bodring' } },
  { char: 'ㅛ', hint: 'yo (lablar yumaloq)', say: '요', example: { ko: '요리', rr: 'yori', uz: 'taom' } },
  { char: 'ㅜ', hint: 'u', say: '우', example: { ko: '우산', rr: 'usan', uz: 'soyabon' } },
  { char: 'ㅠ', hint: 'yu', say: '유', example: { ko: '유리', rr: 'yuri', uz: 'shisha' } },
  { char: 'ㅡ', hint: 'i (lablar cho‘zilgan, “ы” ga yaqin)', say: '으', example: { ko: '그림', rr: 'geurim', uz: 'rasm' } },
  { char: 'ㅣ', hint: 'i', say: '이', example: { ko: '이름', rr: 'ireum', uz: 'ism' } },
];

export interface Word {
  ko: string;
  rr: string;
  uz: string;
  topic: string;
}

export const TOPICS = ['Salomlashish', 'Raqamlar', 'Odamlar', 'Ovqat', 'Kundalik'] as const;

export const WORDS: Word[] = [
  { ko: '안녕하세요', rr: 'annyeonghaseyo', uz: 'Assalomu alaykum', topic: 'Salomlashish' },
  { ko: '감사합니다', rr: 'gamsahamnida', uz: 'Rahmat', topic: 'Salomlashish' },
  { ko: '죄송합니다', rr: 'joesonghamnida', uz: 'Kechirasiz', topic: 'Salomlashish' },
  { ko: '네', rr: 'ne', uz: 'Ha', topic: 'Salomlashish' },
  { ko: '아니요', rr: 'aniyo', uz: 'Yo‘q', topic: 'Salomlashish' },
  { ko: '안녕히 가세요', rr: 'annyeonghi gaseyo', uz: 'Xayr (yaxshi boring)', topic: 'Salomlashish' },

  { ko: '하나', rr: 'hana', uz: 'bir', topic: 'Raqamlar' },
  { ko: '둘', rr: 'dul', uz: 'ikki', topic: 'Raqamlar' },
  { ko: '셋', rr: 'set', uz: 'uch', topic: 'Raqamlar' },
  { ko: '넷', rr: 'net', uz: 'to‘rt', topic: 'Raqamlar' },
  { ko: '다섯', rr: 'daseot', uz: 'besh', topic: 'Raqamlar' },
  { ko: '여섯', rr: 'yeoseot', uz: 'olti', topic: 'Raqamlar' },

  { ko: '어머니', rr: 'eomeoni', uz: 'ona', topic: 'Odamlar' },
  { ko: '아버지', rr: 'abeoji', uz: 'ota', topic: 'Odamlar' },
  { ko: '친구', rr: 'chingu', uz: 'do‘st', topic: 'Odamlar' },
  { ko: '선생님', rr: 'seonsaengnim', uz: 'o‘qituvchi', topic: 'Odamlar' },
  { ko: '학생', rr: 'haksaeng', uz: 'o‘quvchi', topic: 'Odamlar' },
  { ko: '가족', rr: 'gajok', uz: 'oila', topic: 'Odamlar' },

  { ko: '물', rr: 'mul', uz: 'suv', topic: 'Ovqat' },
  { ko: '밥', rr: 'bap', uz: 'guruch, ovqat', topic: 'Ovqat' },
  { ko: '빵', rr: 'ppang', uz: 'non', topic: 'Ovqat' },
  { ko: '사과', rr: 'sagwa', uz: 'olma', topic: 'Ovqat' },
  { ko: '차', rr: 'cha', uz: 'choy', topic: 'Ovqat' },
  { ko: '김치', rr: 'gimchi', uz: 'kimchi', topic: 'Ovqat' },

  { ko: '학교', rr: 'hakgyo', uz: 'maktab', topic: 'Kundalik' },
  { ko: '책', rr: 'chaek', uz: 'kitob', topic: 'Kundalik' },
  { ko: '집', rr: 'jip', uz: 'uy', topic: 'Kundalik' },
  { ko: '시간', rr: 'sigan', uz: 'vaqt', topic: 'Kundalik' },
  { ko: '오늘', rr: 'oneul', uz: 'bugun', topic: 'Kundalik' },
  { ko: '내일', rr: 'naeil', uz: 'ertaga', topic: 'Kundalik' },
];

/** Bugungi so'z: Toshkent sanasiga qarab har kuni boshqa so'z. */
export function wordOfDay(dateYmd: string): Word {
  const days = Math.floor(Date.parse(`${dateYmd}T00:00:00Z`) / 86_400_000);
  return WORDS[((days % WORDS.length) + WORDS.length) % WORDS.length];
}

// ---------------------------------------------------------------- Ovoz (brauzerning bepul ovoz sintezi)

export function canSpeak(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function speakKorean(text: string): void {
  if (!canSpeak()) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'ko-KR';
  u.rate = 0.8;
  const voice = synth.getVoices().find((v) => v.lang.toLowerCase().startsWith('ko'));
  if (voice) u.voice = voice;
  synth.speak(u);
}

// ---------------------------------------------------------------- Rivojlanish (faqat shu qurilmada saqlanadi)

const KNOWN_KEY = 'ziya:known-words';
const BEST_KEY = 'ziya:quiz-best';

function read<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* private rejim */
  }
}

export const progress = {
  known: (): string[] => read<string[]>(KNOWN_KEY, []).filter((k) => WORDS.some((w) => w.ko === k)),
  setKnown: (list: string[]) => write(KNOWN_KEY, list),
  best: (): number => read<number>(BEST_KEY, 0),
  setBest: (n: number) => write(BEST_KEY, n),
};

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
