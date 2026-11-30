/**
 * Ilm haqida hikmatli so'zlar: avval o'zbekcha, keyin koreyscha.
 * Koreyscha matnlar keng tarqalgan maqollar va mashhur iqtiboslarning asl ko'rinishi.
 * Yangi so'z qo'shish uchun shu ro'yxatga element qo'shing.
 */
export interface Quote {
  uz: string;
  ko: string;
  source: string;
}

export const QUOTES: Quote[] = [
  {
    uz: 'Ming chaqirimlik yo‘l ham bir qadamdan boshlanadi.',
    ko: '천 리 길도 한 걸음부터.',
    source: 'Koreys maqoli',
  },
  {
    uz: 'Boshlash — ishning yarmi.',
    ko: '시작이 반이다.',
    source: 'Koreys maqoli',
  },
  {
    uz: 'Bilim — kuch.',
    ko: '아는 것이 힘이다.',
    source: 'Frensis Bekon',
  },
  {
    uz: 'O‘rganib, vaqti-vaqti bilan takrorlash — naqadar quvonchli!',
    ko: '배우고 때때로 익히면 또한 기쁘지 아니한가?',
    source: 'Konfutsiy',
  },
  {
    uz: 'Bilganni bilaman, bilmaganni bilmayman deyish — haqiqiy bilim shu.',
    ko: '아는 것을 안다고 하고, 모르는 것을 모른다고 하는 것, 이것이 아는 것이다.',
    source: 'Konfutsiy',
  },
  {
    uz: 'Yuz marta eshitgandan bir marta ko‘rgan afzal.',
    ko: '백문이 불여일견.',
    source: 'Koreys maqoli',
  },
  {
    uz: 'Zarra-zarra yig‘ilib, tog‘ bo‘ladi.',
    ko: '티끌 모아 태산.',
    source: 'Koreys maqoli',
  },
  {
    uz: 'Tinimsiz tomgan tomchi toshni teshadi.',
    ko: '낙숫물이 댓돌을 뚫는다.',
    source: 'Koreys maqoli',
  },
  {
    uz: 'Ilmga olib boradigan shohona yo‘l yo‘q.',
    ko: '배움에는 왕도가 없다.',
    source: 'Evklid',
  },
  {
    uz: 'Bilim — bitmas-tuganmas xazina.',
    ko: '지식은 마르지 않는 보물이다.',
    source: 'O‘zbek xalq maqoli',
  },
  {
    uz: 'Beshikdan to qabrgacha ilm izla.',
    ko: '요람에서 무덤까지 배워라.',
    source: 'Hikmat',
  },
  {
    uz: 'Yangi til — yangi dunyoga ochilgan eshik.',
    ko: '새로운 언어는 새로운 세상으로 가는 문이다.',
    source: 'Hikmat',
  },
];

export function randomQuote(): Quote {
  return QUOTES[Math.floor(Math.random() * QUOTES.length)];
}
