// Voice and video calls, with a friend, from your 1-to-1 chat.
//
// How it works: the two browsers talk straight to each other (WebRTC).
// To find each other, they swap a few short notes through the server
// ("ring", "answer", "ice" = ways to reach me, "hangup"...). The call
// itself never goes through the server and isn't recorded or kept.
// Some networks (some schools and offices) block direct connections:
// then the call can't connect, and Sunrise says so.

const callServers = [{ urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] }];
const callRingTime = 45000; // stop ringing after 45 seconds

let call = null; // the call now: { id, chatId, otherId, video, role, state, pc, local, pendingIce, ... }
let stopCallListen = null;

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
        stopRingtone();
        showCallBox();
      }
    } else if (state === "failed") {
      endCall("hangup", true, "The call couldn't connect. (Some networks, like some schools, block calls.)");
    } else if (state === "disconnected") {
      // Often it comes back by itself: wait a little
      clearTimeout(me.lostTimer);
      me.lostTimer = setTimeout(function () {
        if (call === me && pc.connectionState !== "connected") endCall("hangup", true, "The call was lost.");
      }, 10000);
    }
  };
}

// ----- Notes from the other person -----
async function onCallSignal(note) {
  if (!note || !currentUser || note.receiver !== currentUser.id) return;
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
  box.className = "call " + c.state + (c.video ? " video" : " voice");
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
  box.insertBefore(top, box.firstChild);

  // The other person's video (big) and yours (small); or their voice
  if (c.remote) {
    if (c.video) {
      if (!remoteVideo) {
        remoteVideo = document.createElement("video");
        remoteVideo.className = "remote";
        remoteVideo.autoplay = true;
        remoteVideo.playsInline = true;
        box.appendChild(remoteVideo);
      }
      if (remoteVideo.srcObject !== c.remote) remoteVideo.srcObject = c.remote;
    } else {
      if (!remoteAudio) {
        remoteAudio = document.createElement("audio");
        remoteAudio.autoplay = true;
        box.appendChild(remoteAudio);
      }
      if (remoteAudio.srcObject !== c.remote) remoteAudio.srcObject = c.remote;
    }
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
    round("phone-off", "Decline", declineCall, "hangUp");
    round(c.video ? "video" : "phone", "Answer", acceptCall, "answer");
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

// ----- Ringing sound (made here, so there's no sound file) -----
let ringtone = null;
function startRingtone(incoming) {
  stopRingtone();
  try {
    const sound = new (window.AudioContext || window.webkitAudioContext)();
    const beep = function () {
      const now = sound.currentTime;
      for (const [start, pitch] of incoming ? [[0, 880], [0.25, 660]] : [[0, 440]]) {
        const tone = sound.createOscillator();
        const volume = sound.createGain();
        tone.frequency.value = pitch;
        volume.gain.setValueAtTime(0.0001, now + start);
        volume.gain.exponentialRampToValueAtTime(incoming ? 0.12 : 0.05, now + start + 0.03);
        volume.gain.exponentialRampToValueAtTime(0.0001, now + start + (incoming ? 0.22 : 0.8));
        tone.connect(volume).connect(sound.destination);
        tone.start(now + start);
        tone.stop(now + start + 0.9);
      }
    };
    beep();
    ringtone = { sound, timer: setInterval(beep, incoming ? 1500 : 3000) };
  } catch (problem) {
    ringtone = null; // (no sound: the window still shows)
  }
}
function stopRingtone() {
  if (!ringtone) return;
  clearInterval(ringtone.timer);
  ringtone.sound.close().catch(function () {});
  ringtone = null;
}
