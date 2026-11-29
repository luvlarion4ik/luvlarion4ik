import { index, integer, json, table } from "sdk/db";

export const contactThreads = table("devlarion_contact_threads", {
  chatId: integer("chat_id").primaryKey(),
  revision: integer("revision").notNull(),
  lastMessageId: integer("last_message_id").notNull(),
  lastSentAt: integer("last_sent_at").notNull(),
  expiresAt: integer("expires_at").notNull(),
  draft: json("draft"),
}, (thread) => ({
  expirationIndex: index("devlarion_contact_expiry").on(thread.expiresAt),
}));
