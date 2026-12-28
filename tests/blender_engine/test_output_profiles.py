"""Unit tests for Blender-independent output profile configuration."""
import unittest

import importlib.util
from pathlib import Path

MODULE_PATH = (Path(__file__).resolve().parents[2] / "AI FILM STUDIO" / "engine3d" / "output_profiles.py")
SPEC = importlib.util.spec_from_file_location("stickman2_output_profiles", MODULE_PATH)
OUTPUT_PROFILES = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(OUTPUT_PROFILES)
SUPPORTED_FPS = OUTPUT_PROFILES.SUPPORTED_FPS
available_output_profiles = OUTPUT_PROFILES.available_output_profiles
get_output_profile = OUTPUT_PROFILES.get_output_profile
apply_output_profile = OUTPUT_PROFILES.apply_output_profile


class FakeRender:
    def __init__(self):
        self.resolution_x = 0
        self.resolution_y = 0
        self.resolution_percentage = 0
        self.fps = 0
        self.fps_base = 0.0


class FakeScene:
    def __init__(self):
        self.render = FakeRender()


class OutputProfileTests(unittest.TestCase):
    def test_landscape_hd_dimensions(self):
        profile = get_output_profile("youtube_landscape_1080p")
        self.assertEqual(profile["resolution"], [1920, 1080])
        self.assertEqual(profile["aspect_ratio"], "16:9")
        self.assertEqual(profile["fps"], 30)

    def test_shorts_dimensions(self):
        profile = get_output_profile("youtube_shorts_1080p")
        self.assertEqual(profile["resolution"], [1080, 1920])
        self.assertEqual(profile["aspect_ratio"], "9:16")

    def test_4k_profiles(self):
        self.assertEqual(
            get_output_profile("youtube_landscape_4k")["resolution"], [3840, 2160]
        )
        self.assertEqual(
            get_output_profile("youtube_shorts_4k")["resolution"], [2160, 3840]
        )

    def test_supported_frame_rates(self):
        self.assertEqual(SUPPORTED_FPS, (24, 30, 60))
        for fps in SUPPORTED_FPS:
            self.assertEqual(
                get_output_profile("youtube_shorts_1080p", fps=fps)["fps"], fps
            )

    def test_rejects_unknown_profile_and_invalid_fps(self):
        with self.assertRaises(ValueError):
            get_output_profile("unknown")
        for fps in (0, 25, 120, True, "30"):
            with self.assertRaises(ValueError):
                get_output_profile("youtube_landscape_1080p", fps=fps)

    def test_apply_profile_to_scene(self):
        scene = FakeScene()
        profile = apply_output_profile(scene, "youtube_shorts_1080p", fps=60)
        self.assertEqual(scene.render.resolution_x, 1080)
        self.assertEqual(scene.render.resolution_y, 1920)
        self.assertEqual(scene.render.resolution_percentage, 100)
        self.assertEqual(scene.render.fps, 60)
        self.assertEqual(scene.render.fps_base, 1.0)
        self.assertEqual(profile["video_codec"], "H264")

    def test_profile_results_are_isolated(self):
        first = available_output_profiles()
        first["youtube_shorts_1080p"]["width"] = 1
        self.assertEqual(
            available_output_profiles()["youtube_shorts_1080p"]["width"], 1080
        )


if __name__ == "__main__":
    unittest.main()
