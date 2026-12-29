"""Measure CIMI's right LEAP and left Wuji assemblies from the authors' CAD.

Run from the homepage root with the path to the CIMI checkout as argument.
No CAD meshes are loaded by the website.
"""
from pathlib import Path
import json
import sys
import numpy as np
import trimesh
from scipy.spatial import ConvexHull
from robots import Robot, LEAP, WUJI, rings, finish


def read_hand(path, root, pose, orientation, model, profiles):
    robot = Robot(path)
    transforms = robot.pose(pose, root)
    parts = []
    for name, mesh, transform in robot.meshes(transforms):
        is_tip = mesh.parent.name == "fingereye_mesh"
        key = "cimi_" + mesh.stem
        # Flat patches have open edges, so radial sampling is inappropriate.
        # Keep their original placement and dimensions as a thin solid instead.
        frame = orientation @ transform[:3, :]
        scale = np.linalg.norm(frame[:, 0])
        frame[:, :3] /= scale
        if "contact_black" in key:
            pad = trimesh.load(mesh, force="mesh")
            center = pad.bounds.mean(axis=0) * scale
            dimensions = pad.extents * scale
            parts.append(dict(pad=center.tolist(), dimensions=dimensions.tolist(),
                              matrix=frame.round(6).ravel().tolist()))
            continue
        if key not in profiles:
            geometry = trimesh.load(mesh, force="mesh")
            geometry.apply_scale(scale)
            rows, basis = rings(geometry, 24 if is_tip else 15, 20 if is_tip else 16)
            profiles[key] = (rows.tolist(), basis)
        _, basis = profiles[key]
        world = frame.copy()
        world[:, :3] = frame[:, :3] @ basis
        color = finish(model, name, mesh)
        if is_tip:
            color = "#202633" if "black" in key else "#f5f4ed"
        parts.append(dict(key=key, color=color, matrix=world.round(6).ravel().tolist()))
        if "white_tip" in key:
            # The contact faces of both LEAP inserts lie at x = -13 mm.
            thumb = "thumb" in key
            center = [-.013, -.06041, -.01430] if thumb else [-.013, -.04281, .01450]
            parts.append(dict(pad=center, dimensions=[.0005,.0318,.02398 if thumb else .01699],
                              matrix=frame.round(6).ravel().tolist()))
    return parts


def drawing(hand, profiles):
    """Use the same measured assemblies for the technical wall print."""
    paths = []
    for part in hand:
        if "key" not in part:
            continue
        cloud = []
        for z, x, y, *radii in profiles[part["key"]][0]:
            angles = np.arange(len(radii)) * (2 * np.pi / len(radii))
            cloud.extend(np.column_stack((x+radii*np.cos(angles), y+radii*np.sin(angles),
                                          np.full(len(radii),z))))
        tr = np.reshape(part["matrix"],(3,4))
        xy = (np.asarray(cloud) @ tr[:2,:3].T * .1 + tr[:2,3]*1000)
        outline = xy[ConvexHull(xy).vertices]
        paths.append("M"+" ".join("%d,%d" % tuple(p) for p in outline.round())+"Z")
    return paths


if __name__ == "__main__":
    source = Path(sys.argv[1]) / "assets/thirdparty"
    shapes = {}
    out = {
        "cimiLeap": read_hand(source / "leap_hand/leap_hand_right_glb_w_fingereye.urdf",
                              None, LEAP[:12] + [.94, .31, .39, .35], np.array([[0,1,0],[0,0,1],[1,0,0]]), "leap", shapes),
        "cimiWuji": read_hand(source / "xarm7_wuji_left_description/xarm7_wuji_left_w_fingereye_v4_XS130507J56A10.urdf",
                              "left_palm_link", [0.] * 7 + WUJI, np.array([[0,1,0],[0,0,1],[1,0,0]]), "wuji", shapes),
    }
    out["drawing"] = [drawing(out[key], shapes) for key in ("cimiLeap", "cimiWuji")]
    out["profiles"] = {key: rows for key, (rows, _) in shapes.items()}
    Path("assets/cimi-profiles.json").write_text(json.dumps(out, separators=(",", ":")) + "\n")
