// Sunrise: send a "new message" notification to everyone in the chat
// (except the sender, and anyone who muted the chat or blocked the sender).
//
// This runs on Supabase's servers (an "Edge Function"), not in the app.
// A Database Webhook calls it each time a message is added.
// docs/SETUP-ONLINE.md, step 6, shows how to set it up.
//
// It uses these secrets (Edge Functions → Secrets). None of them are ever
// in the app's code or on GitHub:
//   VAPID_PUBLIC_KEY   the public half of your notification keys
//   VAPID_PRIVATE_KEY  the private half (keep it secret!)
//   WEBHOOK_SECRET     a long random password; the webhook sends it, so
//                      nobody else can make this function run
// SUPABASE_URL and the project's secret key (SUPABASE_SECRET_KEYS on
// newer projects, SUPABASE_SERVICE_ROLE_KEY on older ones) are given to
// every Edge Function automatically (you don't add them).

import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

// Who to say the notifications come from (any web address of yours)
const SUBJECT = "https://luffy2025.github.io/Learn-web/";

// Real browsers' notification services. A device address anywhere else is
// refused, so this function never sends things to random websites.
const PUSH_SERVICES = [
  "fcm.googleapis.com", // Chrome, Edge, Android
  ".push.services.mozilla.com", // Firefox
  ".notify.windows.com", // older Edge
  ".push.apple.com", // Safari, iPhone, iPad
];
function isPushService(address: string) {
  try {
    const url = new URL(address);
    return (
      url.protocol === "https:" &&
      PUSH_SERVICES.some((host) => (host.startsWith(".") ? url.hostname.endsWith(host) : url.hostname === host))
    );
  } catch {
    return false;
  }
}

const reply = (text: string, status = 200) => new Response(text, { status });

// The project's secret key (lets this function read the database)
function serverKey() {
  try {
    const keys = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}");
    if (keys.default) return keys.default as string; // newer projects
  } catch {
    // not there: use the older one
  }
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!; // older projects
}

Deno.serve(async (request) => {
  const secret = Deno.env.get("WEBHOOK_SECRET");
  if (request.method !== "POST" || !secret || request.headers.get("x-sunrise-secret") !== secret)
    return reply("Not allowed", 401);
  webpush.setVapidDetails(SUBJECT, Deno.env.get("VAPID_PUBLIC_KEY")!, Deno.env.get("VAPID_PRIVATE_KEY")!);

  // The webhook says which message was added. Read it again from the
  // database (so only real, new messages are ever announced)
  const sent = await request.json().catch(() => null);
  const id = Number(sent?.record?.id);
  if (!Number.isInteger(id)) return reply("No message", 400);
  const db = createClient(Deno.env.get("SUPABASE_URL")!, serverKey(), {
    auth: { persistSession: false },
  });
  const { data: message } = await db
    .from("messages")
    .select("id, chat_id, sender, body, file_kind, created_at")
    .eq("id", id)
    .maybeSingle();
  if (!message || Date.now() - Date.parse(message.created_at) > 2 * 60 * 1000) return reply("Old or gone");

  const [{ data: sender }, { data: chat }, { data: members }, { data: blocks }] = await Promise.all([
    db.from("profiles").select("display_name").eq("id", message.sender).single(),
    db.from("chats").select("is_group, name").eq("id", message.chat_id).single(),
    db.from("chat_members").select("user_id, muted").eq("chat_id", message.chat_id),
    db.from("blocks").select("blocker").eq("blocked", message.sender),
  ]);
  const blockedBy = new Set((blocks ?? []).map((b) => b.blocker));
  const people = (members ?? [])
    .filter((m) => m.user_id !== message.sender && !m.muted && !blockedBy.has(m.user_id))
    .map((m) => m.user_id);
  if (people.length === 0) return reply("Nobody to tell");
  const { data: devices } = await db.from("push_subscriptions").select("endpoint, p256dh, auth").in("user_id", people);

  // What the notification says
  const name = sender?.display_name ?? "Someone";
  const title = chat?.is_group ? name + " in " + chat.name : name;
  const kinds: Record<string, string> = { image: "📷 Photo", video: "🎬 Video", audio: "🎤 Voice message" };
  let body = message.body || kinds[message.file_kind] || "New message";
  if (body.length > 120) body = body.slice(0, 117) + "…";
  const payload = JSON.stringify({ title, body, chat: message.chat_id });

  let count = 0;
  await Promise.all(
    (devices ?? []).map(async (device) => {
      if (!isPushService(device.endpoint)) return;
      try {
        await webpush.sendNotification(
          { endpoint: device.endpoint, keys: { p256dh: device.p256dh, auth: device.auth } },
          payload,
          { TTL: 60 * 60 }, // (a device that's off gets it within an hour, or not at all)
        );
        count++;
      } catch (problem) {
        // 404 / 410: that device turned notifications off: forget it
        const status = (problem as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) await db.from("push_subscriptions").delete().eq("endpoint", device.endpoint);
      }
    }),
  );
  return reply("Sent " + count);
});
