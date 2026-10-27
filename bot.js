// Бот для Telegram-игры Orvex Games. Без зависимостей, Node 18+
const TOKEN = process.env.BOT_TOKEN;
const GAME_URL = process.env.GAME_URL;      // ссылка на index.html (GitHub Pages)
const SHORT = 'orvexgames';                 // короткое имя игры из BotFather

const api = (method, body) =>
  fetch(`https://api.telegram.org/bot${TOKEN}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }).then(r => r.json());

let offset = 0;

(async () => {
  await api('deleteWebhook', {});
  console.log('Бот запущен');
  for (;;) {
    try {
      const r = await api('getUpdates', {
        offset, timeout: 50,
        allowed_updates: ['message', 'callback_query', 'inline_query'],
      });
      for (const u of r.result || []) {
        offset = u.update_id + 1;
        // любое сообщение в личке -> присылаем игру
        if (u.message) await api('sendGame', { chat_id: u.message.chat.id, game_short_name: SHORT });
        // нажали «Играть» -> отдаём ссылку на игру
        if (u.callback_query && u.callback_query.game_short_name)
          await api('answerCallbackQuery', { callback_query_id: u.callback_query.id, url: GAME_URL });
        // @orvex_ai_bot в любом чате -> предлагаем игру
        if (u.inline_query)
          await api('answerInlineQuery', {
            inline_query_id: u.inline_query.id, cache_time: 0,
            results: [{ type: 'game', id: '1', game_short_name: SHORT }],
          });
      }
    } catch (e) {
      console.error(e);
      await new Promise(res => setTimeout(res, 3000));
    }
  }
})();
