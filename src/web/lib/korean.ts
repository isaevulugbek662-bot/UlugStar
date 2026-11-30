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

export interface Topic {
  name: string;
  emoji: string;
  /** Tartibli mavzu (sonlar, hafta kunlari) — kartochkalar aralashtirilmaydi, ketma-ket chiqadi. */
  ordered: boolean;
  note?: string;
}

export const TOPICS: Topic[] = [
  { name: 'Salomlashish', emoji: '👋', ordered: false },
  { name: 'Foydali iboralar', emoji: '💬', ordered: false },
  {
    name: 'Sonlar (koreyscha)',
    emoji: '🔢',
    ordered: true,
    note: 'Sanash, yosh va soat (soatlar) uchun ishlatiladi: 하나, 둘, 셋…',
  },
  {
    name: 'Sonlar (xitoycha)',
    emoji: '🧮',
    ordered: true,
    note: 'Sana, pul, telefon raqami va daqiqalar uchun ishlatiladi: 일, 이, 삼…',
  },
  { name: 'Hafta kunlari', emoji: '📅', ordered: true, note: 'Dushanbadan yakshanbagacha, tartib bilan.' },
  { name: 'Kun va vaqt', emoji: '⏰', ordered: true },
  { name: 'Oila', emoji: '👨‍👩‍👧', ordered: false, note: '형/누나 — erkaklar aytadi, 오빠/언니 — qizlar aytadi.' },
  { name: 'Odamlar', emoji: '🧑‍🏫', ordered: false },
  { name: 'Ranglar', emoji: '🎨', ordered: false },
  { name: 'Ovqat va ichimlik', emoji: '🍚', ordered: false },
  { name: 'Joylar', emoji: '🏫', ordered: false },
  { name: 'Buyumlar', emoji: '🎒', ordered: false },
  { name: 'Fe’llar', emoji: '🏃', ordered: false, note: 'Hurmat shaklida (-요): kundalik suhbatda shunday aytiladi.' },
];

const t = (topic: string, list: [ko: string, rr: string, uz: string][]): Word[] => list.map(([ko, rr, uz]) => ({ ko, rr, uz, topic }));

