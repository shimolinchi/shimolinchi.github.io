import { walls } from "./lab/layout.json";
import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { DisplayedShot } from "./lab/resources";
import { useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import * as THREE from "three";
import { forward, planFlight, pose, sample, type Flight } from "./cameraMotion";
import { CAMERA_BOUNDS as ROOM, SHOTS } from "./shots";
import { GUIDED_FOCUSES, navigationFocus, projectAt, useStore } from "./store";

const WHEEL_COOLDOWN = 650;
const PAN_AREA = new THREE.Box3(
  new THREE.Vector3(walls.left + .4, .5, walls.front + .46),
  new THREE.Vector3(walls.right - .42, 3.75, walls.back - .52),
);

// A long line of sight can pass through a side wall during a turn. Shorten
// the orbit radius on takeover so the camera stays in place.
function takeOver(orbit: OrbitControlsImpl, eye: THREE.Vector3, target: THREE.Vector3) {
  orbit.target.copy(target);
  if (!PAN_AREA.containsPoint(target)) {
    const ray = new THREE.Ray(target, eye.clone().sub(target).normalize());
    const entry = ray.intersectBox(PAN_AREA, new THREE.Vector3());
    if (entry && entry.distanceTo(target) + .75 < eye.distanceTo(target)) orbit.target.copy(entry);
  }
  orbit.update();
}

export default function CameraRig() {
  const displayed = useContext(DisplayedShot);
  const controls = useRef<OrbitControlsImpl>(null);
  const { camera, gl, invalidate } = useThree();
  const viewMode = displayed === "free" ? "free" : "guided";
  const focus = useStore((state) => displayed === "free" ? state.focus : displayed);
  const currentLookAt = useRef(SHOTS[focus].target.clone());
  const verticalShift = useRef(0);
  // The camera is composed for the clear area. Overscan fills the rest of
  // the canvas, so opening the rail never reveals a flat strip at its edges.
  const frameSize = useRef({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const stage = gl.domElement.closest<HTMLElement>(".stage");
    if (!stage) return;
    const measure = () => {
      frameSize.current = { width: stage.clientWidth, height: stage.clientHeight };
      invalidate();
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [gl, invalidate]);
  const flight = useRef<Flight | null>(null);
  const initialized = useRef(false);
  const firstFrame = useRef(false);
  const [reduceMotion] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)"));
  const [output] = useState(() => pose(SHOTS[focus].pos, SHOTS[focus].target, { fov: 40, shift: 0 }));

  useLayoutEffect(() => {
    if (viewMode === "free") {
      flight.current = null;
      const orbit = controls.current;
      if (orbit) takeOver(orbit, camera.position, currentLookAt.current);
    } else if (initialized.current && !reduceMotion.matches) {
      const from = pose(camera.position, currentLookAt.current, {
        fov: (camera as THREE.PerspectiveCamera).fov,
        shift: verticalShift.current,
      });
      const shot = SHOTS[focus];
      firstFrame.current = !flight.current;
      const settled = from.eye.distanceToSquared(shot.pos) < 1e-8 && currentLookAt.current.distanceToSquared(shot.target) < 1e-8;
      flight.current = settled ? null : planFlight(from, shot, flight.current);
    } else {
      flight.current = null;
    }
    invalidate();
  }, [camera, focus, invalidate, viewMode, reduceMotion]);

  useEffect(() => {
    const canvas = gl.domElement.closest<HTMLElement>(".stage") ?? gl.domElement;
    let lastWheel = -Infinity;
    let lastPixelEvent = -Infinity;
    let gesture = 0;
    let consumed = false;
    const onWheel = (event: WheelEvent) => {
      const state = useStore.getState();
      if (state.viewMode !== "guided" || event.ctrlKey) return;
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      event.preventDefault();
      const now = performance.now();
      // A trackpad's momentum tail may outlast a whole close-up.
      if (event.deltaMode === WheelEvent.DOM_DELTA_PIXEL) {
        if (now - lastPixelEvent > 140 || gesture * event.deltaY < 0) {
          gesture = 0;
          consumed = false;
        }
        lastPixelEvent = now;
        gesture += event.deltaY;
        if (consumed || Math.abs(gesture) < 12) return;
        consumed = true;
      }
      if (!event.deltaY || now - lastWheel < WHEEL_COOLDOWN) return;
      const next = GUIDED_FOCUSES[GUIDED_FOCUSES.indexOf(navigationFocus(state.focus)) + Math.sign(event.deltaY)];
      if (next) {
        lastWheel = now;
        state.select(next);
      }
    };
    canvas.addEventListener("wheel", onWheel, { passive: false });
    return () => canvas.removeEventListener("wheel", onWheel);
  }, [gl]);

  useFrame(({ size: canvas }, delta) => {
    const size = frameSize.current;
    if (!size.width || !size.height) return;
    const orbit = controls.current;
    const perspective = camera as THREE.PerspectiveCamera;
    // Fit the desk to the available canvas, including portrait and split views.
    const aspect = size.width / size.height;
    const wide = focus === "overview" || focus === "rear";
    // Short screens have very little space between the top controls and dock.
    // Keep the whole instrument visible and center it in the usable area.
    const project = projectAt(focus);
    const top = project ? Math.max(0, 76 - size.height * .115) : 0;
    const bottom = project && size.height >= window.innerHeight - 1
      ? Math.max(0, (size.height <= 590 ? 82 : 111) - size.height * .14) : 0;
    const usable = Math.max(.6, 1 - (top + bottom) / size.height);
    // Keep a tall, collapsed phone view from opening up onto the floor and ceiling.
    const framing = focus === "overview" ? Math.max(aspect, Math.min(.64, aspect * 1.24)) : aspect;
    const fov = wide ? 2 * THREE.MathUtils.radToDeg(Math.atan((focus === "rear" ? .995 : .845) / Math.min(framing, 1.36)))
      : 2 * THREE.MathUtils.radToDeg(Math.atan(Math.max(Math.tan(Math.PI / 8) / usable, (project ? .414 : .345) / aspect)));
    // Leave the right-hand camera gantry clear of the controls on short phone previews.
    const shift = focus === "overview" ? Math.min(0, size.height * .25 - 70) : (bottom - top) * .5;
    initialized.current = true;

    if (viewMode === "guided") {
      const move = flight.current;
      if (move && !reduceMotion.matches) {
        // The demand loop's first delta includes time spent at rest.
        if (!firstFrame.current) move.elapsed += Math.min(delta, .064);
        firstFrame.current = false;
        move.end.fov = fov;
        move.end.shift = shift;
        if (move.elapsed < move.duration) {
          const frame = sample(move, move.elapsed, output);
          ROOM.clampPoint(frame.eye, camera.position);
          forward(currentLookAt.current, frame.yaw, frame.pitch)
            .multiplyScalar(frame.range).add(camera.position);
          perspective.fov = frame.fov;
          verticalShift.current = frame.shift;
          gl.domElement.removeAttribute("data-room");
          invalidate();
        } else flight.current = null;
      } else flight.current = null;

      if (!flight.current) {
        // Enable the room shortcuts only after reaching the exact pose.
        camera.position.copy(SHOTS[focus].pos);
        currentLookAt.current.copy(SHOTS[focus].target);
        perspective.fov = fov;
        verticalShift.current = shift;
        if (wide) gl.domElement.dataset.room = focus;
        else gl.domElement.removeAttribute("data-room");
      }
      perspective.setViewOffset(size.width, size.height, 0, verticalShift.current, canvas.width, canvas.height);
      camera.lookAt(currentLookAt.current);
      return;
    }

    perspective.setViewOffset(size.width, size.height, 0, verticalShift.current, canvas.width, canvas.height);
    gl.domElement.removeAttribute("data-room");
    if (!orbit) return;

    // Constrain the pivot and the eye independently. OrbitControls runs before
    // this frame, so the wall limit also applies during inertial rotation.
    if (!PAN_AREA.containsPoint(orbit.target)) {
      const previousTarget = orbit.target.clone();
      PAN_AREA.clampPoint(orbit.target, orbit.target);
      camera.position.add(orbit.target).sub(previousTarget);
    }
    orbit.minDistance = Math.min(.75, orbit.target.z - ROOM.min.z, ROOM.max.z - orbit.target.z);
    // Keep the orbit in the aisle when examining the back of the tool bench.
    // Otherwise a half turn can put the eye inside the cabinets by the window.
    if (orbit.target.z > walls.front + 2.3 && camera.position.z < walls.front + 1.56 && camera.position.y < 1.76) {
      camera.position.z = walls.front + 1.56;
      camera.lookAt(orbit.target);
    }
    if (camera.position.z > walls.back - 1.18 && camera.position.x < -2 && camera.position.y < 2.1) {
      camera.position.z = walls.back - 1.18;
      camera.lookAt(orbit.target);
    }
    if (!ROOM.containsPoint(camera.position)) {
      ROOM.clampPoint(camera.position, camera.position);
      camera.lookAt(orbit.target);
    }
    currentLookAt.current.copy(orbit.target);
  }, -0.5);

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enabled={viewMode === "free"}
      enableDamping
      dampingFactor={0.08}
      enablePan
      enableRotate
      enableZoom
      minDistance={0.75}
      maxDistance={10}
      minPolarAngle={0.12}
      maxPolarAngle={Math.PI / 2.02}
      zoomSpeed={1.1}
      rotateSpeed={0.75}
      panSpeed={0.8}
      screenSpacePanning
      mouseButtons={{
        LEFT: THREE.MOUSE.PAN,
        MIDDLE: THREE.MOUSE.ROTATE,
        RIGHT: THREE.MOUSE.PAN,
      }}
    />
  );
}
