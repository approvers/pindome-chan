import assert from "node:assert/strict";
import { afterEach, describe, test } from "node:test";
import { makeCommands } from "./commands.ts";
import type { WebhookOptions } from "./commands/pin_message.ts";
import {
  ApplicationCommandType,
  InteractionResponseType,
  InteractionType,
  type GuildMember,
  type Interaction,
  type PartialChannel,
  type PartialMessage,
} from "./types.ts";

const options: WebhookOptions = {
  applicationId: "application",
  webhookId: "webhook",
  webhookToken: "webhook-token",
};

const message: PartialMessage = {
  attachments: [],
  author: {
    avatar: "",
    discriminator: "0",
    id: "author",
    public_flags: 0,
    username: "tester",
  },
  channel_id: "channel",
  components: [],
  content: "hello",
  edited_timestamp: null,
  embeds: [],
  flags: 0,
  id: "message",
  mention_everyone: false,
  mention_roles: [],
  mentions: [],
  pinned: false,
  timestamp: "2026-01-01T00:00:00.000000+00:00",
  tts: false,
  type: 0,
};

const makeInteraction = (channel?: PartialChannel): Interaction => ({
  id: "interaction",
  guild_id: "guild",
  channel_id: "channel",
  channel,
  member: {} as GuildMember,
  token: "interaction-token",
  version: 1,
  type: InteractionType.ApplicationCommand,
  data: {
    id: "command",
    name: "ピン留め",
    type: ApplicationCommandType.Message,
    resolved: {
      messages: {
        [message.id]: message,
      },
    },
  },
});

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe("makeCommands", () => {
  test("rejects message commands in NSFW channels without calling Discord", async () => {
    let fetchCalls = 0;
    globalThis.fetch = (async () => {
      fetchCalls += 1;
      return new Response(null, { status: 204 });
    }) as typeof fetch;

    const [, handler] = makeCommands(options)[0];
    const response = await handler(
      makeInteraction({
        id: "channel",
        type: 0,
        nsfw: true,
      }),
    );

    assert.equal(fetchCalls, 0);
    assert.equal(response.type, InteractionResponseType.ChannelMessageWithSource);
    assert.equal(
      response.data?.content,
      "年齢制限付きチャンネルでは使えないから、ピン留めできないみたいです…",
    );
  });

  test("rejects message commands in threads inside NSFW channels", async () => {
    let fetchCalls = 0;
    globalThis.fetch = (async () => {
      fetchCalls += 1;
      return new Response(null, { status: 204 });
    }) as typeof fetch;

    const [, handler] = makeCommands(options)[0];
    const response = await handler(
      makeInteraction({
        id: "thread",
        type: 11,
        parent_id: "channel",
        nsfw: true,
      }),
    );

    assert.equal(fetchCalls, 0);
    assert.equal(response.type, InteractionResponseType.ChannelMessageWithSource);
    assert.equal(
      response.data?.content,
      "年齢制限付きチャンネルでは使えないから、ピン留めできないみたいです…",
    );
  });

  test("allows message commands in normal channels", async () => {
    let fetchCalls = 0;
    globalThis.fetch = (async () => {
      fetchCalls += 1;
      return new Response(null, { status: 204 });
    }) as typeof fetch;

    const [, handler] = makeCommands(options)[0];
    const response = await handler(
      makeInteraction({
        id: "channel",
        type: 0,
        nsfw: false,
      }),
    );

    assert.equal(fetchCalls, 1);
    assert.equal(response.type, InteractionResponseType.ChannelMessageWithSource);
    assert.equal(response.data?.content, "ピン留めできたよ！\nhello");
  });

  test("allows message commands in threads in normal channels", async () => {
    let fetchCalls = 0;
    globalThis.fetch = (async () => {
      fetchCalls += 1;
      return new Response(null, { status: 204 });
    }) as typeof fetch;

    const [, handler] = makeCommands(options)[0];
    const response = await handler(
      makeInteraction({
        id: "thread",
        type: 11,
        parent_id: "channel",
        nsfw: false,
      }),
    );

    assert.equal(fetchCalls, 1);
    assert.equal(response.type, InteractionResponseType.ChannelMessageWithSource);
    assert.equal(response.data?.content, "ピン留めできたよ！\nhello");
  });
});