export const WORDS: Word[] = [
  ...t('Salomlashish', [
    ['안녕하세요', 'annyeonghaseyo', 'Assalomu alaykum'],
    ['감사합니다', 'gamsahamnida', 'Rahmat'],
    ['죄송합니다', 'joesonghamnida', 'Kechirasiz'],
    ['네', 'ne', 'Ha'],
    ['아니요', 'aniyo', 'Yo‘q'],
    ['안녕히 가세요', 'annyeonghi gaseyo', 'Xayr (ketayotganga)'],
    ['안녕히 계세요', 'annyeonghi gyeseyo', 'Xayr (qolayotganga)'],
    ['처음 뵙겠습니다', 'cheoeum boepgetseumnida', 'Tanishganimdan xursandman'],
  ]),
  ...t('Foydali iboralar', [
    ['괜찮아요', 'gwaenchanayo', 'Hechqisi yo‘q / Yaxshi'],
    ['모르겠어요', 'moreugesseoyo', 'Bilmayman'],
    ['다시 말해 주세요', 'dasi malhae juseyo', 'Qaytadan ayting, iltimos'],
    ['천천히 말해 주세요', 'cheoncheonhi malhae juseyo', 'Sekinroq gapiring, iltimos'],
    ['얼마예요?', 'eolmayeyo?', 'Qancha turadi?'],
    ['잘 먹겠습니다', 'jal meokgetseumnida', 'Yoqimli ishtaha (ovqatdan oldin)'],
    ['맛있어요', 'masisseoyo', 'Mazali'],
    ['화이팅!', 'hwaiting!', 'Omad! / Bardam bo‘l!'],
  ]),
  ...t('Sonlar (koreyscha)', [
    ['하나', 'hana', '1 — bir'],
    ['둘', 'dul', '2 — ikki'],
    ['셋', 'set', '3 — uch'],
    ['넷', 'net', '4 — to‘rt'],
    ['다섯', 'daseot', '5 — besh'],
    ['여섯', 'yeoseot', '6 — olti'],
    ['일곱', 'ilgop', '7 — yetti'],
    ['여덟', 'yeodeol', '8 — sakkiz'],
    ['아홉', 'ahop', '9 — to‘qqiz'],
    ['열', 'yeol', '10 — o‘n'],
  ]),
  ...t('Sonlar (xitoycha)', [
    ['일', 'il', '1 — bir (xitoycha)'],
    ['이', 'i', '2 — ikki (xitoycha)'],
    ['삼', 'sam', '3 — uch (xitoycha)'],
    ['사', 'sa', '4 — to‘rt (xitoycha)'],
    ['오', 'o', '5 — besh (xitoycha)'],
    ['육', 'yuk', '6 — olti (xitoycha)'],
    ['칠', 'chil', '7 — yetti (xitoycha)'],
    ['팔', 'pal', '8 — sakkiz (xitoycha)'],
    ['구', 'gu', '9 — to‘qqiz (xitoycha)'],
    ['십', 'sip', '10 — o‘n (xitoycha)'],
    ['백', 'baek', '100 — yuz'],
    ['천', 'cheon', '1000 — ming'],
  ]),
  ...t('Hafta kunlari', [
    ['월요일', 'woryoil', 'Dushanba'],
    ['화요일', 'hwayoil', 'Seshanba'],
    ['수요일', 'suyoil', 'Chorshanba'],
    ['목요일', 'mogyoil', 'Payshanba'],
    ['금요일', 'geumyoil', 'Juma'],
    ['토요일', 'toyoil', 'Shanba'],
    ['일요일', 'iryoil', 'Yakshanba'],
  ]),
  ...t('Kun va vaqt', [
    ['어제', 'eoje', 'kecha'],
    ['오늘', 'oneul', 'bugun'],
    ['내일', 'naeil', 'ertaga'],
    ['아침', 'achim', 'ertalab'],
    ['점심', 'jeomsim', 'tush (tushlik)'],
    ['저녁', 'jeonyeok', 'kechqurun'],
    ['밤', 'bam', 'tun'],
    ['지금', 'jigeum', 'hozir'],
    ['시간', 'sigan', 'vaqt'],
  ]),
  ...t('Oila', [
    ['가족', 'gajok', 'oila'],
    ['어머니', 'eomeoni', 'ona'],
    ['아버지', 'abeoji', 'ota'],
    ['할머니', 'halmeoni', 'buvi'],
    ['할아버지', 'harabeoji', 'bobo'],
    ['형', 'hyeong', 'aka (yigit aytadi)'],
    ['오빠', 'oppa', 'aka (qiz aytadi)'],
    ['누나', 'nuna', 'opa (yigit aytadi)'],
    ['언니', 'eonni', 'opa (qiz aytadi)'],
    ['동생', 'dongsaeng', 'uka / singil'],
  ]),
  ...t('Odamlar', [
    ['친구', 'chingu', 'do‘st'],
    ['선생님', 'seonsaengnim', 'o‘qituvchi'],
    ['학생', 'haksaeng', 'o‘quvchi'],
    ['사람', 'saram', 'odam'],
    ['아이', 'ai', 'bola'],
    ['의사', 'uisa', 'shifokor'],
  ]),
  ...t('Ranglar', [
    ['빨간색', 'ppalgansaek', 'qizil'],
    ['파란색', 'paransaek', 'ko‘k'],
    ['노란색', 'noransaek', 'sariq'],
    ['초록색', 'choroksaek', 'yashil'],
    ['하얀색', 'hayansaek', 'oq'],
    ['검은색', 'geomeunsaek', 'qora'],
  ]),
  ...t('Ovqat va ichimlik', [
    ['물', 'mul', 'suv'],
    ['밥', 'bap', 'guruch, ovqat'],
    ['빵', 'ppang', 'non'],
    ['고기', 'gogi', 'go‘sht'],
    ['계란', 'gyeran', 'tuxum'],
    ['과일', 'gwail', 'meva'],
    ['사과', 'sagwa', 'olma'],
    ['우유', 'uyu', 'sut'],
    ['차', 'cha', 'choy'],
    ['커피', 'keopi', 'kofe'],
    ['김치', 'gimchi', 'kimchi'],
  ]),
  ...t('Joylar', [
    ['집', 'jip', 'uy'],
    ['학교', 'hakgyo', 'maktab'],
    ['병원', 'byeongwon', 'kasalxona'],
    ['가게', 'gage', 'do‘kon'],
    ['식당', 'sikdang', 'oshxona, restoran'],
    ['은행', 'eunhaeng', 'bank'],
    ['공원', 'gongwon', 'bog‘, park'],
    ['화장실', 'hwajangsil', 'hojatxona'],
  ]),
  ...t('Buyumlar', [
    ['책', 'chaek', 'kitob'],
    ['연필', 'yeonpil', 'qalam'],
    ['가방', 'gabang', 'sumka'],
    ['시계', 'sigye', 'soat'],
    ['전화', 'jeonhwa', 'telefon'],
    ['컴퓨터', 'keompyuteo', 'kompyuter'],
    ['의자', 'uija', 'stul'],
    ['문', 'mun', 'eshik'],
  ]),
  ...t('Fe’llar', [
    ['가요', 'gayo', 'boraman / boradi'],
    ['와요', 'wayo', 'kelaman / keladi'],
    ['먹어요', 'meogeoyo', 'yeyman / yeydi'],
    ['마셔요', 'masyeoyo', 'ichaman / ichadi'],
    ['봐요', 'bwayo', 'ko‘raman / ko‘radi'],
    ['자요', 'jayo', 'uxlayman / uxlaydi'],
    ['공부해요', 'gongbuhaeyo', 'o‘qiyman / o‘qiydi'],
    ['좋아해요', 'joahaeyo', 'yoqtiraman / yoqtiradi'],
  ]),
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
