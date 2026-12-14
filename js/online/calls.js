// Voice and video calls, with a friend, from your 1-to-1 chat.
//
// How it works: the two browsers talk straight to each other (WebRTC).
// To find each other, they swap a few short notes through the server
// ("ring", "answer", "ice" = ways to reach me, "hangup"...). The call
// itself never goes through the server and isn't recorded or kept.
// Some networks (some schools and offices) block direct connections:
// then the call can't connect, and Sunrise says so.

// The free "connection helpers" (STUN servers) that tell each browser its
// address on the internet. Google's, plus backups that aren't Google's
// (Cloudflare's, and Xiaomi's, which works in mainland China, where
// Google is blocked). The browser tries them all at once and uses
// whichever answer; one that can't be reached is simply skipped.
const callServers = [
  { urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] },
  { urls: "stun:stun.cloudflare.com:3478" },
  { urls: "stun:stun.miwifi.com:3478" },
];
const callRingTime = 45000; // stop ringing after 45 seconds

let call = null; // the call now: { id, chatId, otherId, video, role, state, pc, local, pendingIce, ... }
let stopCallListen = null;
const seenCallNotes = new Set(); // (a note can arrive twice: live, and read from the server)

function callsPossible() {
  return Boolean(window.RTCPeerConnection && navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
}

// ----- Listening for calls (while you're logged in) -----
function startCallListening() {
  stopCallListening();
  try {
    stopCallListen = Server.listenCalls(currentUser.id, onCallSignal);
  } catch (problem) {
    stopCallListen = null; // (no calls, but everything else works)
  }
}
function stopCallListening() {
  if (call) endCall("hangup", true);
  if (stopCallListen) stopCallListen();
  stopCallListen = null;
}

// The 📞 and 🎥 buttons at the top of a 1-to-1 chat with a friend
function callButtons(chat, other) {
  if (chat.is_group || !other || !isFriend(other.id) || !callsPossible()) return [];
  return [
    ["phone", "Voice call", false],
    ["video", "Video call", true],
  ].map(function ([iconName, label, video]) {
    const button = document.createElement("button");
    button.className = "roundButton callButton";
    button.title = label + " with " + nameOf(other.id);
    button.setAttribute("aria-label", label);
    button.appendChild(iconElement(iconName));
    button.addEventListener("click", function () {
      startCall(chat.id, other.id, video);
    });
    return button;
  });
}

// A call message in the chat ("📞 Missed voice call", "🎥 Video call ·
// 3 min"): tap it to call them again, the same kind of call. Only in a
// 1-to-1 chat with a friend (like the 📞 and 🎥 buttons)
function callAgainFromMessage(el, message, video) {
  const chat = chats.find((c) => c.id === message.chat_id);
  const other = chat && !chat.is_group ? otherPerson(chat) : null;
  if (!other || !isFriend(other.id) || !callsPossible()) return;
  el.classList.add("callAgain");
  el.title = (video ? "Video call " : "Call ") + nameOf(other.id) + " again";
  el.setAttribute("role", "button");
  el.tabIndex = 0;
  const go = function () {
    const bubble = el.closest(".bubble");
    if (bubble && Date.now() - Number(bubble.dataset.heldAt || 0) < 1000) return; // (held down for the menu)
    if (document.getElementById("messageList").classList.contains("picking")) return; // (picking messages to delete)
    startCall(chat.id, other.id, video);
  };
  el.onclick = go;
  el.onkeydown = function (event) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      go();
    }
  };
}

