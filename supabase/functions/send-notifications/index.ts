// Sunrise: send a "new message" notification to everyone in the chat
// (except the sender, and anyone who muted the chat or blocked the sender),
// and a ringing "call" notification when a friend calls you.
//
// This runs on Supabase's servers (an "Edge Function"), not in the app.
// Two Database Webhooks call it: one each time a message is added, one
// each time a call note is added (call_signals).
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
// (who's sending the alerts, for the browsers' notification services: Sunrise's
// address. A secret called SITE_URL can change it without changing this code)
const SUBJECT = Deno.env.get("SITE_URL") || "https://sunriseonline.pages.dev/hello";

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

// Send one alert to each of these people's devices. Gives back how many went
// deno-lint-ignore no-explicit-any
async function sendTo(db: any, people: string[], payload: string, options: Record<string, unknown>) {
  if (people.length === 0) return 0;
  const { data: devices } = await db.from("push_subscriptions").select("endpoint, p256dh, auth").in("user_id", people);
  let count = 0;
  await Promise.all(
    // deno-lint-ignore no-explicit-any
    (devices ?? []).map(async (device: any) => {
      if (!isPushService(device.endpoint)) return;
      try {
        await webpush.sendNotification(
          { endpoint: device.endpoint, keys: { p256dh: device.p256dh, auth: device.auth } },
          payload,
          options,
        );
        count++;
      } catch (problem) {
        // 404 / 410: that device turned notifications off: forget it
        const status = (problem as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) await db.from("push_subscriptions").delete().eq("endpoint", device.endpoint);
      }
    }),
  );
  return count;
}

// ----- The pass for "Decline" on a call notification -----
// Made from the webhook secret, so only this function can make one, and
// each one only works for one call, from one person to one person
async function declinePass(call: string, chat: string, from: string, to: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(Deno.env.get("WEBHOOK_SECRET")!),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signed = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode([call, chat, from, to].join(":")));
  return Array.from(new Uint8Array(signed), (b) => b.toString(16).padStart(2, "0")).join("");
}

// Did "who" mute calls from "caller"? (Account settings: update 16)
// deno-lint-ignore no-explicit-any
async function callsMuted(db: any, who: string, caller: string) {
  const { data } = await db.from("user_settings").select("look").eq("user_id", who).maybeSingle();
  const list = data?.look?.mutedCalls;
  return Array.isArray(list) && list.includes(caller);
}

// ----- Calls -----
// A call note was added. "ring": ring the friend's devices. "hangup"
// before anyone answered: "Missed call". "answer" or "decline": stop the
// ringing on the friend's other devices
// deno-lint-ignore no-explicit-any
async function callAlert(db: any, id: number) {
  const { data: note } = await db
    .from("call_signals")
    .select("id, chat_id, sender, receiver, call_id, kind, data, created_at")
    .eq("id", id)
    .maybeSingle();
  if (!note || Date.now() - Date.parse(note.created_at) > 60 * 1000) return reply("Old or gone");
  if (note.kind === "ring") {
    const [{ data: caller }, { data: blocked }] = await Promise.all([
      db.from("profiles").select("display_name").eq("id", note.sender).single(),
      db.from("blocks").select("blocker").eq("blocker", note.receiver).eq("blocked", note.sender).maybeSingle(),
    ]);
    if (blocked) return reply("Blocked");
    if (await callsMuted(db, note.receiver, note.sender)) return reply("Muted");
    // Do not disturb (update 25): no ringing. (Before update 25 there's no presence: fine)
    const { data: them } = await db.from("profiles").select("presence").eq("id", note.receiver).maybeSingle();
    if (them?.presence === "dnd") return reply("Do not disturb");
    const video = Boolean(note.data?.video);
    const decline = {
      url: Deno.env.get("SUPABASE_URL") + "/functions/v1/send-notifications",
      call: note.call_id,
      chat: note.chat_id,
      from: note.sender,
      to: note.receiver,
      pass: await declinePass(note.call_id, note.chat_id, note.sender, note.receiver),
    };
    const payload = JSON.stringify({
      type: "call",
      call: note.call_id,
      chat: note.chat_id,
      video,
      title: caller?.display_name ?? "Someone",
      body: (video ? "Video call" : "Voice call") + " on Sunrise",
      decline,
    });
    // (a call is only worth ringing for 45 seconds; "high" = wake the phone now)
    return reply("Rang " + (await sendTo(db, [note.receiver], payload, { TTL: 45, urgency: "high" })));
  }
  if (note.kind === "hangup" || note.kind === "answer" || note.kind === "decline") {
    // Who was being called, and did they answer?
    const callee = note.kind === "hangup" ? note.receiver : note.sender;
    const { data: ring } = await db
      .from("call_signals")
      .select("sender, receiver, data")
      .eq("call_id", note.call_id)
      .eq("kind", "ring")
      .maybeSingle();
    if (!ring || ring.receiver !== callee) return reply("Not a ringing call");
    if (note.kind === "hangup") {
      const { data: answered } = await db
        .from("call_signals")
        .select("id")
        .eq("call_id", note.call_id)
        .eq("kind", "answer")
        .limit(1);
      if (answered && answered.length) return reply("Answered");
      if (await callsMuted(db, callee, ring.sender)) return reply("Muted");
      const { data: caller } = await db.from("profiles").select("display_name").eq("id", ring.sender).single();
      const payload = JSON.stringify({
        type: "callEnd",
        call: note.call_id,
        chat: note.chat_id,
        title: caller?.display_name ?? "Someone",
        body: ring.data?.video ? "Missed video call" : "Missed voice call",
      });
      return reply("Missed " + (await sendTo(db, [callee], payload, { TTL: 600, urgency: "high" })));
    }
    const payload = JSON.stringify({ type: "callStop", call: note.call_id, chat: note.chat_id });
    return reply("Stopped " + (await sendTo(db, [callee], payload, { TTL: 45, urgency: "high" })));
  }
  return reply("Nothing to do");
}

