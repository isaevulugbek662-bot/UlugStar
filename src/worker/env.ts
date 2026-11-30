export interface Env {
  DB: D1Database;
  ASSETS?: Fetcher;
  /** Secret: `npm run hash-password` natijasi */
  ADMIN_PASSWORD_HASH?: string;
  /** Secret: Telegram bot tokeni (@BotFather) */
  TELEGRAM_BOT_TOKEN?: string;
  /** Secret: o'qituvchining Telegram chat ID si */
  TELEGRAM_CHAT_ID?: string;
}

export type AppEnv = { Bindings: Env };
