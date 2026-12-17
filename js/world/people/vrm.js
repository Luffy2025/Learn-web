// Sunrise World: people made in VRoid Studio (VRM files: docs/VROID.md)
//
// A VRM is a glTF with a person in it: their toon look (MToon: soft bands of
// light and shade, outlines), hair and skirts that swing as they move, faces
// that blink. three-vrm (js/vendor/three/three-vrm.module.js, MIT) loads it.
// They use the same moves as everyone (the KayKit people's moves.glb): each
// move is turned into the VRM's bones here, once for each file.
//   const vrm = await loadVrm(url)              → a fresh VRM (its own copy)
//   const clips = movesFor(url, vrm, moves)     → the moves, for this VRM
//   tick(vrm, dt)                               → each frame (sway, blink)

import { THREE } from "../render/engine3d.js";
import { GLTFLoader } from "../../vendor/three/GLTFLoader.js";
import { VRMLoaderPlugin, VRMUtils } from "../../vendor/three/three-vrm.module.js";

// The file, downloaded once; each person made from it is read from it afresh
// (a VRM can't be copied like a plain model: its hair, face and bones go together)
const files = {};
export async function loadVrm(url) {
  files[url] =
    files[url] ||
    fetch(url).then(function (r) {
      if (!r.ok) throw new Error("Couldn't load " + url + " (" + r.status + ")");
      return r.arrayBuffer();
    });
  const data = await files[url];
  const loader = new GLTFLoader();
  loader.register((parser) => new VRMLoaderPlugin(parser));
  const gltf = await loader.parseAsync(data.slice(0), url.replace(/[^/]*$/, ""));
  const vrm = gltf.userData.vrm;
  if (!vrm) throw new Error("Not a VRM: " + url);
  VRMUtils.removeUnnecessaryVertices(gltf.scene);
  VRMUtils.combineSkeletons(gltf.scene);
  if (vrm.meta && vrm.meta.metaVersion === "0") VRMUtils.rotateVRM0(vrm); // (older VRMs face the other way)
  vrm.scene.traverse(function (o) {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.frustumCulled = false; // (the moves take parts outside the resting shape)
  });
  vrm.blink = { wait: 2 + Math.random() * 3, t: -1 };
  return vrm;
}

// The KayKit people's bones (as three.js names them: the dots dropped) → a VRM's
const bones = {
  hips: "hips",
  spine: "spine",
  chest: "chest",
  head: "head",
  upperarml: "leftUpperArm",
  lowerarml: "leftLowerArm",
  wristl: "leftHand",
  upperarmr: "rightUpperArm",
  lowerarmr: "rightLowerArm",
  wristr: "rightHand",
  upperlegl: "leftUpperLeg",
  lowerlegl: "leftLowerLeg",
  footl: "leftFoot",
  toesl: "leftToes",
  upperlegr: "rightUpperLeg",
  lowerlegr: "rightLowerLeg",
  footr: "rightFoot",
  toesr: "rightToes",
};

// Each move, for this VRM: a bone's turn is moved from the KayKit skeleton's
// resting pose to the VRM's ("normalized" bones: all resting square to the
// world), and the hips' height scaled to the VRM's (three-vrm's own way,
// examples/humanoidAnimation). Done once for each file.
const madeFor = {};
export function movesFor(url, vrm, moves) {
  if (madeFor[url]) return madeFor[url];
  const src = moves.scene;
  src.updateMatrixWorld(true);
  const old = vrm.meta && vrm.meta.metaVersion === "0";
  const hips = src.getObjectByName("hips");
  const srcHipsY = hips.getWorldPosition(new THREE.Vector3()).y;
  const vrmHipsY = vrm.humanoid.normalizedRestPose.hips.position[1];
  const scale = vrmHipsY / srcHipsY;
  const restInverse = new THREE.Quaternion();
  const parentRest = new THREE.Quaternion();
  const q = new THREE.Quaternion();
  const v = new THREE.Vector3();
  const clips = {};
  for (const clip of moves.animations) {
    const tracks = [];
    for (const track of clip.tracks) {
      const [nodeName, property] = track.name.split(".");
      const target = bones[nodeName];
      const node = target && vrm.humanoid.getNormalizedBoneNode(target);
      const from = src.getObjectByName(nodeName);
      if (!node || !from) continue;
      from.getWorldQuaternion(restInverse).invert();
      from.parent.getWorldQuaternion(parentRest);
      if (property === "quaternion") {
        const values = track.values.slice();
        for (let i = 0; i < values.length; i += 4) {
          q.fromArray(values, i).premultiply(parentRest).multiply(restInverse);
          q.toArray(values, i);
          if (old) (values[i] = -values[i]), (values[i + 2] = -values[i + 2]);
        }
        tracks.push(new THREE.QuaternionKeyframeTrack(node.name + ".quaternion", track.times, values));
      } else if (property === "position" && target === "hips") {
        // (where the hips go: the KayKit parent's space turned into the world's, scaled to this VRM)
        const values = track.values.slice();
        const parent = from.parent.matrixWorld;
        for (let i = 0; i < values.length; i += 3) {
          v.fromArray(values, i).applyMatrix4(parent).multiplyScalar(scale);
          if (old) (v.x = -v.x), (v.z = -v.z);
          v.toArray(values, i);
        }
        tracks.push(new THREE.VectorKeyframeTrack(node.name + ".position", track.times, values));
      }
    }
    clips[clip.name] = new THREE.AnimationClip(clip.name, clip.duration, tracks);
  }
  madeFor[url] = clips;
  return clips;
}

// Each frame: the bones follow the moves, hair and skirts swing, and now and
// then a blink (if the face has one)
export function tick(vrm, dt) {
  const b = vrm.blink;
  const faces = vrm.expressionManager;
  if (b && faces) {
    if (b.t < 0) {
      b.wait -= dt;
      if (b.wait <= 0) b.t = 0;
    } else {
      b.t += dt;
      const k = b.t / 0.16; // (a blink: 0.16 seconds)
      faces.setValue("blink", k < 0.5 ? k * 2 : Math.max(0, 2 - k * 2));
      if (k >= 1) (b.t = -1), (b.wait = 2 + Math.random() * 4);
    }
  }
  vrm.update(dt);
}

// When someone goes (a different look, leaving World): free what they used
export function throwAway(vrm) {
  VRMUtils.deepDispose(vrm.scene);
}

