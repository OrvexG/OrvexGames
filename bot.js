
const TOKEN = process.env.BOT_TOKEN;
const GAME_URL = process.env.GAME_URL;
const SHORT = 'orvexgames';

if (!TOKEN) {
  console.error('Ошибка: не указан BOT_TOKEN');
  process.exit(1);
}

const API_URL = `https://api.telegram.org/bot${TOKEN}/`;

async function api(method, body = {}) {
  const response = await fetch(API_URL + method, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const data = await response.json();

  if (!data.ok) {
    throw new Error(data.description || 'Telegram API error');
  }

  return data.result;
}

async function startGame(chatId) {
  try {
    await api('sendGame', {
      chat_id: chatId,
      game_short_name: SHORT,
    });
  } catch (error) {
    console.error('Ошибка запуска игры:', error.message);
  }
}

async function handleUpdate(update) {
  // Команды пользователя
  if (update.message) {
    const message = update.message;
    const chatId = message.chat.id;
    const text = message.text || '';

    if (/^\/(start|play)(@\w+)?(\s|$)/i.test(text)) {
      await startGame(chatId);
      return;
    }

    if (text.startsWith('/')) {
      await api('sendMessage', {
        chat_id: chatId,
        text: 'Добро пожаловать в Orvex Games! 🎮\n\n/start — открыть игру',
      });
    }
  }

  // Нажатие кнопки «Играть»
  if (update.callback_query?.game_short_name) {
    const callback = update.callback_query;

    await api('answerCallbackQuery', {
      callback_query_id: callback.id,
      ...(GAME_URL
        ? { url: GAME_URL }
        : { text: 'Игра пока не настроена', show_alert: true }),
    });
  }

  // Запуск через inline-режим
  if (update.inline_query) {
    await api('answerInlineQuery', {
      inline_query_id: update.inline_query.id,
      cache_time: 0,
      results: [{
        type: 'game',
        id: 'orvex_game',
        game_short_name: SHORT,
      }],
    });
  }
}

async function main() {
  await api('deleteWebhook', { drop_pending_updates: true });

  console.log('Orvex Games запущен!');

  let offset = 0;

  while (true) {
    try {
      const updates = await api('getUpdates', {
        offset,
        timeout: 50,
        allowed_updates: [
          'message',
          'callback_query',
          'inline_query',
        ],
      });

      for (const update of updates) {
        offset = update.update_id + 1;

        try {
          await handleUpdate(update);
        } catch (error) {
          console.error('Ошибка обработки:', error.message);
        }
      }
    } catch (error) {
      console.error('Ошибка соединения:', error.message);
      await new Promise(resolve => setTimeout(resolve, 3000));
    }
  }
}

main().catch(console.error);