// ----- Starting a call -----
async function startCall(chatId, otherId, video) {
  if (call) {
    setChatStatus("You're already in a call.");
    return;
  }
  const id = "call-" + Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
  call = { id, chatId, otherId, video, role: "caller", state: "starting", pendingIce: [], connectedAt: 0 };
  showCallBox();
  let local;
  try {
    local = await getCallMedia(video);
  } catch (problem) {
    endCall(null, false, problem.message);
    return;
  }
  if (!call || call.id !== id) {
    for (const track of local.getTracks()) track.stop();
    return; // (hung up while it was asking)
  }
  call.local = local;
  makePeer();
  try {
    const offer = await call.pc.createOffer();
    await call.pc.setLocalDescription(offer);
    call.state = "ringing";
    await Server.sendCallSignal(chatId, otherId, id, "ring", { sdp: offer.sdp, video });
  } catch (problem) {
    endCall(null, false, friendlyError(problem));
    return;
  }
  showCallBox();
  startRingtone(false);
  call.ringTimer = setTimeout(function () {
    if (call && call.id === id && call.state === "ringing") endCall("hangup", true, nameOf(otherId) + " didn't answer.");
  }, callRingTime);
}

// The microphone (and camera), with a clear message if it's not allowed
async function getCallMedia(video) {
  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true },
      video: video ? { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "user" } : false,
    });
  } catch (problem) {
    throw new Error(
      "Sunrise needs your microphone" + (video ? " and camera" : "") + " for calls. Allow it in your browser, then try again.",
    );
  }
}

// The connection between the two browsers
function makePeer() {
  const me = call;
  const pc = new RTCPeerConnection({ iceServers: callServers });
  me.pc = pc;
  for (const track of me.local.getTracks()) pc.addTrack(track, me.local);
  pc.onicecandidate = function (event) {
    if (event.candidate && call === me)
      Server.sendCallSignal(me.chatId, me.otherId, me.id, "ice", { candidate: event.candidate.toJSON() }).catch(function () {});
  };
  pc.ontrack = function (event) {
    if (call !== me) return;
    me.remote = event.streams[0] || new MediaStream([event.track]);
    // Their voice stopped arriving (their phone paused their microphone,
    // say when they left Sunrise): say so, until it comes back
    if (event.track.kind === "audio") {
      event.track.onmute = function () {
        if (call !== me || me.state !== "connected") return;
        me.theyPaused = true;
        showCallBox();
      };
      event.track.onunmute = function () {
        if (call !== me || !me.theyPaused) return;
        me.theyPaused = false;
        showCallBox();
      };
    }
    showCallBox();
  };
  pc.onconnectionstatechange = function () {
    if (call !== me) return;
    const state = pc.connectionState;
    if (state === "connected") {
      clearTimeout(me.lostTimer);
      if (me.state !== "connected") {
        me.state = "connected";
        me.connectedAt = Date.now();
        earnBadge("caller"); // (fun.js)
        keepCallGoing(me);
        stopRingtone();
        showCallBox();
      }
    } else if (state === "failed") {
      endCall("hangup", true, "The call couldn't connect. (Some networks, like some schools, block calls.)");
    } else if (state === "disconnected") {
      // Often it comes back by itself: wait a little (longer while the
      // phone is locked or Sunrise is in the background: phones slow
      // pages down there)
      clearTimeout(me.lostTimer);
      const lost = function () {
        if (call !== me || pc.connectionState === "connected") return;
        if (document.hidden && Date.now() - me.lostAt < 45000) me.lostTimer = setTimeout(lost, 5000);
        else endCall("hangup", true, "The call was lost.");
      };
      me.lostAt = Date.now();
      me.lostTimer = setTimeout(lost, 10000);
    }
  };
}