// Decline pressed on a call notification (sent by the phone itself, not
// a webhook): check the pass, then tell the caller "can't talk right now"
// deno-lint-ignore no-explicit-any
async function declineFromAlert(db: any, decline: any) {
  const call = String(decline?.call ?? "");
  const chat = String(decline?.chat ?? "");
  const from = String(decline?.from ?? "");
  const to = String(decline?.to ?? "");
  if (!/^[A-Za-z0-9-]{8,40}$/.test(call) || typeof decline?.pass !== "string") return reply("No", 400);
  if (decline.pass !== (await declinePass(call, chat, from, to))) return reply("Not allowed", 401);
  const { data: ring } = await db
    .from("call_signals")
    .select("id, created_at")
    .eq("call_id", call)
    .eq("kind", "ring")
    .eq("sender", from)
    .eq("receiver", to)
    .eq("chat_id", chat)
    .maybeSingle();
  if (!ring || Date.now() - Date.parse(ring.created_at) > 90 * 1000) return reply("Over");
  await db.from("call_signals").insert({ chat_id: chat, sender: to, receiver: from, call_id: call, kind: "decline" });
  return reply("Declined");
}

Deno.serve(async (request) => {
  const secret = Deno.env.get("WEBHOOK_SECRET");
  if (request.method !== "POST" || !secret) return reply("Not allowed", 401);
  webpush.setVapidDetails(SUBJECT, Deno.env.get("VAPID_PUBLIC_KEY")!, Deno.env.get("VAPID_PRIVATE_KEY")!);
  const db = createClient(Deno.env.get("SUPABASE_URL")!, serverKey(), {
    auth: { persistSession: false },
  });
  const sent = await request.json().catch(() => null);

  // "Decline" from a call notification: it has its own pass instead of
  // the webhook secret
  if (sent?.decline && request.headers.get("x-sunrise-secret") === null) return declineFromAlert(db, sent.decline);
  if (request.headers.get("x-sunrise-secret") !== secret) return reply("Not allowed", 401);

  // A call note (the second webhook)
  if (sent?.table === "call_signals") {
    const noteId = Number(sent?.record?.id);
    if (!Number.isInteger(noteId)) return reply("No note", 400);
    // (most call notes are "ice" ways-to-connect: nothing to send)
    if (!["ring", "hangup", "answer", "decline"].includes(String(sent?.record?.kind))) return reply("Nothing to do");
    return callAlert(db, noteId);
  }

  // The webhook says which message was added. Read it again from the
  // database (so only real, new messages are ever announced)
  const id = Number(sent?.record?.id);
  if (!Number.isInteger(id)) return reply("No message", 400);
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
  // Their usernames (for @mentions) and status (Do not disturb: update 25)
  const ids = (members ?? []).map((m) => m.user_id);
  let who = await db.from("profiles").select("id, username, presence").in("id", ids);
  if (who.error) who = await db.from("profiles").select("id, username").in("id", ids); // (before update 25)
  const info = new Map((who.data ?? []).map((p: { id: string }) => [p.id, p]));
  // @mentioned: told even if they muted the chat
  const mentioned = (id: string) => {
    // deno-lint-ignore no-explicit-any
    const name = (info.get(id) as any)?.username;
    return Boolean(name && message.body && new RegExp("(^|[^a-z0-9_])@" + name + "\\b", "i").test(message.body));
  };
  const people = (members ?? [])
    .filter((m) => m.user_id !== message.sender && (!m.muted || mentioned(m.user_id)) && !blockedBy.has(m.user_id))
    // deno-lint-ignore no-explicit-any
    .filter((m) => (info.get(m.user_id) as any)?.presence !== "dnd")
    .map((m) => m.user_id);
  if (people.length === 0) return reply("Nobody to tell");

  // What the notification says
  const name = sender?.display_name ?? "Someone";
  const title = chat?.is_group ? name + " in " + chat.name : name;
  const kinds: Record<string, string> = { image: "📷 Photo", video: "🎬 Video", audio: "🎤 Voice message" };
  let body = message.body || kinds[message.file_kind] || "New message";
  if (body.length > 120) body = body.slice(0, 117) + "…";
  const payload = JSON.stringify({ title, body, chat: message.chat_id });

  // (a device that's off gets it within an hour, or not at all. "high" =
  // deliver it now, even when the phone is saving battery)
  return reply("Sent " + (await sendTo(db, people, payload, { TTL: 60 * 60, urgency: "high" })));
});
