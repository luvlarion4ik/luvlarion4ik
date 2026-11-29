# Telegram Contact Bot

A bilingual contact form that runs on [Telegram Serverless](https://core.telegram.org/bots/serverless). It asks for a topic, a brief, and a reply contact. The sender can attach up to five photos or documents and explicitly submits the inquiry. The bot sends the owner a private Telegram message with the details, then copies attachments into that chat.

The bot accepts only private conversations. The language is chosen via `/start` or in the link. The owner replies to the contact supplied by the sender.

## Use in a portfolio

- English: `https://t.me/YOUR_BOT?start=contact_en`
- Russian: `https://t.me/YOUR_BOT?start=contact_ru`

Add the links once the bot can deliver a test inquiry, including a file.

## Local checks

Install Node.js 18 or newer. Run these commands from this directory.

```sh
npm ci
npm run check
npm test
npm run status
```

Tests use an in-memory database and a fake Bot API. No Telegram credentials or network calls are needed for the tests. The native runtime provides the `sdk` module and the SQLite database.

## Link a bot

For an existing bot, inspect its current integration before switching it to Serverless. Serverless receives the bot’s incoming updates through its managed webhook. Moving a bot from polling or another webhook can interrupt the service already using that bot.

1. In [@BotFather](https://t.me/BotFather), select your bot and open **Serverless**. Enable it when ready for the change, then open **CLI Access** and copy the Serverless access token. This is separate from the Bot API token.
2. Run `npm exec -- tgcloud login` in a local terminal and enter the token at the prompt. The CLI stores it in the ignored `.tgcloud/` folder.
3. Run `npm exec -- tgcloud fetch` and `npm exec -- tgcloud webhook` to inspect the cloud project and its webhook. Use `npm run status` and `npm exec -- tgcloud diff` to inspect the resulting comparison.

Review any existing message handler and schema before deploying. A targeted push preserves modules outside its target, but still overwrites a module at the same path. On a bot with existing Serverless code, merge the contact code into its schema and dispatcher before deployment. An unrestricted `tgcloud push` mirrors the local project, including deletions.

## Deploy and verify

The following commands are for a bot whose Serverless app has no existing handler or schema. For a used bot, perform the reviewed merge first.

1. Copy `owner.example.js` to `tgcloud/lib/owner.js`. Set `ownerChatId` to your numeric Telegram user ID. Keep the file local. If you don’t know your ID, leave it at `0` for the setup deployment, open the bot in Telegram, and send `/id` in your private chat to get your ID. Use `/start` in the owner's private chat before receiving an inquiry.
2. Deploy the schema and review its database migration before applying it.

   ```sh
   npm exec -- tgcloud push tgcloud/schema.js
   npm exec -- tgcloud migrate --dry-run
   npm exec -- tgcloud migrate
   ```

3. Deploy these modules and inspect the managed webhook. Use `npm exec -- tgcloud webhook sync` if the CLI reports that delivery is out of sync and the change to the bot's update routing has been reviewed.

   ```sh
   npm exec -- tgcloud push tgcloud/lib/contact.js tgcloud/lib/owner.js tgcloud/handlers/message.js
   npm exec -- tgcloud webhook
   ```

   If the setup used `ownerChatId = 0`, send `/id`, update `owner.js` with that ID, and push just `tgcloud/lib/owner.js`.

4. From a second account, check both language links, submit an inquiry, and confirm that the owner sees the topic, brief, reply contact, and photo or document. Check `/cancel` with an unfinished draft.

Use Node’s offline tests for development. Telegram’s `tgcloud run` executes on the real platform and can call the live Bot API.

## Data and retries

Drafts expire after one hour of inactivity. Bot activity removes expired rows, so an inactive installation can retain expired rows until it receives another private update. Successful delivery and cancellation clear draft contents. Attachment bytes stay in Telegram. The bot stores message IDs while preparing a submission and copies the original files through the Bot API.

If a later attachment fails temporarily, the sender can retry with `/send`, and the handler resumes from the last recorded checkpoint. If Telegram can no longer copy an attachment, the bot completes the inquiry and tells the sender that an attachment was unavailable. Telegram calls and database writes are separate, so an interrupted call can have an ambiguous outcome and a retry may duplicate that one message.

- [Telegram Serverless CLI](https://core.telegram.org/bots/serverless#command-line-interface)
- [Telegram bot deep links](https://core.telegram.org/bots/features#deep-linking)
- [Telegram Bot API `copyMessage`](https://core.telegram.org/bots/api#copymessage)