// ----- Notes from the other person -----
async function onCallSignal(note) {
  if (!note || !currentUser || note.receiver !== currentUser.id) return;
  if (note.id !== undefined) {
    if (seenCallNotes.has(note.id)) return;
    seenCallNotes.add(note.id);
  }
  // Old notes (sent more than a minute ago) don't count
  if (Date.now() - Date.parse(note.created_at) > 60000) return;
  const data = note.data || {};
  if (note.kind === "ring") {
    if (call) {
      // Already in a call: say "busy" (unless it's this call again)
      if (call.id !== note.call_id) Server.sendCallSignal(note.chat_id, note.sender, note.call_id, "busy").catch(function () {});
      return;
    }
    if (!isFriend(note.sender) || typeof data.sdp !== "string") return;
    // You muted their calls: it doesn't ring (they hear "didn't answer"
    // after a while, and it's in your Notifications as a missed call)
    if (callsMutedFrom(note.sender)) return;
    await learnPeople([note.sender]);
    call = {
      id: note.call_id,
      chatId: note.chat_id,
      otherId: note.sender,
      video: Boolean(data.video),
      role: "callee",
      state: "incoming",
      offer: data.sdp,
      pendingIce: [],
      connectedAt: 0,
    };
    showCallBox();
    startRingtone(true);
    const id = call.id;
    call.ringTimer = setTimeout(function () {
      if (call && call.id === id && call.state === "incoming") endCall(null, false, "You missed a call from " + nameOf(note.sender) + ".");
    }, callRingTime);
    return;
  }
  if (!call || call.id !== note.call_id || call.otherId !== note.sender) return;
  if (note.kind === "answer" && call.role === "caller" && typeof data.sdp === "string") {
    clearTimeout(call.ringTimer);
    call.state = "connecting";
    stopRingtone();
    showCallBox();
    try {
      await call.pc.setRemoteDescription({ type: "answer", sdp: data.sdp });
      await addPendingIce();
    } catch (problem) {
      endCall("hangup", true, "The call couldn't connect.");
    }
  } else if (note.kind === "ice" && data.candidate) {
    if (call.pc && call.pc.remoteDescription) call.pc.addIceCandidate(data.candidate).catch(function () {});
    else call.pendingIce.push(data.candidate);
  } else if (note.kind === "decline") {
    endCall(null, true, nameOf(call.otherId) + " can't talk right now.");
  } else if (note.kind === "busy") {
    endCall(null, true, nameOf(call.otherId) + " is in another call.");
  } else if (note.kind === "hangup") {
    endCall(null, true, call.state === "connected" ? "" : call.role === "callee" ? "You missed a call from " + nameOf(call.otherId) + "." : "");
  }
}
async function addPendingIce() {
  const list = call.pendingIce.splice(0);
  for (const candidate of list) await call.pc.addIceCandidate(candidate).catch(function () {});
}

// ----- A call from a notification -----
// You tapped a call notification (Sunrise was closed, or in the
// background): read that call's notes from the server, show the call,
// and answer it straight away if you pressed Answer
async function pickUpCallFromAlert(id, answer, quiet) {
  if (!currentUser || !id) return;
  if (call && call.id === id) {
    if (answer && call.state === "incoming") acceptCall();
    return;
  }
  let notes = [];
  try {
    notes = await Server.callNotes(id);
  } catch (problem) {
    showCallBox("Couldn't reach the call: " + friendlyError(problem));
    return;
  }
  const ring = notes.find((n) => n.kind === "ring" && n.receiver === currentUser.id);
  // (over: they hung up, or you already answered or said no, maybe on another device)
  const over = notes.some((n) => ["hangup", "decline", "answer", "busy"].includes(n.kind));
  if (!ring || over || Date.now() - Date.parse(ring.created_at) > 60000) {
    if (quiet) return; // (just checking: nothing ringing)
    if (ring) await learnPeople([ring.sender]);
    showCallBox(ring ? "You missed a call from " + nameOf(ring.sender) + "." : "That call has ended.");
    return;
  }
  // Only friends' calls ring. Opened from the notification, Sunrise has
  // only just started, and your friends list may not have arrived yet:
  // without it the call was ignored (the chat opened, but no Answer). So
  // get the list first if they're not in it yet
  if (!isFriend(ring.sender)) await refreshFriends();
  await onCallSignal(ring);
  for (const note of notes) if (note !== ring && note.kind === "ice") await onCallSignal(note);
  if (answer && call && call.id === id) acceptCall();
}
if ("serviceWorker" in navigator)
  navigator.serviceWorker.addEventListener("message", function (event) {
    const news = event.data || {};
    if (typeof news.openCall === "string") pickUpCallFromAlert(news.openCall, Boolean(news.answer));
  });
