import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { DisplayedShot } from "./lab/resources";
import { useContext, useEffect, useLayoutEffect, useRef } from "react";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import * as THREE from "three";
import { SHOTS } from "./shots";
import { GUIDED_FOCUSES, navigationFocus, projectAt, useStore, type Destination } from "./store";

const CAMERA_EASING = 7;
const PERSON_COMPUTER_DURATION = 1.55;
const MODEL_SWAP_PROGRESS = 0.48;
const WHEEL_COOLDOWN = 650;
const ROOM = new THREE.Box3(new THREE.Vector3(-6.78, .2, -4.31), new THREE.Vector3(5.04, 6.6, 7.38));
const PAN_AREA = new THREE.Box3(new THREE.Vector3(-5.8, .5, -4.06), new THREE.Vector3(4.28, 3.75, 7.1));

const PERSON_POSITION = SHOTS.person.pos.clone();
const COMPUTER_POSITION = SHOTS.computer.pos.clone();
const PERSON_TARGET = SHOTS.person.target.clone();
const COMPUTER_TARGET = SHOTS.computer.target.clone();

const POSITION_PATH = new THREE.CatmullRomCurve3(
  [
    PERSON_POSITION,
    new THREE.Vector3(-1.85, 2.82, -2.45),
    new THREE.Vector3(-2.25, 2.82, 1.35),
    new THREE.Vector3(-1.1, 2.42, 1.8),
    COMPUTER_POSITION,
  ],
  false,
  "centripetal",
);

const TARGET_PATH = new THREE.CatmullRomCurve3(
  [
    PERSON_TARGET,
    new THREE.Vector3(-0.45, 1.88, -0.55),
    new THREE.Vector3(-0.3, 1.78, -0.9),
    COMPUTER_TARGET,
  ],
  false,
  "centripetal",
);

