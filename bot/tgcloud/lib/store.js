import { db } from "sdk";
import { and, eq, lt } from "sdk/db";
import { contactThreads } from "../schema.js";

// Contact drafts, shared by the message and callback handlers.
export const store = {
  async get(chatId) {
    return db.select().from(contactThreads).where(eq(contactThreads.chatId, chatId)).get();
  },

  async save(chatId, previous, next) {
    const fields = {
      revision: (previous?.revision ?? 0) + 1,
      lastMessageId: next.lastMessageId,
      lastSentAt: next.lastSentAt,
      expiresAt: next.expiresAt,
      draft: next.draft,
    };

    const result = previous
      ? await db.update(contactThreads).set(fields)
        .where(and(eq(contactThreads.chatId, chatId), eq(contactThreads.revision, previous.revision)))
        .run()
      : await db.insert(contactThreads).values({ chatId, ...fields }).onConflictDoNothing().run();

    return result.rowsAffected === 1 ? { chatId, ...fields } : null;
  },

  async purgeExpired(now) {
    await db.delete(contactThreads).where(lt(contactThreads.expiresAt, now)).run();
  },
};
