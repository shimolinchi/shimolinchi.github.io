import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useRef } from "react";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import * as THREE from "three";
import { SHOTS } from "./shots";
import { GUIDED_FOCUSES, useStore } from "./store";

const CAMERA_EASING = 7;
const PERSON_COMPUTER_DURATION = 1.55;
const MODEL_SWAP_PROGRESS = 0.48;
const WHEEL_COOLDOWN = 650;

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
  const controls = useRef<OrbitControlsImpl>(null);
  const { camera, gl, invalidate } = useThree();
  const viewMode = useStore((state) => state.viewMode);
  const focus = useStore((state) => state.focus);
  const setTransitionStage = useStore((state) => state.setGuidedTransitionStage);
  const currentLookAt = useRef(SHOTS.overview.target.clone());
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
    path.current = { direction, elapsed: 0, swapped: false };
    setTransitionStage(direction === 1 ? "person-to-computer-before"
      : direction === -1 ? "computer-to-person-before" : "idle");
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
      const next = GUIDED_FOCUSES[GUIDED_FOCUSES.indexOf(state.focus) + Math.sign(event.deltaY)];
      if (next) {
        lastWheel = now;
        state.select(next);
      }
    };
    canvas.addEventListener("wheel", onWheel, { passive: false });
    return () => canvas.removeEventListener("wheel", onWheel);
  }, [gl]);

  useFrame(({ size }, delta) => {
    const orbit = controls.current;
    const perspective = camera as THREE.PerspectiveCamera;
    // Fit the desk to the available canvas, including portrait and split views.
    const aspect = size.width / size.height;
    const wide = focus === "overview";
    const fov = wide ? 2 * THREE.MathUtils.radToDeg(Math.atan(0.385 / Math.min(aspect, 1.36)))
      : Math.max(45, 2 * THREE.MathUtils.radToDeg(Math.atan(0.345 / aspect)));
    const dt = Math.min(delta, 0.08);
    const alpha = reduceMotion.current.matches ? 1 : 1 - Math.exp(-CAMERA_EASING * dt);

    if (viewMode === "guided") {
      const shot = SHOTS[focus];
      const arc = path.current;
      if (arc.direction && !reduceMotion.current.matches) {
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
        if (arc.direction) {
          arc.direction = 0;
          setTransitionStage("idle");
        }
        camera.position.lerp(shot.pos, alpha);
        currentLookAt.current.lerp(shot.target, alpha);
      }

      // Keep the overview aligned with its HTML markers during sidebar resizing.
      const atOverview = wide && camera.position.distanceTo(shot.pos) < 0.01;
      perspective.fov = atOverview ? fov : THREE.MathUtils.lerp(perspective.fov, fov, alpha);
      gl.domElement.toggleAttribute("data-returning", wide && !atOverview);
      if (camera.position.distanceTo(shot.pos) > 0.001 || currentLookAt.current.distanceTo(shot.target) > 0.001
          || Math.abs(perspective.fov - fov) > 0.01) {
        invalidate();
      } else {
        camera.position.copy(shot.pos);
        currentLookAt.current.copy(shot.target);
        perspective.fov = fov;
      }
      perspective.updateProjectionMatrix();
      camera.lookAt(currentLookAt.current);
      return;
    }

    gl.domElement.removeAttribute("data-returning");
    if (!orbit) return;

    const previousTarget = orbit.target.clone();
    orbit.target.x = THREE.MathUtils.clamp(orbit.target.x, -3.1, 1.35);
    orbit.target.y = THREE.MathUtils.clamp(orbit.target.y, 0.65, 2.45);
    orbit.target.z = THREE.MathUtils.clamp(orbit.target.z, -1.8, 0.35);

    if (!orbit.target.equals(previousTarget)) {
      camera.position.add(orbit.target.clone().sub(previousTarget));
      orbit.update();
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
      maxDistance={9}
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
