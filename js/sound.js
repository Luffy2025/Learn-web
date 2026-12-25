// Sunrise's sounds (the message ding, the call ringtone): one sound player
// for all of them.
//
// iPhones and iPads (and some other browsers) only let a web page make
// sound after you've tapped it, and a new sound player made later stays
// silent. So Sunrise makes one player, switches it on the first time you
// tap or press a key anywhere, and keeps using it. (The iPhone's silent
// switch still silences it, like any app's sounds.)

let sunriseSoundPlayer = null;

// The sound player (or null if this browser can't make sounds)
function sunriseAudio() {
  const Player = window.AudioContext || window.webkitAudioContext;
  if (!Player) return null;
  try {
    if (!sunriseSoundPlayer || sunriseSoundPlayer.state === "closed") sunriseSoundPlayer = new Player();
    if (sunriseSoundPlayer.state !== "running") sunriseSoundPlayer.resume().catch(function () {});
  } catch (problem) {
    return null;
  }
  return sunriseSoundPlayer;
}

// Voice messages and videos have their own players. On iPhones, when one
// plays, the sound player is switched off, and switching it back on takes
// the speaker from the voice message: it played silently the first time.
// So a tap on a voice message or video, or any tap while one is playing,
// leaves the sound player alone (the next tap after it switches it back on).
function sunriseMediaPlaying() {
  for (const media of document.querySelectorAll("audio, video")) {
    if (!media.paused && !media.ended && !media.muted) return true;
  }
  return false;
}
function tapOnMedia(event) {
  const target = event && event.target;
  return !!(target && target.closest && target.closest("audio, video"));
}

// The first tap or key press: switch the player on (with a silent blip,
// which is what iPhones need to count it as switched on)
function unlockSunriseAudio(event) {
  if (sunriseSoundPlayer && sunriseSoundPlayer.state === "running") return; // (already on)
  if (tapOnMedia(event) || sunriseMediaPlaying()) return; // (see above)
  const player = sunriseAudio();
  if (!player) return;
  try {
    const blip = player.createBuffer(1, 1, 22050);
    const source = player.createBufferSource();
    source.buffer = blip;
    source.connect(player.destination);
    source.start(0);
  } catch (problem) {
    // (fine)
  }
}
// (every tap, not just the first: iPhones switch it off again whenever
// Sunrise goes to the background or the screen locks)
for (const type of ["pointerdown", "touchend", "keydown"]) document.addEventListener(type, unlockSunriseAudio, true);
// Phones pause the player when Sunrise goes in the background: back on
document.addEventListener("visibilitychange", function () {
  if (!document.hidden && sunriseSoundPlayer && sunriseSoundPlayer.state !== "running" && !sunriseMediaPlaying()) sunriseSoundPlayer.resume().catch(function () {});
});

// Play some notes: [[start (seconds from now), pitch, how long, loudness], …]
// into "out" (a volume knob to stop them early), or straight to the speakers
function playSunriseNotes(notes, out) {
  const player = sunriseAudio();
  if (!player) return;
  try {
    const now = player.currentTime;
    for (const [start, pitch, length, loud] of notes) {
      const tone = player.createOscillator();
      const volume = player.createGain();
      tone.type = "sine";
      tone.frequency.value = pitch;
      volume.gain.setValueAtTime(0.0001, now + start);
      volume.gain.exponentialRampToValueAtTime(loud, now + start + 0.02);
      volume.gain.exponentialRampToValueAtTime(0.0001, now + start + length);
      tone.connect(volume).connect(out || player.destination);
      tone.start(now + start);
      tone.stop(now + start + length + 0.05);
    }
  } catch (problem) {
    // (no sound: everything else still works)
  }
}