export default function CameraRig() {
  const displayed = useContext(DisplayedShot);
  const controls = useRef<OrbitControlsImpl>(null);
  const { camera, gl, invalidate } = useThree();
  const viewMode = displayed === "free" ? "free" : "guided";
  const focus = useStore((state) => displayed === "free" ? state.focus : displayed);
  const setTransitionStage = useStore((state) => state.setGuidedTransitionStage);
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
  const flight = useRef<{
    from: THREE.Vector3; target: THREE.Vector3; height: number; elapsed: number; duration: number;
    leavingScreen: boolean;
    turn: number;
  } | null>(null);
  const previous = useRef<Destination>(focus);
  const path = useRef({ direction: 0, elapsed: 0, swapped: false });
  const reduceMotion = useRef(window.matchMedia("(prefers-reduced-motion: reduce)"));

  useLayoutEffect(() => {
    const orbit = controls.current;
    if (viewMode === "free" && orbit) {
      orbit.target.copy(currentLookAt.current);
      orbit.update();
    }

    // Only start the fixed arc at its endpoints. Interrupted shots ease from
    // the actual camera position, even when navigating in rapid succession.
    let direction = 0;
    if (viewMode === "guided" && !reduceMotion.current.matches) {
      if (focus === "computer" && camera.position.distanceTo(PERSON_POSITION) < 0.01) direction = 1;
      if (focus === "person" && camera.position.distanceTo(COMPUTER_POSITION) < 0.01) direction = -1;
    }
    // Lift the camera over the screen and chair when crossing between benches.
    // Each interruption starts at the current pose, never the previous preset.
    flight.current = null;
    if (viewMode === "guided" && !direction && !reduceMotion.current.matches) {
      const distance = camera.position.distanceTo(SHOTS[focus].pos);
      const screenShot = focus === "computer" || focus === "agencode";
      const nearScreen = camera.position.distanceTo(COMPUTER_POSITION) < .95;
      const visit = projectAt(focus) || projectAt(previous.current) || focus === "rear" || previous.current === "rear" || focus === "toolrack" || previous.current === "toolrack";
      if (distance > .05 && (visit || nearScreen || focus === "person" || previous.current === "person")) {
        // A new destination may be requested at the peak of an unfinished move.
        const clearance = ROOM.max.y - Math.max(camera.position.y, SHOTS[focus].pos.y);
        const forward = currentLookAt.current.clone().sub(camera.position);
        const end = SHOTS[focus].target.clone().sub(SHOTS[focus].pos);
        const yaw = Math.atan2(end.x, end.z) - Math.atan2(forward.x, forward.z);
        const turn = Math.atan2(Math.sin(yaw),Math.cos(yaw));
        flight.current = {
          turn: Math.abs(turn) > Math.PI / 2 ? turn : 0,
          from: camera.position.clone(), target: currentLookAt.current.clone(), elapsed: 0,
          leavingScreen: nearScreen && !screenShot,
          height: projectAt(focus) === "cimi" && projectAt(previous.current) === "cimi" ? 0 : Math.min(1.8, distance * .47, clearance),
          duration: THREE.MathUtils.clamp(.44 + distance * .075, .5, 1.2),
        };
      }
    }
    previous.current = focus;
    path.current = { direction, elapsed: 0, swapped: false };
    setTransitionStage(direction === 1 ? "person-to-computer-before"
      : direction === -1 ? "computer-to-person-before"
      : flight.current?.leavingScreen ? "leaving-screen" : "idle");
    invalidate();
  }, [camera, focus, invalidate, setTransitionStage, viewMode]);

  useEffect(() => {
    const canvas = gl.domElement.closest<HTMLElement>(".stage") ?? gl.domElement;
    let lastWheel = -Infinity;
    const onWheel = (event: WheelEvent) => {
      const state = useStore.getState();
      if (state.viewMode !== "guided" || state.panelMode === "fullscreen" || event.ctrlKey) return;
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      event.preventDefault();
      const now = performance.now();
      if ((!event.deltaMode && Math.abs(event.deltaY) < 8) || now - lastWheel < WHEEL_COOLDOWN) return;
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
    const fov = wide ? 2 * THREE.MathUtils.radToDeg(Math.atan((focus === "rear" ? .934 : .58) / Math.min(aspect, 1.36)))
      : 2 * THREE.MathUtils.radToDeg(Math.atan(Math.max(Math.tan(Math.PI / 8) / usable, (project ? .414 : .345) / aspect)));
    const dt = Math.min(delta, 0.08);
    const alpha = reduceMotion.current.matches ? 1 : 1 - Math.exp(-CAMERA_EASING * dt);

    if (viewMode === "guided") {
      const shot = SHOTS[focus];
      const arc = path.current;
      const move = flight.current;
      if (move && !reduceMotion.current.matches) {
        move.elapsed += dt;
        const t = THREE.MathUtils.smootherstep(move.elapsed / move.duration, 0, 1);
        camera.position.lerpVectors(move.from, shot.pos, t);
        camera.position.y += move.height * Math.sin(t * Math.PI);
        // Turn through the side of the room rather than pointing at the floor
        // when the start and end views face opposite walls.
        if (move.turn) {
          const origin = move.target.clone().sub(move.from);
          const end = shot.target.clone().sub(shot.pos);
          const yaw = Math.atan2(origin.x,origin.z) + t * move.turn;
          const distance = THREE.MathUtils.lerp(Math.hypot(origin.x,origin.z),Math.hypot(end.x,end.z),t);
          currentLookAt.current.set(
            camera.position.x + Math.sin(yaw) * distance,
            THREE.MathUtils.lerp(move.target.y,shot.target.y,t),
            camera.position.z + Math.cos(yaw) * distance,
          );
        } else {
          currentLookAt.current.lerpVectors(move.target, shot.target, t);
        }
        if (move.leavingScreen && t >= .5) {
          move.leavingScreen = false;
          setTransitionStage("idle");
        }
        if (t === 1) flight.current = null;
      } else if (arc.direction && !reduceMotion.current.matches) {
        arc.elapsed += dt;
        const progress = Math.min(arc.elapsed / PERSON_COMPUTER_DURATION, 1);
        const t = arc.direction === 1 ? progress : 1 - progress;
        POSITION_PATH.getPointAt(t, camera.position);
        TARGET_PATH.getPointAt(t, currentLookAt.current);
        if (progress >= MODEL_SWAP_PROGRESS && !arc.swapped) {
          arc.swapped = true;
          setTransitionStage(arc.direction === 1 ? "person-to-computer-after" : "computer-to-person-after");
        }
        if (progress >= 1) {
          arc.direction = 0;
          setTransitionStage("idle");
        }
      } else {
        if (arc.direction || move) {
          flight.current = null;
          arc.direction = 0;
          setTransitionStage("idle");
        }
        camera.position.lerp(shot.pos, alpha);
        currentLookAt.current.lerp(shot.target, alpha);
      }

      // Keep the overview aligned with its HTML markers during sidebar resizing.
      const atOverview = wide && camera.position.distanceTo(shot.pos) < 0.01;
      perspective.fov = atOverview ? fov : THREE.MathUtils.lerp(perspective.fov, fov, alpha);
      const shift = (bottom - top) * .5;
      verticalShift.current = atOverview ? 0 : THREE.MathUtils.lerp(verticalShift.current, shift, alpha);
      if (atOverview) gl.domElement.dataset.room = focus;
      else gl.domElement.removeAttribute("data-room");
      if (flight.current || camera.position.distanceTo(shot.pos) > 0.001 || currentLookAt.current.distanceTo(shot.target) > 0.001
          || Math.abs(verticalShift.current - shift) > .1 || Math.abs(perspective.fov - fov) > 0.01) {
        invalidate();
      } else {
        camera.position.copy(shot.pos);
        currentLookAt.current.copy(shot.target);
        perspective.fov = fov;
        verticalShift.current = shift;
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
    if (orbit.target.z > -2.3 && camera.position.z < -3.17 && camera.position.y < 1.76) {
      camera.position.z = -3.17;
      camera.lookAt(orbit.target);
    }
    if (camera.position.z > 6.48 && camera.position.x < -2 && camera.position.y < 2.1) {
      camera.position.z = 6.48;
      camera.lookAt(orbit.target);
    }
    if (!ROOM.containsPoint(camera.position)) {
      ROOM.clampPoint(camera.position, camera.position);
      camera.lookAt(orbit.target);
    }
    currentLookAt.current.copy(orbit.target);
  });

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
