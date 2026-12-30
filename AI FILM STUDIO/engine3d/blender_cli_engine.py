#!/usr/bin/env python3
"""Stickman-2 Blender CLI renderer (Blender 4.0.2).

Run:
  blender --background --python blender_cli_engine.py -- --spec scene_spec.json

The engine is intentionally isolated from the existing 2D/browser engine.
It creates a rigged primitive Stickman character, camera, world, floor and
lighting, then renders either a compact MP4 directly or a PNG sequence for diagnostics.
"""
import argparse
import copy
import json
import os
import sys

import bpy
from mathutils import Matrix, Vector

# Blender may execute --python scripts without adding the script directory to sys.path.
ENGINE_DIR = os.path.dirname(os.path.abspath(__file__))
if ENGINE_DIR not in sys.path:
    sys.path.insert(0, ENGINE_DIR)

from output_profiles import apply_output_profile


def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    parser = argparse.ArgumentParser(description="Stickman-2 Blender CLI Engine")
    parser.add_argument("--spec", default="", help="Path to scene_spec.json")
    parser.add_argument("--fast", action="store_true", help="Use the fast, direct-to-MP4 production profile")
    return parser.parse_args(argv)


def deep_merge(base, override):
    result = copy.deepcopy(base)
    for key, value in override.items():
        if isinstance(value, dict) and isinstance(result.get(key), dict):
            result[key] = deep_merge(result[key], value)
        else:
            result[key] = value
    return result


def default_spec():
    return {
        "output_dir": "./render_out",
        "engine": "BLENDER_EEVEE",
        "samples": 16,
        "output_profile": "youtube_shorts_1080p",
        "fps": 30,
        "frame_start": 1,
        "frame_end": 300,
        "camera": {"location": [4.5, -9.0, 3.2], "target": [0.0, 0.0, 1.45], "lens": 52},
        "lighting": {"sun_energy": 2.2, "ambient_strength": 0.35},
        "world": {"color": [0.025, 0.035, 0.055]},
        "stickman": {
            "torso_length": 1.2,
            "head_radius": 0.32,
            "limb_radius": 0.075,
            "limb_length": 0.82,
            "keyframes": {
                "1": {
                    "root": [0.0, 0.0, 1.12],
                    "arm_l": [0.0, 0.0, 0.0],
                    "arm_r": [0.0, 0.0, 0.0],
                    "leg_l": [0.0, 0.0, 0.0],
                    "leg_r": [0.0, 0.0, 0.0],
                },
                "30": {"arm_l": [0.0, 0.0, 0.35], "arm_r": [0.0, 0.0, -0.35]},
            },
        },
    }


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def material(name, color, roughness=0.55, metallic=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.diffuse_color = (*color, 1.0)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (*color, 1.0)
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metallic
    return mat


def add_cylinder_between(name, start, end, radius, mat, parent=None):
    start_v, end_v = Vector(start), Vector(end)
    delta = end_v - start_v
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=20, radius=radius, depth=max(delta.length, 0.001),
        location=(0, 0, 0)
    )
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(mat)
    obj.rotation_mode = "QUATERNION"
    obj.rotation_quaternion = delta.to_track_quat("Z", "Y")
    if parent:
        obj.parent = parent
        obj.matrix_parent_inverse = Matrix.Identity(4)
    obj.location = (start_v + end_v) * 0.5
    bevel = obj.modifiers.new("Soft_Edges", "BEVEL")
    bevel.width = min(radius * 0.22, 0.025)
    bevel.segments = 2
    obj.modifiers.new("Weighted_Normals", "WEIGHTED_NORMAL")
    return obj

def add_joint(name, location, radius, mat, parent):
    bpy.ops.mesh.primitive_uv_sphere_add(
        segments=20, ring_count=12, radius=radius, location=location
    )
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(mat)
    obj.parent = parent
    obj.matrix_parent_inverse = Matrix.Identity(4)
    return obj


