const draftLifetime = 60 * 60 * 1000;
const deliveryLockLifetime = 2 * 60 * 1000;
const sendInterval = 60 * 1000;
const maximumAttachments = 5;
const keyboardOff = { remove_keyboard: true };

const copy = {
  en: {
    choose: "Choose a language / Выберите язык",
    topic: "1/3 · What’s the topic? Up to 160 characters. Your answers will go to the bot owner.",
    task: "2/3 · Tell me what you’re working on. Up to 2,000 characters.",
    contact: "3/3 · Where can the owner reach you? Send an email, @username or another contact. Up to 240 characters.",
    useTelegram: "Use my Telegram",
    attachments: "You can attach up to 5 photos or files. The owner will receive your answers, contact and attachments. Tap “Send inquiry” or type /send when ready.",
    attachmentAdded: "Attachment added.",
    attachmentLimit: "This inquiry already has 5 attachments. Use /send when ready.",
    send: "Send inquiry",
    ended: "Draft cancelled. Use /start to begin again.",
    start: "Use /start to open the contact form.",
    slow: "Please wait a minute before sending another inquiry.",
    delivered: "Your inquiry was delivered. Thanks for reaching out.",
    missingFiles: "Your inquiry was delivered. One or more attachments could not be copied. If needed, send a new inquiry with links to those files.",
    tryAgain: "Delivery is unavailable right now. Your draft is still here. Try /send again shortly.",
    sending: "Your inquiry is being delivered. Please wait.",
    header: "New contact inquiry",
    labels: ["Topic", "Message", "Reply contact", "Telegram sender", "Attachments submitted"],
  },
  ru: {
    choose: "Выберите язык / Choose a language",
    topic: "1/3 · Какая тема обращения? До 160 символов. Ответы получит владелец бота.",
    task: "2/3 · Расскажи о своей задаче. До 2 000 символов.",
    contact: "3/3 · Как с тобой связаться? Напиши почту, @username или другой контакт. До 240 символов.",
    useTelegram: "Использовать мой Telegram",
    attachments: "Можно прикрепить до 5 фото или файлов. Владелец получит ответы, контакт и вложения. Когда всё готово, нажми «Отправить обращение» или напиши /send.",
    attachmentAdded: "Вложение добавлено.",
    attachmentLimit: "В обращении уже 5 вложений. Когда всё готово, напиши /send.",
    send: "Отправить обращение",
    ended: "Черновик отменён. Чтобы начать заново, напиши /start.",
    start: "Напиши /start, чтобы открыть форму связи.",
    slow: "Подожди минуту перед отправкой следующего обращения.",
    delivered: "Обращение доставлено. Спасибо за сообщение.",
    missingFiles: "Обращение доставлено. Некоторые вложения не удалось скопировать. При необходимости отправь новое обращение со ссылками на эти файлы.",
    tryAgain: "Доставка пока недоступна. Черновик сохранён. Попробуй /send чуть позже.",
    sending: "Идёт отправка обращения. Подожди немного.",
    header: "Новое обращение",
    labels: ["Тема", "Сообщение", "Контакт для ответа", "Отправитель в Telegram", "Вложений в обращении"],
  },
};

function keyboard(...labels) {
  return { keyboard: [labels.map((text) => ({ text }))], resize_keyboard: true };
}

function commandData(text) {
  const match = /^\/(start|send|cancel|id)(?:@[a-z0-9_]+)?(?:\s+(.*))?$/iu.exec(text);
  return { command: match?.[1]?.toLowerCase(), arguments: match?.[2] };
}

function languageFor(message) {
  return /^ru(?:-|$)/iu.test(message.from.language_code ?? "") ? "ru" : "en";
}

function hasText(text, limit) {
  return text.length > 0 && text.length <= limit && !text.startsWith("/");
}

function isAttachment(message) {
  return Boolean(message.document || message.photo?.length);
}

