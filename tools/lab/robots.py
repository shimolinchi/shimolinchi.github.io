"""Measure cross sections and joint placements from the *visual* meshes of three URDFs.

Requires numpy, scipy and trimesh.
All poses are for the website illustration only, in radians. No hardware control.
"""
from pathlib import Path
import argparse
import json
from functools import lru_cache
import xml.etree.ElementTree as ET

import numpy as np
import trimesh
from scipy.spatial import ConvexHull
from scipy.spatial.transform import Rotation


def origin(element):
    transform = np.eye(4)
    node = element.find("origin")
    if node is not None:
        transform[:3, :3] = Rotation.from_euler("xyz", np.fromstring(node.get("rpy", "0 0 0"), sep=" ")).as_matrix()
        transform[:3, 3] = np.fromstring(node.get("xyz", "0 0 0"), sep=" ")
    return transform


class Robot:
    def __init__(self, path):
        self.path = path
        description = ET.parse(path)
        self.links = {node.get("name"): node for node in description.findall("link")}
        self.joints = description.findall("joint")
        self.joints_by_child = {node.find("child").get("link"): node for node in self.joints}
        self.root, = self.links.keys() - self.joints_by_child.keys()
        self.order = [j.get("name") for j in self.joints if j.get("type") == "revolute"]

    def pose(self, values, root=None):
        q = dict(zip(self.order, values, strict=True))
        transforms = {root or self.root: np.eye(4)}
        def locate(name):
            if name in transforms:
                return transforms[name]
            if name not in self.joints_by_child:
                return None
            joint = self.joints_by_child[name]
            parent = locate(joint.find("parent").get("link"))
            if parent is None:
                return None
            transform = parent @ origin(joint)
            if joint.get("type") != "fixed":
                angle = q[joint.get("name")]
                limit = joint.find("limit")
                assert float(limit.get("lower")) <= angle <= float(limit.get("upper")), (name, angle)
                axis = np.fromstring(joint.find("axis").get("xyz"), sep=" ")
                transform[:3, :3] = transform[:3, :3] @ Rotation.from_rotvec(axis * angle).as_matrix()
            transforms[name] = transform
            return transform
        for name in self.links:
            locate(name)
        return transforms

    def meshes(self, transforms):
        for name, frame in transforms.items():
            for visual in self.links[name].findall("visual"):
                mesh = visual.find("geometry/mesh")
                if mesh is None:
                    continue
                uri = mesh.get("filename")
                path = self.path.parent / uri
                if uri.startswith("package://"):
                    path = self.path.parents[1] / uri.split("/", 3)[-1]
                scale = np.fromstring(mesh.get("scale", "1 1 1"), sep=" ")
                yield name, path, frame @ origin(visual) @ np.diag([*scale, 1])


def rings(mesh, count, sides):
    """Fit a radial profile to slices of the original visual mesh, in 0.1 mm units."""
    # Use the longest principal axis of the shell, independent of the joint frame.
    basis = mesh.bounding_box_oriented.primitive.transform[:3, :3].copy()
    # For axial parts keep sections parallel to the mounting faces instead of
    # slicing obliquely through the cylindrical joints.
    axis = int(mesh.extents.argmax())
    if abs(basis[axis, 2]) > .85:
        basis = np.eye(3)[:, [(axis+1)%3,(axis+2)%3,axis]]
    if np.linalg.det(basis) < 0:
        basis[:, 0] *= -1
    local = mesh.copy()
    local.vertices = mesh.vertices @ basis
    start, end = local.bounds[:, 2]
    angles = np.arange(sides) * (2 * np.pi / sides)
    directions = np.array([np.cos(angles), np.sin(angles)])
    rows = []
    for f in np.r_[0., np.linspace(.038, .962, count-2), 1.]:
        z = start + (end - start) * np.clip(f, .009, .991)
        cut = trimesh.intersections.mesh_plane(local, [0, 0, 1], [0, 0, z])
        points = np.unique(cut.reshape(-1, 3)[:, :2], axis=0)
        if len(points) < 3:
            continue
        hull = ConvexHull(points)
        outline = points[hull.vertices]
        center = (outline.min(0) + outline.max(0)) * .5
        normals, constants = hull.equations[:, :2], hull.equations[:, 2]
        if (normals @ center + constants >= 0).any():
            center = outline.mean(axis=0)
        distances = -(normals @ center + constants)
        radii = (distances[:, None] / np.maximum(normals @ directions, 1e-8)).min(axis=0)
        rows.append(np.r_[start + (end - start) * f, center, radii])
    return np.rint(np.asarray(rows) * 10000).astype(int), basis


@lru_cache(maxsize=None)
def measure(path):
    mesh = trimesh.load(path, force="mesh")
    large = 'palm' in path.stem or path.stem == 'right_hand_link'
    rows, basis = rings(mesh, 19 if large else 10, 20 if large else 12)
    return rows, basis


