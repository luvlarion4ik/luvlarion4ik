import assert from "node:assert/strict";
import test from "node:test";
import { analyse, handleMap, isMapAnswer, isMapRequest, promptMessage } from "../tgcloud/lib/growth.js";

const decode = url => JSON.parse(Buffer.from(url.split("#map=u.")[1], "base64url").toString("utf8"));

test("a described business gets the same kind of verdict as the site", () => {
  const result = analyse("Барбершоп в Казани, 3 мастера. Клиенты из Яндекс Карт, записываем через WhatsApp. Чек 1800, около 400 записей в месяц.", "ru");
  assert.equal(result.ok, true);
  assert.match(result.text, /Теряете сейчас ≈ .+ в месяц/);
  assert.match(result.text, /Ускорение \(рекомендуем\)/);
  assert.ok(result.leaking > 0);
  const record = decode(result.url);
  assert.equal(record.format, "devlarion.growthmap");
  assert.equal(record.compact, true);
  assert.equal(record.brief.category, "beauty");
  assert.match(result.url, /^https:\/\/devlarion\.ru\/growth-map\/#map=u\./);
});

test("an online business is not sent to maps or walk-ins", () => {
  const result = analyse("Онлайн-школа иллюстрации, продаю курсы через Telegram-канал на 12 тысяч подписчиков, оплату принимаю переводом. Чек 15000.", "ru");
  assert.equal(result.ok, true);
  assert.doesNotMatch(result.text, /Яндекс Карты|Вывеска/);
});

test("English descriptions link to the English site", () => {
  const result = analyse("We run an online store selling handmade candles, customers come from Instagram and pay by card transfer. Average order 40 dollars.", "en");
  assert.equal(result.ok, true);
  assert.match(result.url, /^https:\/\/devlarion\.com\/growth-map\//);
  assert.match(result.text, /Losing now/);
});

test("vague text asks for more detail instead of inventing numbers", () => {
  assert.equal(analyse("привет", "ru").ok, false);
});

test("the bot asks with a force-reply prompt and answers replies to it", async () => {
  const sent = [];
  const api = {
    async sendMessage(payload) { sent.push(payload); return { message_id: sent.length }; },
    async sendPhoto(payload) { sent.push(payload); return { message_id: sent.length }; },
  };
  const from = { id: 7, is_bot: false, language_code: "ru" };
  const chat = { id: 7, type: "private" };
  const ask = { message_id: 1, chat, from, text: "/map" };
  assert.equal(isMapRequest(ask), true);
  assert.equal(await handleMap(ask, { api }), true);
  assert.equal(sent[0].reply_markup.force_reply, true);
  const answer = { message_id: 2, chat, from, text: "Кофейня у метро, 2 бариста, заказы через Instagram, чек 450", reply_to_message: { from: { is_bot: true }, text: promptMessage("ru").text } };
  assert.equal(isMapAnswer(answer), true);
  assert.equal(await handleMap(answer, { api }), true);
  assert.deepEqual(sent[1], { chat_id: 7, photo: "https://devlarion.ru/assets/bot/bot-map.png" });
  assert.ok(sent[2].reply_markup.inline_keyboard[0][0].web_app.url.includes("#map="));
  assert.equal(await handleMap({ message_id: 3, chat, from, text: "просто текст" }, { api }), false);

  api.sendPhoto = async () => { throw new Error("Photo unavailable"); };
  assert.equal(await handleMap(answer, { api }), true);
  assert.equal(sent[3].text, sent[2].text);
});