function promptFor(message, draft, history, now) {
  const text = message.text?.trim() ?? "";
  const { command, arguments: startParameter } = commandData(text);
  const locale = draft?.locale ?? languageFor(message);
  const words = copy[locale];

  if (draft?.delivery) {
    if (command === "cancel" && !draft.delivery.ownerMessageId && draft.delivery.lockedUntil <= now) {
      return { draft: null, text: words.ended };
    }
    if (command === "send" || text === words.send) {
      return { deliver: true, draft };
    }
    return { draft, text: words.tryAgain, markup: keyboard(words.send) };
  }

  if (command === "start") {
    const selected = startParameter === "contact_ru" ? "ru" : startParameter === "contact_en" ? "en" : null;
    return selected
      ? { draft: { locale: selected, step: "topic" }, text: copy[selected].topic }
      : { draft: { locale, step: "language" }, text: words.choose, markup: keyboard("English", "Русский") };
  }

  if (command === "cancel") {
    return { draft: null, text: words.ended };
  }

  if (!draft) {
    return { draft: null, text: words.start };
  }

  if (draft.step === "language") {
    const selected = text === "English" ? "en" : text === "Русский" ? "ru" : null;
    return selected
      ? { draft: { locale: selected, step: "topic" }, text: copy[selected].topic }
      : { draft, text: words.choose, markup: keyboard("English", "Русский") };
  }

  if (draft.step === "topic") {
    return hasText(text, 160)
      ? { draft: { ...draft, topic: text, step: "task" }, text: words.task }
      : { draft, text: words.topic };
  }

  if (draft.step === "task") {
    return hasText(text, 2000)
      ? {
        draft: { ...draft, task: text, step: "contact" },
        text: words.contact,
        markup: message.from.username ? keyboard(words.useTelegram) : keyboardOff,
      }
      : { draft, text: words.task };
  }

  if (draft.step === "contact") {
    const telegram = message.from.username ? "@" + message.from.username : "";
    const contact = text === words.useTelegram ? telegram : text;
    return hasText(contact, 240)
      ? {
        draft: { ...draft, contact, attachments: [], attachmentAfter: message.message_id, step: "attachments" },
        text: words.attachments,
        markup: keyboard(words.send),
      }
      : { draft, text: words.contact, markup: telegram ? keyboard(words.useTelegram) : keyboardOff };
  }

  if (command === "send" || text === words.send) {
    if (history.lastSentAt && now - history.lastSentAt < sendInterval) {
      return { draft, text: words.slow, markup: keyboard(words.send) };
    }
    return { deliver: true, draft };
  }

  if (isAttachment(message)) {
    const attachments = draft.attachments;
    if (attachments.length >= maximumAttachments) {
      return { draft, text: words.attachmentLimit, markup: keyboard(words.send) };
    }
    return {
      draft: { ...draft, attachments: [...attachments, message.message_id] },
      text: words.attachmentAdded,
      markup: keyboard(words.send),
    };
  }

  return { draft, text: words.attachments, markup: keyboard(words.send) };
}

function reply(api, chatId, text, markup = keyboardOff) {
  return api.sendMessage({
    chat_id: chatId,
    text,
    reply_markup: markup,
    link_preview_options: { is_disabled: true },
  });
}

function ownerMessage(draft, sender) {
  const words = copy[draft.locale];
  const [topic, task, contact, account, attachments] = words.labels;
  const name = [sender.first_name, sender.last_name].filter(Boolean).join(" ").slice(0, 160);
  const handle = sender.username ? " @" + sender.username : "";
  return [
    words.header,
    topic + ": " + draft.topic,
    task + ": " + draft.task,
    contact + ": " + draft.contact,
    account + ": " + (name || "Telegram") + handle + " · ID " + sender.id,
    attachments + ": " + draft.attachments.length,
  ].join("\n\n");
}