// Opened Sunrise yourself (or came back to it) while a friend's call is
// ringing? Sunrise only hears calls that start while it's listening, so
// look for one that's ringing now
async function checkForRingingCall() {
  if (!currentUser || call) return;
  let ring = null;
  try {
    ring = await Server.ringingCall();
  } catch (problem) {
    return; // (offline: never mind)
  }
  if (ring && !call) {
    const notes = await Server.callNotes(ring.call_id).catch(() => []);
    const from = notes.find((n) => n.kind === "ring");
    if (from && callsMutedFrom(from.sender)) return; // (muted)
    await pickUpCallFromAlert(ring.call_id, false, true);
  }
}
document.addEventListener("visibilitychange", function () {
  if (!document.hidden) checkForRingingCall();
});

// ----- Answering -----
async function acceptCall() {
  if (!call || call.state !== "incoming") return;
  const me = call;
  clearTimeout(me.ringTimer);
  stopRingtone();
  me.state = "connecting";
  showCallBox();
  try {
    me.local = await getCallMedia(me.video);
  } catch (problem) {
    Server.sendCallSignal(me.chatId, me.otherId, me.id, "decline").catch(function () {});
    endCall(null, false, problem.message);
    return;
  }
  if (call !== me) {
    for (const track of me.local.getTracks()) track.stop();
    return;
  }
  makePeer();
  try {
    await me.pc.setRemoteDescription({ type: "offer", sdp: me.offer });
    const answer = await me.pc.createAnswer();
    await me.pc.setLocalDescription(answer);
    await Server.sendCallSignal(me.chatId, me.otherId, me.id, "answer", { sdp: answer.sdp });
    await addPendingIce();
  } catch (problem) {
    endCall("hangup", true, "The call couldn't connect.");
    return;
  }
  showCallBox();
}
function declineCall() {
  if (!call || call.state !== "incoming") return;
  Server.sendCallSignal(call.chatId, call.otherId, call.id, "decline").catch(function () {});
  endCall(null, false);
}

// ----- Ending -----
// tell = "hangup" to tell the other person. logIt = the caller writes
// "📞 Voice call · 3 min" or "Missed call" in the chat
function endCall(tell, logIt, message) {
  if (!call) return;
  const ended = call;
  call = null;
  clearTimeout(ended.ringTimer);
  clearTimeout(ended.lostTimer);
  clearInterval(ended.soundCheck);
  stopKeepingCallGoing();
  stopRingtone();
  if (tell) Server.sendCallSignal(ended.chatId, ended.otherId, ended.id, tell).catch(function () {});
  if (ended.pc) ended.pc.close();
  if (ended.local) for (const track of ended.local.getTracks()) track.stop(); // (camera light off)
  if (logIt && ended.role === "caller" && ended.state !== "starting") {
    const minutes = Math.max(1, Math.round((Date.now() - ended.connectedAt) / 60000));
    const words = ended.connectedAt
      ? (ended.video ? "🎥 Video call · " : "📞 Voice call · ") + minutes + " min"
      : ended.video
        ? "🎥 Missed video call"
        : "📞 Missed voice call";
    Server.sendMessage(ended.chatId, words)
      .then(function (sent) {
        if (sent && ended.chatId === openChatId) showMessage(sent);
        soon(refreshChats);
        soon(refreshNotices); // (the call is in your Notifications too: notices.js)
      })
      .catch(function () {});
  }
  showCallBox(message);
}
window.addEventListener("pagehide", function () {
  if (call) endCall("hangup", false);
});

// ----- Buttons during a call -----
function toggleCallMic() {
  if (!call || !call.local) return;
  call.micOff = !call.micOff;
  for (const track of call.local.getAudioTracks()) track.enabled = !call.micOff;
  showCallBox();
}
function toggleCallCamera() {
  if (!call || !call.local) return;
  call.cameraOff = !call.cameraOff;
  for (const track of call.local.getVideoTracks()) track.enabled = !call.cameraOff;
  showCallBox();
}

