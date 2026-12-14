// Voice effects for voice messages: Robot, Chipmunk or Giant.
// While you record, the effect button (next to the bin) changes it. When
// you send, Sunrise plays your recording through the effect, without a
// sound, and records that instead (so it takes as long as the message).

const voiceEffects = [
  ["normal", "No effect", "mic"],
  ["robot", "Robot", "zap"],
  ["chipmunk", "Chipmunk", "arrow-up"],
  ["giant", "Giant", "arrow-down"],
];
let voiceEffectNow = "normal";

function nextVoiceEffect() {
  const i = voiceEffects.findIndex((e) => e[0] === voiceEffectNow);
  voiceEffectNow = voiceEffects[(i + 1) % voiceEffects.length][0];
  showVoiceEffect();
}
function showVoiceEffect() {
  const b = document.getElementById("voiceEffect");
  if (!b) return;
  const [, name, iconName] = voiceEffects.find((e) => e[0] === voiceEffectNow);
  setIconLabel(b, iconName, name);
  b.title = "Voice effect: " + name + " (press for the next one)";
  b.classList.toggle("on", voiceEffectNow !== "normal");
}

// The recording, through the effect: a new file (or the same one, if it can't)
async function applyVoiceEffect(file, effect) {
  if (effect === "normal" || typeof AudioContext === "undefined" || typeof MediaRecorder === "undefined") return file;
  const ctx = new AudioContext();
  try {
    await ctx.resume();
    const buffer = await ctx.decodeAudioData(await file.arrayBuffer());
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    let last = source;
    if (effect === "chipmunk") source.playbackRate.value = 1.55; // (higher and faster)
    if (effect === "giant") source.playbackRate.value = 0.7; // (lower and slower)
    if (effect === "robot") {
      // A buzzy, wobbly voice: the sound turned up and down 50 times a second
      const wobble = ctx.createGain();
      wobble.gain.value = 0;
      const beat = ctx.createOscillator();
      beat.frequency.value = 50;
      beat.connect(wobble.gain);
      beat.start();
      source.connect(wobble);
      last = wobble;
    }
    const out = ctx.createMediaStreamDestination();
    last.connect(out);
    const type = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"].find((t) => MediaRecorder.isTypeSupported(t)) || "";
    const recorder = new MediaRecorder(out.stream, type ? { mimeType: type, audioBitsPerSecond: 48000 } : {});
    const chunks = [];
    recorder.ondataavailable = (event) => event.data.size && chunks.push(event.data);
    const done = new Promise((resolve) => (recorder.onstop = resolve));
    recorder.start(250);
    source.start();
    await new Promise((resolve) => (source.onended = resolve));
    recorder.stop();
    await done;
    const kind = (recorder.mimeType || "audio/webm").split(";")[0];
    return chunks.length ? new File(chunks, "voice." + (audioEndings[kind] || "webm"), { type: kind }) : file;
  } catch (problem) {
    return file; // (it can't: send it as it was)
  } finally {
    ctx.close();
  }
}
