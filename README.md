# Ziya Academy — Koreys tili darslariga bron qilish platformasi

O'quvchilar haftalik jadvalni ko'radi, individual darsga yoziladi yoki ochiq guruhga qo'shiladi.
O'qituvchi admin panelidan jadval, tanaffus, dam olish kunlari, bronlar va guruhlarni boshqaradi
hamda har bir yangi bron haqida Telegram orqali xabar oladi.

**Texnologiyalar:** React + TypeScript + Tailwind CSS · Cloudflare Workers (Hono) · Cloudflare D1 (SQLite) · Telegram Bot API.
Bepul tarifga sig'adi: pullik servis yoki AI API ishlatilmaydi.

## Arxitektura

```
Brauzer ──► Cloudflare Worker (bitta deploy)
             ├─ /api/*  → Hono API (src/worker)  ──► D1 (SQLite)
             │                                    └─► Telegram Bot API (bron xabari, fonda)
             └─ boshqa  → statik React SPA (dist/client, Workers Static Assets)
```

```
migrations/            D1 SQL migratsiyalari (alohida, ketma-ket)
src/worker/            Backend
  index.ts             Kirish nuqtasi, xavfsizlik sarlavhalari, xatolar
  routes/public.ts     Ochiq API: jadval, individual bron, guruhga qo'shilish
  routes/admin.ts      Admin API: login, bronlar, guruhlar, jadval, dam olish, Telegram test
  lib/booking.ts       Atomar bron mexanizmi (overbooking himoyasi)
  lib/schedule.ts      Haftalik jadvaldan 60 daqiqalik slotlar yaratish
  lib/auth.ts          PBKDF2 parol xeshi, sessiyalar
  lib/time.ts          Asia/Tashkent vaqt funksiyalari
  lib/validation.ts    Zod sxemalari (ism, telefon, vaqt…)
  lib/telegram.ts      Bildirishnomalar
  lib/rateLimit.ts     D1 asosidagi rate limit
src/web/               Frontend (o'quvchi sahifasi `/`, admin paneli `/admin`)
test/                  Avtomatik testlar (Workers runtime + haqiqiy D1 ichida)
```

### Asosiy qarorlar

| Talab | Yechim |
|---|---|
| Ortiqcha bron bo'lmasligi | `lessons(starts_at) WHERE status='active'` UNIQUE indeksi + bronni bitta atomar `INSERT … SELECT … WHERE band < capacity` ifodasi bilan qo'shish. Testda 20 ta parallel so'rovdan aynan 1 tasi, sig'imi 3 bo'lgan guruhga 15 ta parallel so'rovdan aynan 3 tasi o'tadi. |
| Guruh to'lganda bron yo'q | Xuddi shu atomar shart; jadvalda "Guruh to'lgan" ko'rinadi. |
| Shaxsiy ma'lumotlar yopiq | Ochiq `/api/schedule` faqat holat va bo'sh joylar sonini qaytaradi. Ism/telefon faqat sessiyali admin API da. |
| Admin xavfsizligi | PBKDF2-SHA256 (100k) parol xeshi secret'da; 256-bit sessiya tokeni (bazada faqat SHA-256 xeshi); `HttpOnly; Secure; SameSite=Strict` cookie; CSRF uchun maxsus sarlavha + Origin tekshiruvi; login 15 daqiqada 5 urinish. |
| Vaqt zonasi | Bazada UTC; jadval qoidalari va ko'rsatish Asia/Tashkent (UTC+5, yozgi vaqt yo'q). Frontend `Intl` bilan `timeZone: 'Asia/Tashkent'` ishlatadi. |
| Spamdan himoya | IP bo'yicha soatiga 10 ta bron, bitta raqamga 5 tadan ortiq kelgusi bron yo'q, honeypot maydon. |
| Telegram | `waitUntil` orqali fonda yuboriladi — Telegram ishlamasa ham bron saqlanadi. |

## Lokal ishga tushirish

Talablar: Node.js 20+.

```bash
npm install
cp .dev.vars.example .dev.vars
npm run hash-password -- "kuchli-parolingiz"      # natijani .dev.vars dagi ADMIN_PASSWORD_HASH ga qo'ying
npm run db:migrate:local
npm run build
npm run dev:api                                     # http://localhost:8787  (sayt + API)
```

