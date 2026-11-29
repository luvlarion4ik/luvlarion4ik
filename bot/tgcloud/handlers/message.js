import { api } from "sdk";
import { handleContact } from "../lib/contact.js";
import { handleMap } from "../lib/growth.js";
import { ownerChatId } from "../lib/owner.js";
import { store } from "../lib/store.js";

export default async function (message) {
  if (message?.chat?.type === "private" && message.from?.is_bot === false && await handleMap(message, { api })) return;
  await handleContact(message, { api, store, ownerChatId });
}