// ----- The call window -----
// (A box on top of everything: who, how long, the videos, the buttons.
// With a message and no call, it shows the message for a few seconds)
let callBoxTimer = null;
let callClock = null;
function showCallBox(message) {
  let box = document.getElementById("callBox");
  if (!box) {
    box = document.createElement("div");
    box.id = "callBox";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-label", "Call");
    document.body.appendChild(box);
  }
  clearTimeout(callBoxTimer);
  clearInterval(callClock);
  if (!call) {
    if (!message) {
      box.remove();
      return;
    }
    box.className = "callEnded";
    box.style.width = box.style.left = box.style.top = "";
    box.textContent = "";
    const words = document.createElement("div");
    words.className = "callMessage";
    words.textContent = message;
    const close = document.createElement("button");
    close.className = "roundButton";
    close.title = "Close";
    close.appendChild(iconElement("x"));
    close.addEventListener("click", function () {
      box.remove();
    });
    box.append(words, close);
    callBoxTimer = setTimeout(function () {
      box.remove();
    }, 7000);
    return;
  }
  const c = call;
  // Calling someone, or someone calling you: the same slim bar across the
  // top. Once it's connecting: the call window (move it, resize it, shrink it)
  const asBar = c.state === "incoming" || c.state === "ringing" || c.state === "starting";
  box.className = "call " + c.state + (c.video ? " video" : " voice") + (asBar ? " barCall" : callLayout.small ? " small" : "");
  placeCallBox(box);
  // Keep the video elements (so they don't flicker), redo the rest
  let remoteVideo = box.querySelector("video.remote");
  let localVideo = box.querySelector("video.local");
  let remoteAudio = box.querySelector("audio");
  for (const child of Array.from(box.children)) if (!child.matches("video, audio")) child.remove();

  // Who, and what's happening
  const top = document.createElement("div");
  top.className = "callTop";
  top.appendChild(avatarElement(c.otherId, 64));
  const name = document.createElement("div");
  name.className = "callName";
  name.textContent = nameOf(c.otherId);
  const state = document.createElement("div");
  state.className = "callState";
  const say = {
    starting: "Starting…",
    ringing: "Calling…",
    incoming: (c.video ? "Video call" : "Voice call") + " for you…",
    connecting: "Connecting…",
  };
  state.textContent = say[c.state] || "";
  if (c.state === "connected") {
    const tick = function () {
      const seconds = Math.floor((Date.now() - c.connectedAt) / 1000);
      state.textContent = Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
    };
    tick();
    callClock = setInterval(tick, 1000);
  }
  top.append(name, state);
  if (c.state === "connected" && c.theyPaused) {
    const paused = document.createElement("div");
    paused.className = "callPaused";
    setIconLabel(paused, "mic-off", nameOf(c.otherId) + "'s microphone is paused (their phone stopped it). It comes back when they return to Sunrise.");
    top.appendChild(paused);
  }
  box.insertBefore(top, box.firstChild);
  // The bar along the top: drag it to move the window; make it small
  if (!asBar) {
    const bar = document.createElement("div");
    bar.className = "callBar";
    bar.title = "Drag to move";
    bar.appendChild(iconElement("grip-horizontal"));
    const shrink = document.createElement("button");
    shrink.className = "callShrink";
    const small = callLayout.small;
    shrink.title = small ? "Make the call window bigger" : "Make the call window small";
    shrink.setAttribute("aria-label", shrink.title);
    shrink.appendChild(iconElement(small ? "maximize-2" : "minimize-2"));
    shrink.addEventListener("click", function () {
      callLayout.small = !callLayout.small;
      keepCallLayout();
      showCallBox();
    });
    bar.appendChild(shrink);
    startCallBoxDrag(bar, box, "move");
    box.insertBefore(bar, box.firstChild);
    // The corner: drag it to make the window bigger or smaller
    if (!small) {
      const corner = document.createElement("div");
      corner.className = "callResize";
      corner.title = "Drag to resize";
      startCallBoxDrag(corner, box, "size");
      box.appendChild(corner);
    }
  }

  // The other person's video (big) and yours (small). Their voice always
  // plays in its own (invisible) sound player, even in a video call:
  // phones pause videos when you leave Sunrise or lock the screen, but
  // they keep sound playing, so you still hear them
  if (c.remote) {
    if (c.video) {
      if (!remoteVideo) {
        remoteVideo = document.createElement("video");
        remoteVideo.className = "remote";
        remoteVideo.autoplay = true;
        remoteVideo.playsInline = true;
        remoteVideo.muted = true; // (the sound player has their voice)
        box.appendChild(remoteVideo);
      }
      if (remoteVideo.srcObject !== c.remote) remoteVideo.srcObject = c.remote;
    }
    if (!remoteAudio) {
      remoteAudio = document.createElement("audio");
      remoteAudio.autoplay = true;
      box.appendChild(remoteAudio);
    }
    if (remoteAudio.srcObject !== c.remote) remoteAudio.srcObject = c.remote;
  }
  if (c.video && c.local) {
    if (!localVideo) {
      localVideo = document.createElement("video");
      localVideo.className = "local";
      localVideo.autoplay = true;
      localVideo.muted = true; // (don't hear yourself)
      localVideo.playsInline = true;
      box.appendChild(localVideo);
    }
    if (localVideo.srcObject !== c.local) localVideo.srcObject = c.local;
    localVideo.style.visibility = c.cameraOff ? "hidden" : "";
  }

  // Buttons
  const buttons = document.createElement("div");
  buttons.className = "callButtons";
  const round = function (iconName, label, action, kind) {
    const button = document.createElement("button");
    button.className = "roundButton " + (kind || "");
    button.title = label;
    button.setAttribute("aria-label", label);
    button.appendChild(iconElement(iconName));
    button.addEventListener("click", action);
    buttons.appendChild(button);
    return button;
  };
  if (c.state === "incoming") {
    // Like a phone: big round buttons with their names underneath
    for (const [iconName, label, action, kind] of [
      ["phone-off", "Decline", declineCall, "hangUp"],
      [c.video ? "video" : "phone", "Accept", acceptCall, "answer"],
    ]) {
      const spot = document.createElement("div");
      spot.className = "callAction";
      const words = document.createElement("span");
      words.textContent = label;
      spot.append(round(iconName, label, action, kind), words);
      buttons.appendChild(spot);
    }
    top.querySelector(".callState").textContent = "Sunrise " + (c.video ? "video" : "voice") + " call…";
    // Mute their calls (from now on): this one stops ringing too
    const silence = document.createElement("button");
    silence.className = "callMute";
    silence.title = "Mute calls from " + nameOf(c.otherId);
    silence.setAttribute("aria-label", silence.title);
    silence.appendChild(iconElement("bell-off"));
    silence.addEventListener("click", function () {
      setCallsMuted(c.otherId, true);
      endCall(null, false, nameOf(c.otherId) + "'s calls are muted. Unmute them in your chat's ⋮ menu.");
    });
    buttons.insertBefore(silence, buttons.firstChild);
  } else {
    if (c.local) {
      round(c.micOff ? "mic-off" : "mic", c.micOff ? "Turn your microphone on" : "Mute your microphone", toggleCallMic, c.micOff ? "off" : "");
      if (c.video)
        round(c.cameraOff ? "video-off" : "video", c.cameraOff ? "Turn your camera on" : "Turn your camera off", toggleCallCamera, c.cameraOff ? "off" : "");
    }
    round("phone-off", "Hang up", function () {
      endCall("hangup", true);
    }, "hangUp");
  }
  box.appendChild(buttons);
}

