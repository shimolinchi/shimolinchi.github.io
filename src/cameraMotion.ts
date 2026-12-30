import { MathUtils, Vector3 } from "three";
import type { CamShot } from "./shots";

const { clamp, lerp, smoothstep } = MathUtils;
const TAU = 2 * Math.PI;
const wrap = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

export interface Framing {
  fov: number;
  shift: number;
}

// Retain the real eye and heading on interruption, including the distance
// needed by OrbitControls when the user takes over mid-flight.
interface Pose extends Framing {
  eye: Vector3;
  yaw: number;
  pitch: number;
  range: number;
}

export function pose(eye: Vector3, target: Vector3, framing: Framing): Pose {
  const offset = target.clone().sub(eye);
  return {
    eye: eye.clone(),
    yaw: Math.atan2(offset.x, offset.z),
    pitch: Math.atan2(offset.y, Math.hypot(offset.x, offset.z)),
    range: offset.length(),
    ...framing,
  };
}

export function forward(out: Vector3, yaw: number, pitch: number) {
  const flat = Math.cos(pitch);
  return out.set(flat * Math.sin(yaw), Math.sin(pitch), flat * Math.cos(yaw));
}

export interface Flight {
  start: Pose;
  end: Pose;
  pivot: Vector3;
  target: Vector3;
  orbit: number;
  lift: number;
  velocity?: Pose;
  duration: number;
  elapsed: number;
}

// A very short continuation of the last velocity avoids a hard stop on
// repeated clicks. Sample only on retargeting, never on the idle frame.
function incomingVelocity(move: Flight) {
  const dt = Math.min(0.002, move.elapsed);
  if (dt <= 0) return move.velocity;
  const a = sample(move, move.elapsed - dt, { ...move.start, eye: new Vector3() });
  const b = sample(move, move.elapsed, { ...move.start, eye: new Vector3() });
  return {
    eye: b.eye.sub(a.eye).multiplyScalar(1 / dt),
    yaw: (b.yaw - a.yaw) / dt,
    pitch: (b.pitch - a.pitch) / dt,
    range: (b.range - a.range) / dt,
    fov: (b.fov - a.fov) / dt,
    shift: (b.shift - a.shift) / dt,
  };
}

export function planFlight(current: Pose, shot: CamShot, previous: Flight | null): Flight {
  const start = { ...current, eye: current.eye.clone() };
  const end = pose(shot.pos, shot.target, { fov: start.fov, shift: start.shift });
  const pivot = forward(new Vector3(), start.yaw, start.pitch).multiplyScalar(start.range).add(start.eye);
  const distance = start.eye.distanceTo(end.eye);
  const subjectDistance = pivot.distanceTo(shot.target);
  const velocity = previous ? incomingVelocity(previous) : undefined;
  let turn = wrap(end.yaw - start.yaw);

  // Nearly opposite views of the desk share the left aisle. When a turn is
  // already underway, favour continuing it over reversing 180 degrees.
  if (Math.abs(turn) > Math.PI - 0.16) {
    const preferred = velocity && Math.abs(velocity.yaw) > 0.4
      ? velocity.yaw
      : (subjectDistance < 2 ? end.eye.z - start.eye.z : turn);
    if (preferred * turn < 0) turn -= Math.sign(turn) * TAU;
  }
  end.yaw = start.yaw + turn;

  const angle = Math.hypot(turn, end.pitch - start.pitch);
  // Orbit a shared subject. For different stations move across the aisle
  // while turning, keeping the view level instead of dipping into the floor.
  const orbit = 1 - smoothstep(subjectDistance, 1.8, 4.2);
  const clearance = Math.max(smoothstep(angle, 0.2, 1.6), (1 - orbit) * smoothstep(distance, 1.8, 4));
  const lift = Math.min(0.63, distance * 0.16) * clearance;
  const duration = clamp(0.43 + distance * 0.07 + angle * 0.26, 0.48, 1.58);
  return { start, end, pivot, target: shot.target, orbit, lift, duration, velocity, elapsed: 0 };
}

export function sample(move: Flight, elapsed: number, out: Pose) {
  const { start, end, orbit, velocity } = move;
  const t = clamp(elapsed / move.duration, 0, 1);
  // Smooth at both ends, with a slightly longer braking phase.
  const p = t * t * (3 - 2 * t) + 0.65 * t * t * (1 - t) * (1 - t);
  const arc = 4 * p * (1 - p);
  const lift = move.lift * arc;
  out.yaw = lerp(start.yaw, end.yaw, p);
  out.pitch = lerp(start.pitch, end.pitch, p);
  out.fov = lerp(start.fov, end.fov, p);
  out.shift = lerp(start.shift, end.shift, p);

  // A dolly changes magnification at a steady relative rate. A wide turn
  // takes a tighter orbit so the camera stays in the aisle.
  const zoom = start.range * (end.range / start.range) ** p;
  const radius = lerp(zoom, 1 / lerp(1 / start.range, 1 / end.range, p),
    smoothstep(Math.abs(end.yaw - start.yaw), 0.7, 2.6));
  out.range = lerp(lerp(start.range, end.range, p), radius, orbit);
  out.eye.lerpVectors(start.eye, end.eye, p);
  if (orbit > 0) {
    const flat = radius * Math.cos(out.pitch);
    const x = lerp(move.pivot.x, move.target.x, p) - flat * Math.sin(out.yaw);
    const y = lerp(move.pivot.y, move.target.y, p) - radius * Math.sin(out.pitch);
    const z = lerp(move.pivot.z, move.target.z, p) - flat * Math.cos(out.yaw);
    out.eye.set(lerp(out.eye.x, x, orbit), lerp(out.eye.y, y, orbit), lerp(out.eye.z, z, orbit));
  }
  out.eye.y += lift;
  out.pitch -= orbit * Math.atan2(lift, radius);
  if (velocity && elapsed < 0.28) {
    const carry = elapsed * (1 - elapsed / 0.28) ** 3;
    out.eye.addScaledVector(velocity.eye, carry);
    out.yaw += velocity.yaw * carry;
    out.pitch += velocity.pitch * carry;
    out.range += velocity.range * carry;
    out.fov += velocity.fov * carry;
    out.shift += velocity.shift * carry;
  }
  return out;
}
