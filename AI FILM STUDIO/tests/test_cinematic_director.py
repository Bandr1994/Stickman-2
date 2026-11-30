import sys, tempfile, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from cinematic_director import build_plan, choose_style, render_markdown

class CinematicDirectorTests(unittest.TestCase):
    def test_historical_story_selects_a5(self):
        self.assertEqual(choose_style('A historical story in eighteen fifty-five, in a Victorian mine')[0], 'A5')

    def test_short_topic_produces_a_scene(self):
        plan = build_plan('A short mystery in a city.')
        self.assertEqual(len(plan['storyboard']), 1)
        self.assertIn('Scene 1', render_markdown(plan))

    def test_extracts_characters_scenes_and_duration(self):
        brief = '''TITLE: The Test\nNARRATION (word for word):\nIn eighteen fifty-five,\nA choice must be made.\n\nCHARACTERS (keep identical):\n- Elias: older brother in a brown cap.\n- Sam: younger brother.\n\nSCENE PLAN (shots):\n1. Wide shot in the mine.\n2. (no narration, ~2 s) — Trapdoor opens.\n\nRequirements: 16:9 landscape, total length about 52 seconds.'''
        plan = build_plan(brief)
        self.assertEqual(plan['automatic_style_selection']['style_code'], 'A5')
        self.assertEqual(len(plan['characters']), 2)
        self.assertEqual(len(plan['storyboard']), 2)
        self.assertEqual(plan['format']['target_duration_seconds'], 52)
        self.assertEqual(plan['status'], 'awaiting_user_approval')
        self.assertEqual(plan['generation_prompts_status'], 'locked_until_approval')

if __name__ == '__main__': unittest.main()