def build_stickman(spec):
    sm = spec["stickman"]
    torso_len = float(sm.get("torso_length", 1.2))
    head_r = float(sm.get("head_radius", 0.32))
    limb_r = float(sm.get("limb_radius", 0.075))
    limb_len = float(sm.get("limb_length", 0.82))

    body_mat = material("SM_Body_Dark", (0.055, 0.065, 0.085), 0.42)
    accent_mat = material("SM_Accent_Gold", (0.82, 0.48, 0.12), 0.38, 0.12)
    root = bpy.data.objects.new("Stickman_Root", None)
    bpy.context.collection.objects.link(root)
    root.empty_display_type = "PLAIN_AXES"
    root.location = (0.0, 0.0, 1.12)

    # Torso and head are parented to the root in local coordinates.
    torso = add_cylinder_between(
        "Stickman_Torso", (0, 0, 0), (0, 0, torso_len),
        limb_r * 1.25, body_mat, root
    )
    torso.location = (0, 0, torso_len * 0.5)
    bpy.ops.mesh.primitive_uv_sphere_add(
        segments=32, ring_count=20, radius=head_r,
        location=(0, 0, torso_len + head_r + 0.07)
    )
    head = bpy.context.object
    head.name = "Stickman_Head"
    head.data.materials.append(accent_mat)
    head.parent = root
    head.matrix_parent_inverse = Matrix.Identity(4)
    head.location = (0, 0, torso_len + head_r + 0.07)

    pivot_defs = {
        "arm_l": (-limb_r * 1.8, 0, torso_len - 0.08),
        "arm_r": (limb_r * 1.8, 0, torso_len - 0.08),
        "leg_l": (-limb_r * 1.15, 0, 0.02),
        "leg_r": (limb_r * 1.15, 0, 0.02),
    }
    pivots = {}
    for key, position in pivot_defs.items():
        pivot = bpy.data.objects.new("Pivot_" + key, None)
        bpy.context.collection.objects.link(pivot)
        pivot.parent = root
        pivot.location = position
        pivot.empty_display_type = "SPHERE"
        pivot.empty_display_size = 0.08
        # Limb points down from the pivot. Arms and legs share a predictable rig.
        add_cylinder_between(
            "Limb_" + key, (0, 0, 0), (0, 0, -limb_len),
            limb_r, body_mat, pivot
        )
        add_joint("Joint_" + key, (0, 0, 0), limb_r * 1.08, accent_mat, pivot)
        pivots[key] = pivot

    keyframes = sm.get("keyframes", {})
    if not isinstance(keyframes, dict):
        raise ValueError("stickman.keyframes must be a JSON object")
    for frame_text, pose in sorted(keyframes.items(), key=lambda item: int(item[0])):
        frame = int(frame_text)
        if frame < 1 or not isinstance(pose, dict):
            raise ValueError("Keyframe entries must use positive frame numbers and objects")
        if "root" in pose:
            root.location = tuple(float(v) for v in pose["root"])
            root.keyframe_insert(data_path="location", frame=frame)
        for joint, angles in pose.items():
            if joint in pivots:
                if len(angles) != 3:
                    raise ValueError(joint + " must contain three Euler angles")
                pivots[joint].rotation_mode = "XYZ"
                pivots[joint].rotation_euler = tuple(float(v) for v in angles)
                pivots[joint].keyframe_insert(data_path="rotation_euler", frame=frame)

    return root


def setup_environment(spec):
    world = bpy.data.worlds.new("Stickman2_World")
    bpy.context.scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    world_spec = spec.get("world", {})
    if bg:
        color = world_spec.get("color", [0.025, 0.035, 0.055])
        bg.inputs["Color"].default_value = (*color, 1.0)
        bg.inputs["Strength"].default_value = float(
            spec.get("lighting", {}).get("ambient_strength", 0.35)
        )

    floor_mat = material("SM_Floor_Matte", (0.12, 0.15, 0.19), 0.88)
    bpy.ops.mesh.primitive_plane_add(size=30, location=(0, 0, 0))
    floor = bpy.context.object
    floor.name = "Environment_Floor"
    floor.data.materials.append(floor_mat)

    light_data = bpy.data.lights.new("SM_Key_Sun", type="SUN")
    light_data.energy = float(spec.get("lighting", {}).get("sun_energy", 2.2))
    light_obj = bpy.data.objects.new("SM_Key_Sun", light_data)
    bpy.context.collection.objects.link(light_obj)
    light_obj.rotation_euler = (0.45, -0.35, -0.4)

    # Soft fill light makes the character readable in portrait compositions.
    fill_data = bpy.data.lights.new("SM_Fill_Area", type="AREA")
    fill_data.energy = 420
    fill_data.shape = "DISK"
    fill_data.size = 5
    fill_obj = bpy.data.objects.new("SM_Fill_Area", fill_data)
    bpy.context.collection.objects.link(fill_obj)
    fill_obj.location = (-3.5, -4.0, 4.5)
    fill_obj.rotation_euler = (Vector((0, 0, 1.4)) - fill_obj.location).to_track_quat("-Z", "Y").to_euler()


def setup_camera(spec):
    cs = spec.get("camera", {})
    location = Vector(cs.get("location", [4.5, -9.0, 3.2]))
    target = Vector(cs.get("target", [0.0, 0.0, 1.45]))
    data = bpy.data.cameras.new("SM_Main_Camera")
    camera = bpy.data.objects.new("SM_Main_Camera", data)
    bpy.context.collection.objects.link(camera)
    camera.location = location
    camera.rotation_euler = (target - location).to_track_quat("-Z", "Y").to_euler()
    data.lens = float(cs.get("lens", 52))
    bpy.context.scene.camera = camera