// ----- Ringing sound (made here, so there's no sound file; sound.js plays it) -----
let ringtone = null;
function startRingtone(incoming) {
  stopRingtone();
  if (incoming && (inQuietHours() || quietForMe())) return; // (quiet hours, or Do not disturb: the call shows, without ringing. settings.js, presence.js)
  const player = sunriseAudio();
  if (!player) return; // (no sound: the window still shows)
  // (one volume knob for the whole ringtone, so stopping is instant)
  const knob = player.createGain();
  knob.connect(player.destination);
  const beep = function () {
    playSunriseNotes(incoming ? [[0, 880, 0.22, 0.12], [0.25, 660, 0.22, 0.12]] : [[0, 440, 0.8, 0.05]], knob);
  };
  beep();
  ringtone = { knob, timer: setInterval(beep, incoming ? 1500 : 3000) };
}
function stopRingtone() {
  if (!ringtone) return;
  clearInterval(ringtone.timer);
  try {
    ringtone.knob.disconnect();
  } catch (problem) {
    // (fine)
  }
  ringtone = null;
}

// ----- Moving, resizing and shrinking the call window -----
// (so it never has to cover what you're doing). Kept on this device
let callLayout = (function () {
  try {
    const saved = JSON.parse(localStorage.getItem("sunrise-call-window") || "{}");
    return {
      x: Number.isFinite(saved.x) ? saved.x : null, // (null = top right)
      y: Number.isFinite(saved.y) ? saved.y : null,
      w: Number.isFinite(saved.w) ? saved.w : null, // (null = the normal size)
      small: Boolean(saved.small),
    };
  } catch (problem) {
    return { x: null, y: null, w: null, small: false };
  }
})();
function keepCallLayout() {
  try {
    localStorage.setItem("sunrise-call-window", JSON.stringify(callLayout));
  } catch (problem) {
    // (no room: it just isn't remembered)
  }
}
// Put the window where you left it (always fully on the screen)
function placeCallBox(box) {
  if (!box.classList.contains("call") || box.classList.contains("barCall")) {
    box.style.left = box.style.top = box.style.width = "";
    return;
  }
  const small = box.classList.contains("small");
  box.style.width = !small && callLayout.w ? Math.max(240, Math.min(callLayout.w, window.innerWidth - 16)) + "px" : "";
  if (callLayout.x === null || callLayout.y === null) {
    box.style.left = box.style.top = "";
    return;
  }
  const w = box.offsetWidth || 300;
  const h = box.offsetHeight || 200;
  box.style.left = Math.max(8, Math.min(callLayout.x, window.innerWidth - w - 8)) + "px";
  box.style.top = Math.max(8, Math.min(callLayout.y, window.innerHeight - Math.min(h, 80) - 8)) + "px";
}
window.addEventListener("resize", function () {
  const box = document.getElementById("callBox");
  if (box && call) placeCallBox(box);
});
// Drag the bar (what = "move") or the corner (what = "size")
function startCallBoxDrag(handle, box, what) {
  handle.addEventListener("pointerdown", function (event) {
    if (event.button !== 0 || event.target.closest("button")) return;
    event.preventDefault();
    const start = box.getBoundingClientRect();
    const fromX = event.clientX;
    const fromY = event.clientY;
    box.classList.add("dragging");
    const move = function (e) {
      if (what === "move") {
        callLayout.x = start.left + e.clientX - fromX;
        callLayout.y = start.top + e.clientY - fromY;
      } else {
        callLayout.x = start.left;
        callLayout.y = start.top;
        callLayout.w = Math.max(240, Math.min(window.innerWidth - start.left - 8, start.width + e.clientX - fromX));
      }
      const now = document.getElementById("callBox");
      if (now) placeCallBox(now);
    };
    const done = function () {
      window.removeEventListener("pointermove", move, true);
      window.removeEventListener("pointerup", done, true);
      window.removeEventListener("pointercancel", done, true);
      const now = document.getElementById("callBox");
      if (now) now.classList.remove("dragging");
      keepCallLayout();
    };
    // (on the window: the call window is sometimes redrawn while you drag)
    window.addEventListener("pointermove", move, true);
    window.addEventListener("pointerup", done, true);
    window.addEventListener("pointercancel", done, true);
  });
}