# Static display poses in URDF joint order. The arm configurations are
# fitted to the grasped specimen and the pre-grasp over the blue block.
DEFORM = [-0.2238482, 0.6678727, 0.1353552, 1.8880512, -0.5792817, 1.0364209, 3.796851]
LEAP = [-.14, .08, .21, .12, 0, .05, .2, .1, .16, .07, .29, .25, .54, .59, .19, .25]
WUJI = [.42, .28, .23, .19, .06, .045, .15, .08, .08, .03, .17, .08,
        .12, -.02, .25, .12, .14, -.045, .31, .19]
ARM = [2.2952646, 0.5636748, -0.0485505, 1.5136257, -0.5894475, 0.2837636, 4.085293]
REACH = [1.3, -.055, .29, .31, .075, .015, .4, .32, .07, 0, .42, .36,
         .11, -.015, .47, .36, .16, -.04, .52, .38]
XHAND = [1.47584, .298219, .877684, -.021897, .364819, .716063,
         .288892, .886433, .297137, .852588, .394613, .705909]


def finish(model, name, file):
    if model == "leap":
        if "palm" in name:
            return "#363d46"
        if "fingertip" in name:
            return "#20242c"
        return "#303944" if "pip" in name else "#46505b"
    if name.startswith("link"):
        if file.suffix.lower() == ".stl":
            return "#323c4a"
        return "#4c5663" if name == "link7" else "#f6f6f3"
    if model == "xhand":
        if name.endswith("_tip") or name.endswith("ee_link"):
            return None
        if name == "right_hand_link":
            return "#323943"
        if "sensor" in name:
            return "#161c24"
        if "back" in name:
            return "#bcc6d1"
        return "#505c6b"
    if "palm" in name:
        return "#ebeef3"
    if "tip" in name:
        return "#282f39"
    if name.endswith("link1"):
        return "#525d6d"
    return "#e1e6eb" if "link3" not in name else "#c4cfd8"


def export(data, model, robot, q, orient, root=None):
    parts = []
    transforms = robot.pose(q, root)
    for name, file, transform in robot.meshes(transforms):
        if model in ("zip", "deform") and (not name.startswith("link") or file.suffix != ".glb"):
            continue
        # Exclude the flange and both adapter pieces. Their slotted
        # profile is modelled directly in the link7 frame in xarm.mjs.
        if model == "zipHand" and name == root:
            continue
        color = finish(model, name, file)
        if not color:
            continue
        world = np.eye(4)
        world[:3, :3] = orient
        world = world @ transform
        if file.suffix == ".glb":
            # xArm7 is fitted with cylinders in src/lab/xarm.mjs.
            parts.append(dict(link=name, matrix=world[:3, :].round(7).ravel().tolist()))
            continue
        rows, basis = measure(file)
        key = file.stem
        data["profiles"][key] = rows.tolist()
        world[:3, :3] = world[:3, :3] @ basis
        parts.append(dict(key=key, color=color, matrix=world[:3, :].round(6).ravel().tolist()))
    data[model] = parts


def screen_outline(data):
    paths = []
    for part in data["xhand"]:
        rows = data["profiles"][part["key"]]
        samples = []
        for z, x, y, *radii in rows:
            angles = np.arange(len(radii)) * (2*np.pi / len(radii))
            samples.extend(np.column_stack((x+radii*np.cos(angles), y+radii*np.sin(angles),
                                            np.full(len(radii), z))))
        mat = np.reshape(part["matrix"], (3, 4))
        pos = np.array(samples) @ mat[:, :3].T / 10000 + mat[:, 3]
        xy = np.column_stack((pos[:, 2] + pos[:, 1]*.32, -pos[:, 0] - pos[:, 1]*.28))
        hull = xy[ConvexHull(xy).vertices]
        paths.append("M" + " ".join("%d,%d" % tuple(p) for p in (hull*1000).round()) + "Z")
    Path("src/xhand-profile.json").write_text(json.dumps(paths, indent=2) + "\n")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ['leap', 'xarm_wuji', 'xhand']:
        parser.add_argument(name, type=Path)
    args = parser.parse_args()
    leap, arm, xhand = [Robot(path) for path in vars(args).values()]
    room = [[1, 0, 0], [0, 0, 1], [0, -1, 0]]
    data = {"profiles": {}}
    export(data, "leap", leap, LEAP, [[0, 1, 0], [1, 0, 0], [0, 0, -1]])
    export(data, "wuji", arm, [0.] * 7 + WUJI, [[0, 1, 0], [0, 0, 1], [1, 0, 0]], "right_palm_link")
    export(data, "zip", arm, ARM + REACH, room)
    export(data, "deform", arm, DEFORM + [0.] * 20, room)
    # Keep the Wuji fixed mount from the URDF. XHAND1 has its own axial
    # spacer. Both assemblies inherit the entire link7 pose at runtime.
    export(data, "zipHand", arm, ARM + REACH, np.eye(3), "link7")
    export(data, "xhand", xhand, XHAND, np.eye(3))
    screen_outline(data)
    print(len(data["profiles"]), "unique link profiles")
    Path("assets/lab-profiles.json").write_text(json.dumps(data, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main()