def configure_render(spec):
    scene = bpy.context.scene
    engine = str(spec.get("engine", "BLENDER_EEVEE")).upper()
    if engine not in {"BLENDER_EEVEE", "CYCLES"}:
        raise ValueError("engine must be BLENDER_EEVEE or CYCLES for Blender 4.0.2")
    scene.render.engine = engine
    output_profile = spec.get("output_profile")
    if output_profile:
        apply_output_profile(scene, output_profile, fps=int(spec.get("fps", 30)))
    else:
        # Backward-compatible custom resolution for existing scene specs.
        resolution = spec.get("resolution", [1080, 1920])
        if len(resolution) != 2 or min(int(v) for v in resolution) < 16:
            raise ValueError("resolution must contain two values >= 16")
        scene.render.resolution_x = int(resolution[0])
        scene.render.resolution_y = int(resolution[1])
        scene.render.resolution_percentage = 100
        scene.render.fps = int(spec.get("fps", 30))
        if scene.render.fps not in (24, 30, 60):
            raise ValueError("fps must be one of 24, 30, or 60")
    scene.frame_start = int(spec.get("frame_start", 1))
    scene.frame_end = int(spec.get("frame_end", 300))
    if scene.frame_start < 1 or scene.frame_end < scene.frame_start:
        raise ValueError("invalid frame range")

    if engine == "CYCLES":
        scene.cycles.device = "CPU"
        scene.cycles.samples = int(spec.get("samples", 16))
        scene.cycles.use_denoising = True
    else:
        scene.eevee.taa_render_samples = int(spec.get("samples", 8))
    # Keep memory and render cost bounded for cloud CPU instances.
    scene.render.use_simplify = bool(spec.get("simplify", True))
    if scene.render.use_simplify:
        scene.render.simplify_subdivision = int(spec.get("simplify_subdivision", 1))
        scene.render.simplify_child_particles = 0
        scene.render.simplify_texture_limit = "2048"

    output_dir = os.path.abspath(spec.get("output_dir", "./render_out"))
    os.makedirs(output_dir, exist_ok=True)
    output_format = str(spec.get("output_format", "PNG")).upper()
    if output_format == "PNG":
        scene.render.image_settings.file_format = "PNG"
        scene.render.image_settings.color_mode = "RGBA"
        scene.render.filepath = os.path.join(output_dir, spec.get("output_prefix", "frame_"))
    elif output_format in {"FFMPEG", "MP4"}:
        scene.render.image_settings.file_format = "FFMPEG"
        scene.render.ffmpeg.format = "MPEG4"
        scene.render.ffmpeg.codec = "H264"
        scene.render.ffmpeg.constant_rate_factor = "MEDIUM"
        scene.render.ffmpeg.ffmpeg_preset = str(spec.get("ffmpeg_preset", "REALTIME"))
        scene.render.filepath = os.path.join(
            output_dir, spec.get("output_file", "stickman2_video.mp4")
        )
    else:
        raise ValueError("output_format must be PNG or FFMPEG/MP4")
    scene.render.film_transparent = False
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "Medium High Contrast"
    scene.display.shading.light = "STUDIO"
    return output_dir


def main():
    args = parse_args()
    spec = default_spec()
    if args.spec:
        with open(args.spec, "r", encoding="utf-8") as handle:
            loaded = json.load(handle)
        if not isinstance(loaded, dict):
            raise ValueError("scene spec root must be a JSON object")
        spec = deep_merge(spec, loaded)
    if args.fast:
        # Fast mode is opt-in: existing diagnostic/PNG workflows remain unchanged.
        spec = deep_merge(spec, {
            "engine": "BLENDER_EEVEE",
            "samples": 8,
            "output_format": "MP4",
            "output_file": "stickman2_fast.mp4",
            "ffmpeg_preset": "REALTIME",
            "simplify": True,
            "simplify_subdivision": 1,
        })

    reset_scene()
    setup_environment(spec)
    setup_camera(spec)
    build_stickman(spec)
    output_dir = configure_render(spec)
    scene = bpy.context.scene
    scene.frame_set(scene.frame_start)
    print("STICKMAN2_BLENDER_ENGINE_READY", bpy.app.version_string)
    print("STICKMAN2_RENDER_OUTPUT", output_dir)
    bpy.ops.render.render(animation=True)
    print("STICKMAN2_BLENDER_RENDER_COMPLETE", scene.frame_start, scene.frame_end)


if __name__ == "__main__":
    main()