Frontendni tez qayta yuklanish bilan ishlab chiqish uchun ikkinchi terminalda `npm run dev:web` (http://localhost:5173, `/api` 8787 ga proksi qilinadi).

Admin paneli: `/admin`.

## Testlar

```bash
npm run check        # typecheck + testlar + build
npm test             # faqat testlar
```

Testlar `@cloudflare/vitest-pool-workers` yordamida haqiqiy Workers runtime va D1 ichida ishlaydi (40 ta test):
vaqt zonasi, slot generatsiyasi, validatsiya, parallel bronlar, guruh sig'imi, maxfiylik, admin auth, CSRF,
rate limit, xavfsizlik sarlavhalari, Telegram xabari.

## Cloudflare'ga deploy

1. Cloudflare'ga kiring: `npx wrangler login`
2. D1 bazasini yarating va chiqqan `database_id` ni `wrangler.jsonc` ga qo'ying:
   ```bash
   npx wrangler d1 create ziya-academy
   ```
3. Migratsiyalarni qo'llang: `npm run db:migrate:remote`
4. Secret'larni kiriting (GitHub'ga ham, frontendga ham tushmaydi):
   ```bash
   npm run hash-password -- "kuchli-parolingiz"
   npx wrangler secret put ADMIN_PASSWORD_HASH      # yuqoridagi natijani joylang
   npx wrangler secret put TELEGRAM_BOT_TOKEN       # @BotFather bergan token
   npx wrangler secret put TELEGRAM_CHAT_ID         # sizning chat ID
   ```
5. Deploy: `npm run deploy`
6. Admin panelida **Telegram → Test xabar yuborish** tugmasi bilan tekshiring.

### Telegram sozlash

1. Telegram'da [@BotFather](https://t.me/BotFather) → `/newbot` → tokenni oling.
2. Yangi botingizga istalgan xabar yozing.
3. `https://api.telegram.org/bot<TOKEN>/getUpdates` manzilini oching — `chat.id` qiymati sizning `TELEGRAM_CHAT_ID`.

### GitHub

`.dev.vars`, `.wrangler/`, `node_modules/`, `dist/` `.gitignore` da. Maxfiy qiymatlar faqat Cloudflare secret'larida.
`.github/workflows/ci.yml` har bir push/PR da typecheck, testlar va build'ni ishga tushiradi.
Cloudflare dashboard'idagi **Workers → Settings → Builds** orqali repoga ulab, `main` ga push qilinganda avtomatik deploy sozlash mumkin.

## API qisqacha

| Metod | Yo'l | Tavsif |
|---|---|---|
| GET | `/api/schedule?from=YYYY-MM-DD&days=7` | Haftalik slotlar (shaxsiy ma'lumotsiz) |
| POST | `/api/bookings/individual` | `{startsAt, name, phone}` |
| POST | `/api/bookings/group` | `{lessonId, name, phone}` |
| POST | `/api/admin/login` · `/logout` | Kirish / chiqish |
| GET/DELETE | `/api/admin/bookings[/:id]` | Bronlar ro'yxati / bekor qilish |
| GET/POST/PATCH/DELETE | `/api/admin/lessons[/:id]` | Guruh darslari |
| GET | `/api/admin/schedule-config` | Ish vaqti, tanaffuslar, dam olish kunlari |
| PUT | `/api/admin/availability` · `/api/admin/breaks` | Haftalik qoidalarni almashtirish |
| POST/DELETE | `/api/admin/days-off[/:date]` | Dam olish kunlari |
| POST | `/api/admin/telegram-test` | Test xabar |

Admin API'ga o'zgartiruvchi so'rovlar `X-Requested-With: ziya-admin` sarlavhasini talab qiladi.

## Ma'lum cheklovlar

- O'quvchi bronni o'zi bekor qila olmaydi — o'qituvchi admin panelidan bekor qiladi.
- Dam olish kuni yoki jadval o'zgarganda mavjud bronlar avtomatik bekor qilinmaydi (o'qituvchi ko'rib chiqadi).
- `npm audit` dagi ogohlantirishlar faqat test vositalariga (`miniflare` → `sharp`) tegishli va production Worker'ga kirmaydi.
- `@cloudflare/vitest-pool-workers` yangi nomga (`@cloudflare/vitest-plugin`) ko'chirilmoqda; hozirgi versiya to'liq ishlaydi.
