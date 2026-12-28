"""Central output profiles for Stickman-2 Blender rendering.

This module intentionally has no bpy dependency so profile validation can be
unit-tested with the system Python before Blender integration.
"""
from copy import deepcopy


SUPPORTED_FPS = (24, 30, 60)
DEFAULT_FPS = 30

_OUTPUT_PROFILES = {
    "youtube_landscape_1080p": {
        "label": "YouTube Landscape HD",
        "width": 1920,
        "height": 1080,
        "aspect_ratio": "16:9",
        "platform": "youtube",
        "orientation": "landscape",
    },
    "youtube_shorts_1080p": {
        "label": "YouTube Shorts Full HD",
        "width": 1080,
        "height": 1920,
        "aspect_ratio": "9:16",
        "platform": "youtube_shorts",
        "orientation": "portrait",
    },
    "youtube_landscape_4k": {
        "label": "YouTube Landscape 4K UHD",
        "width": 3840,
        "height": 2160,
        "aspect_ratio": "16:9",
        "platform": "youtube",
        "orientation": "landscape",
    },
    "youtube_shorts_4k": {
        "label": "YouTube Shorts 4K Portrait",
        "width": 2160,
        "height": 3840,
        "aspect_ratio": "9:16",
        "platform": "youtube_shorts",
        "orientation": "portrait",
    },
}


def available_output_profiles():
    """Return a defensive copy of all supported output profile definitions."""
    return deepcopy(_OUTPUT_PROFILES)


def get_output_profile(profile_id, fps=DEFAULT_FPS):
    """Return a validated output profile with the requested frame rate."""
    if profile_id not in _OUTPUT_PROFILES:
        supported = ", ".join(sorted(_OUTPUT_PROFILES))
        raise ValueError(
            f"Unknown output profile {profile_id!r}. Supported profiles: {supported}"
        )
    if isinstance(fps, bool) or not isinstance(fps, int) or fps not in SUPPORTED_FPS:
        raise ValueError(
            f"fps must be one of {', '.join(map(str, SUPPORTED_FPS))}; got {fps!r}"
        )

    profile = deepcopy(_OUTPUT_PROFILES[profile_id])
    profile["id"] = profile_id
    profile["fps"] = fps
    profile["resolution"] = [profile.pop("width"), profile.pop("height")]
    profile["container"] = "MPEG4"
    profile["video_codec"] = "H264"
    return profile


def apply_output_profile(scene, profile_id, fps=DEFAULT_FPS):
    """Apply dimensions and frame rate to a Blender-like scene object."""
    profile = get_output_profile(profile_id, fps=fps)
    render = scene.render
    render.resolution_x, render.resolution_y = profile["resolution"]
    render.resolution_percentage = 100
    render.fps = profile["fps"]
    render.fps_base = 1.0
    return profile
