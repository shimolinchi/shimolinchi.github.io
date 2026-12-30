// Run with node tools/check_motion.mjs. Sample the same paths used by CameraRig
// without a browser frame-rate dependency or a WebGL context.
import assert from "node:assert/strict";
import { createServer } from "vite";
import { Vector3 } from "three";

const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom" });
try {
  const { SHOTS, CAMERA_BOUNDS } = await vite.ssrLoadModule("/src/shots.ts");
  const { pose, forward, planFlight, sample } = await vite.ssrLoadModule("/src/cameraMotion.ts");
  const read = (flight, time) => sample(flight, time, { ...flight.start, eye: new Vector3() });
  const direction = (frame) => forward(new Vector3(), frame.yaw, frame.pitch);
  const checkPose = (frame, shot) => {
    assert.ok(frame.eye.distanceTo(shot.pos) < 1e-6);
    const target = direction(frame).multiplyScalar(frame.range).add(frame.eye);
    assert.ok(target.distanceTo(shot.target) < 1e-6);
  };

  let paths = 0;
  for (const a of Object.values(SHOTS)) {
    for (const b of Object.values(SHOTS)) {
      if (a === b) continue;
      const start = pose(a.pos, a.target, { fov: 55, shift: 10 });
      const move = planFlight(start, b, null);
      Object.assign(move.end, { fov: 45, shift: -5 });
      const stop = read(move, move.duration);
      checkPose(read(move, 0), a);
      checkPose(stop, b);
      assert.equal(stop.fov, 45);
      assert.equal(stop.shift, -5);

      // Rest at both endpoints and keep every turn below a half revolution
      // per second plus a little tolerance for perspective and pitch.
      let previous = start;
      for (let i = 1; i <= 120; i++) {
        const frame = read(move, move.duration * i / 120);
        assert.ok(CAMERA_BOUNDS.containsPoint(frame.eye), "guided path would hit the free-camera limits");
        const speed = direction(frame).angleTo(direction(previous)) * 120 / move.duration;
        assert.ok(speed < 3.5 && frame.range > 0);
        if (i === 1 || i === 120) assert.ok(speed < 0.15);
        previous = frame;
      }

      // Reverse halfway through. Both the rendered pose and the first
      // derivative must match across the retargeting instant.
      move.elapsed = move.duration * 0.5;
      const step = 0.0001;
      const mid = read(move, move.elapsed);
      const reverse = planFlight(mid, a, move);
      const next = read(reverse, 0);
      assert.ok(next.eye.distanceTo(mid.eye) < 1e-6);
      assert.ok(direction(next).distanceTo(direction(mid)) < 1e-6);
      const v0 = mid.eye.clone().sub(read(move, move.elapsed - step).eye).divideScalar(step);
      const v1 = read(reverse, step).eye.sub(next.eye).divideScalar(step);
      assert.ok(v0.distanceTo(v1) < 0.12);
      checkPose(read(reverse, reverse.duration), a);
      paths++;
    }
  }
  console.log(paths, "routes and mid-flight reversals passed");
} finally {
  await vite.close();
}