// ----- Keeping a call going on the lock screen and home screen -----
// Phones like to pause a web page when the screen locks or you go to the
// home screen, which would cut your microphone (or your friend's voice).
// So during a call Sunrise:
//   - keeps the screen from turning off by itself (a "wake lock"),
//   - tells the phone a call is playing (the "media session": Android
//     shows it on the lock screen, with Hang up and Mute),
//   - and if the phone paused the microphone, camera or sound anyway, it
//     starts them again by itself when you come back.
let callWakeLock = null;
async function holdCallWakeLock() {
  try {
    if (!call || call.state !== "connected" || document.hidden || !navigator.wakeLock) return;
    if (callWakeLock && !callWakeLock.released) return;
    callWakeLock = await navigator.wakeLock.request("screen");
  } catch (problem) {
    callWakeLock = null; // (not allowed here, or low battery: never mind)
  }
}
function keepCallGoing(me) {
  holdCallWakeLock();
  // Every few seconds: if the phone stopped their voice playing, start it again
  clearInterval(me.soundCheck);
  me.soundCheck = setInterval(function () {
    if (call !== me) return clearInterval(me.soundCheck);
    const sound = document.querySelector("#callBox audio");
    if (sound && sound.paused) sound.play().catch(function () {});
  }, 3000);
  const session = navigator.mediaSession;
  if (!session) return;
  try {
    if (window.MediaMetadata)
      session.metadata = new MediaMetadata({
        title: (me.video ? "Video call" : "Voice call") + " with " + nameOf(me.otherId),
        artist: "Sunrise",
        artwork: [{ src: "icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      });
    session.playbackState = "playing";
  } catch (problem) {
    // (fine)
  }
  // The lock screen's buttons (each one only where the browser has it)
  const handlers = {
    hangup: () => call === me && endCall("hangup", true),
    togglemicrophone: () => call === me && toggleCallMic(),
    togglecamera: () => call === me && me.video && toggleCallCamera(),
    pause: () => {}, // (pausing a call isn't a thing: ignore it)
  };
  for (const [action, handler] of Object.entries(handlers)) {
    try {
      session.setActionHandler(action, handler);
    } catch (problem) {
      // (this browser doesn't have that button)
    }
  }
}
function stopKeepingCallGoing() {
  if (callWakeLock) callWakeLock.release().catch(function () {});
  callWakeLock = null;
  const session = navigator.mediaSession;
  if (!session) return;
  try {
    session.playbackState = "none";
    session.metadata = null;
    for (const action of ["hangup", "togglemicrophone", "togglecamera", "pause"]) {
      try {
        session.setActionHandler(action, null);
      } catch (problem) {
        // (fine)
      }
    }
  } catch (problem) {
    // (fine)
  }
}
// Back from the lock screen or home screen: start again anything the
// phone paused (your microphone or camera, their sound or video)
async function wakeCallUp() {
  const me = call;
  if (!me || me.state !== "connected" || !me.pc || !me.local) return;
  holdCallWakeLock();
  for (const media of document.querySelectorAll("#callBox video, #callBox audio")) {
    if (media.paused) media.play().catch(function () {});
  }
  for (const track of me.local.getTracks()) {
    if (track.readyState !== "ended") continue;
    try {
      const fresh = await navigator.mediaDevices.getUserMedia(
        track.kind === "audio"
          ? { audio: { echoCancellation: true, noiseSuppression: true } }
          : { video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "user" } },
      );
      const newTrack = fresh.getTracks()[0];
      if (call !== me) {
        newTrack.stop();
        return;
      }
      newTrack.enabled = track.kind === "audio" ? !me.micOff : !me.cameraOff;
      // (the sender still holds the stopped track: swap the new one in)
      const sender = me.pc.getSenders().find((x) => x.track === track) || me.pc.getSenders().find((x) => x.track && x.track.kind === track.kind);
      if (sender) await sender.replaceTrack(newTrack);
      me.local.removeTrack(track);
      me.local.addTrack(newTrack);
    } catch (problem) {
      // (not allowed right now: try again next time you come back)
    }
  }
  showCallBox();
}
document.addEventListener("visibilitychange", function () {
  if (!document.hidden) wakeCallUp();
});
