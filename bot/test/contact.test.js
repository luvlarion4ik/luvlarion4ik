import assert from "node:assert/strict";
import test from "node:test";
import { handleContact } from "../tgcloud/lib/contact.js";

function fixture(ownerChatId = 900) {
  const rows = new Map();
  const sent = [];
  const copied = [];
  let now = 10_000;
  let messageId = 0;
  let copyFailure = null;
  const store = {
    async get(id) { return structuredClone(rows.get(id) ?? null); },
    async save(id, previous, next) {
      if (rows.get(id)?.revision !== previous?.revision) return null;
      const value = { ...next, revision: (previous?.revision ?? 0) + 1 };
      rows.set(id, structuredClone(value));
      return value;
    },
    async purgeExpired(at) {
      for (const [id, row] of rows) {
        if (row.expiresAt < at) rows.delete(id);
      }
    },
  };
  const api = {
    async sendMessage(payload) {
      sent.push(payload);
      return { message_id: 1000 + sent.length };
    },
    async copyMessage(payload) {
      if (copyFailure === payload.message_id) {
        throw Object.assign(new Error("Test delivery failure"), { code: 429 });
      }
      copied.push(payload);
    },
  };

  return {
    async update(text, options = {}) {
      const id = options.id ?? 42;
      await handleContact({
        chat: { id, type: options.chatType ?? "private" },
        from: { id, is_bot: false, first_name: "Test", username: options.username ?? "test_user" },
        message_id: options.messageId ?? ++messageId,
        ...(typeof text === "string" ? { text } : text),
      }, { api, store, ownerChatId, clock: () => now });
      return sent.at(-1);
    },
    sent,
    copied,
    rows,
    passTime(ms) { now += ms; },
    failCopy(id) { copyFailure = id; },
  };
}

async function enterInquiry(bot, language = "en") {
  await bot.update("/start contact_" + language);
  await bot.update("Partnership");
  await bot.update("A website and automation");
  await bot.update("sender@example.test");
}

test("English inquiry delivers contact and copies a photo and file to the owner", async () => {
  const bot = fixture();
  await enterInquiry(bot);
  await bot.update({ photo: [{ file_id: "photo" }] });
  await bot.update({ document: { file_id: "file" } });
  assert.match((await bot.update("/send")).text, /was delivered/);

  const ownerMessages = bot.sent.filter((message) => message.chat_id === 900);
  assert.equal(ownerMessages.length, 1);
  assert.match(ownerMessages[0].text, /Partnership/);
  assert.match(ownerMessages[0].text, /A website and automation/);
  assert.match(ownerMessages[0].text, /sender@example\.test/);
  assert.match(ownerMessages[0].text, /@test_user/);
  assert.equal(ownerMessages[0].parse_mode, undefined);
  assert.deepEqual(bot.copied.map((message) => message.message_id), [5, 6]);
  assert.ok(bot.copied.every((message) => message.chat_id === 900 && message.from_chat_id === 42));
  assert.equal(bot.rows.get(42).draft, null);

  const previousSendCount = bot.sent.length;
  await bot.update("/send", { messageId: 7 });
  assert.equal(bot.sent.length, previousSendCount);
});

test("Russian deep link, Telegram contact and submission button stay in Russian", async () => {
  const bot = fixture();
  assert.match((await bot.update("/start contact_ru")).text, /тема обращения/);
  await bot.update("Разработка");
  await bot.update("Нужна интеграция");
  await bot.update("Использовать мой Telegram");
  const result = await bot.update("Отправить обращение");
  assert.match(result.text, /Обращение доставлено/);
  assert.match(bot.sent.find((message) => message.chat_id === 900).text, /Контакт для ответа: @test_user/);
});

test("language menu ignores arbitrary text and cancellation clears the draft", async () => {
  const bot = fixture();
  assert.match((await bot.update("/start")).text, /Choose a language/);
  assert.match((await bot.update("__proto__")).text, /Choose a language/);
  assert.match((await bot.update("Русский")).text, /тема обращения/);
  await bot.update("Коллаборация");
  assert.match((await bot.update("/cancel")).text, /отменён/);
  assert.equal(bot.rows.get(42).draft, null);
});

test("a failed attachment can be resumed without resending the owner summary or earlier files", async () => {
  const bot = fixture();
  await enterInquiry(bot);
  await bot.update({ photo: [{}] });
  await bot.update({ document: {} });
  bot.failCopy(6);
  assert.match((await bot.update("/send")).text, /still here/);
  assert.deepEqual(bot.copied.map((message) => message.message_id), [5]);
  bot.failCopy(null);
  assert.match((await bot.update("/send")).text, /was delivered/);
  assert.equal(bot.sent.filter((message) => message.chat_id === 900).length, 1);
  assert.deepEqual(bot.copied.map((message) => message.message_id), [5, 6]);
});

test("message routing excludes groups and an unconfigured destination cannot receive a draft", async () => {
  const bot = fixture(0);
  await bot.update("/start", { chatType: "supergroup" });
  assert.equal(bot.sent.length, 0);
  assert.equal((await bot.update("/id")).text, "42");

  await enterInquiry(bot);
  assert.match((await bot.update("/send")).text, /still here/);
  assert.equal(bot.rows.get(42).draft.step, "attachments");
  assert.ok(bot.sent.every((message) => message.chat_id === 42));
});

test("album entries can arrive in either order and their retries are ignored", async () => {
  const bot = fixture();
  await enterInquiry(bot);
  const photo = { photo: [{}] };
  await bot.update(photo, { messageId: 7 });
  await bot.update(photo, { messageId: 6 });
  await bot.update(photo, { messageId: 7 });
  await bot.update("/send", { messageId: 8 });
  assert.deepEqual(bot.copied.map((message) => message.message_id), [7, 6]);
});

test("attachment limit and draft expiration keep the pending inquiry bounded", async () => {
  const bot = fixture();
  await enterInquiry(bot);
  for (let index = 0; index < 5; index += 1) {
    assert.match((await bot.update({ document: {} })).text, /added/);
  }
  assert.match((await bot.update({ document: {} })).text, /already has 5/);
  bot.passTime(60 * 60 * 1000 + 1);
  assert.match((await bot.update("/send")).text, /Use \/start/);
  assert.equal(bot.rows.get(42).draft, null);
  assert.equal(bot.sent.some((message) => message.chat_id === 900), false);
});