async function deliver(message, state, dependencies) {
  const { api, store, ownerChatId, clock } = dependencies;
  const chatId = message.chat.id;
  const draft = state.draft;
  const words = copy[draft.locale];
  const delivery = { ...draft.delivery };
  let current = state;

  async function checkpoint(nextDraft, lastSentAt = current.lastSentAt) {
    const next = await store.save(chatId, current, { ...current, draft: nextDraft, lastSentAt });
    if (!next) {
      throw new Error("Contact state changed during delivery");
    }
    current = next;
  }

  try {
    if (!delivery.ownerMessageId) {
      const receipt = await api.sendMessage({
        chat_id: ownerChatId,
        text: ownerMessage(draft, message.from),
        link_preview_options: { is_disabled: true },
      });
      delivery.ownerMessageId = receipt.message_id;
      await checkpoint({ ...draft, delivery });
    }

    while (delivery.nextAttachment < draft.attachments.length) {
      try {
        await api.copyMessage({
          chat_id: ownerChatId,
          from_chat_id: chatId,
          message_id: draft.attachments[delivery.nextAttachment],
          reply_parameters: { message_id: delivery.ownerMessageId, allow_sending_without_reply: true },
        });
      } catch (error) {
        if (error?.code !== 400) throw error;
        delivery.missingAttachments += 1;
      }
      delivery.nextAttachment += 1;
      await checkpoint({ ...draft, delivery });
    }

    await checkpoint(null, clock());
  } catch {
    await store.save(chatId, current, {
      ...current,
      draft: { ...draft, delivery: { ...delivery, lockedUntil: 0 } },
    });
    await reply(api, chatId, words.tryAgain, keyboard(words.send));
    return;
  }

  await reply(api, chatId, delivery.missingAttachments ? words.missingFiles : words.delivered);
}

export async function handleContact(message, { api, store, ownerChatId, clock = Date.now }) {
  const chatId = message?.chat?.id;
  const messageId = message?.message_id;
  if (message?.chat?.type !== "private" || !Number.isSafeInteger(chatId) || chatId <= 0 ||
      message.from?.id !== chatId || message.from.is_bot !== false ||
      !Number.isSafeInteger(messageId) || messageId <= 0) {
    return;
  }

  const now = clock();
  await store.purgeExpired(now);

  if (commandData(message.text?.trim() ?? "").command === "id") {
    await reply(api, chatId, String(chatId));
    return;
  }

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const previous = await store.get(chatId);
    const elapsed = previous && previous.expiresAt < now;
    const history = elapsed || !previous ? { lastSentAt: 0, lastMessageId: 0, draft: null } : previous;
    const currentDraft = history.draft;
    const newAttachment = currentDraft?.step === "attachments" && !currentDraft.delivery &&
      isAttachment(message) && messageId > currentDraft.attachmentAfter &&
      !currentDraft.attachments.includes(messageId);
    if (messageId <= history.lastMessageId && !newAttachment) return;

    const action = promptFor(message, history.draft, history, now);
    const draft = action.draft;
    const words = copy[draft?.locale ?? history.draft?.locale ?? languageFor(message)];
    if (draft?.delivery?.lockedUntil > now) {
      await reply(api, chatId, words.sending, keyboard(words.send));
      return;
    }

    const next = {
      draft,
      lastMessageId: Math.max(messageId, history.lastMessageId),
      lastSentAt: history.lastSentAt,
      expiresAt: now + draftLifetime,
    };
    const configured = Number.isSafeInteger(ownerChatId) && ownerChatId > 0;
    if (action.deliver && configured) {
      next.draft = {
        ...draft,
        delivery: {
          ownerMessageId: null,
          nextAttachment: 0,
          missingAttachments: 0,
          ...draft.delivery,
          lockedUntil: now + deliveryLockLifetime,
        },
      };
    }

    const saved = await store.save(chatId, previous, next);
    if (!saved) continue;

    if (action.deliver && configured) {
      await deliver(message, saved, { api, store, ownerChatId, clock });
    } else if (action.deliver) {
      await reply(api, chatId, words.tryAgain, keyboard(words.send));
    } else {
      await reply(api, chatId, action.text, action.markup);
    }
    return;
  }
}
