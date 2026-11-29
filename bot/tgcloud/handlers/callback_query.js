import { api } from "sdk";
import { handleContact } from "../lib/contact.js";
import { ownerChatId } from "../lib/owner.js";
import { store } from "../lib/store.js";

// "Talk to Ilia" under a Growth Map result opens the usual contact form in the chosen language.
export default async function (query) {
  const lang = /^contact_(ru|en)$/.exec(query?.data ?? "")?.[1];
  await api.answerCallbackQuery({ callback_query_id: query.id });
  const chat = query?.message?.chat;
  if (!lang || chat?.type !== "private") return;
  await handleContact({
    message_id: query.message.message_id, chat, from: query.from, date: Math.floor(Date.now() / 1000),
    text: "/start contact_" + lang,
  }, { api, store, ownerChatId });
}
