#!/usr/bin/env python3
"""AI Cinematic Director: local-first story planning with explicit production approval."""
import argparse, json, re, sys
from pathlib import Path
from datetime import datetime, timezone

ROOT = Path(__file__).resolve().parent.parent
STYLE_RULES = [
    ("A5", "Historical cartoon", ["histor", "1850", "eighteen fifty-five", "medieval", "samurai", "pharaoh", "ancient", "victorian", "period", "empire", "mine", "war"], "Original historical cartoon: period-accurate settings, expressive round-headed characters, bold ink outlines and cinematic period lighting."),
    ("A6", "Amber noir", ["mystery", "noir", "detective", "crime", "secret", "betray", "thriller", "suspense", "dark secret"], "Amber-noir cartoon: deep shadows, warm amber practical lights, restrained palette and suspenseful framing."),
    ("A7", "Rubber-hose comedy", ["comedy", "funny", "comic", "slapstick", "absurd", "parody", "humor", "joke"], "Original vintage rubber-hose-inspired animation with elastic motion and expressive poses; do not copy any existing character."),
    ("B3", "Survival thriller", ["survival", "trapped", "escape", "mine", "prison", "cage", "fight to survive"], "Original survival-thriller cartoon with oppressive environments, strong silhouettes and escalating cinematic tension."),
    ("B2", "Retro TV cartoon", ["retro", "1950s", "1960s", "television", "vintage broadcast"], "Original retro television cartoon with period graphic design and controlled vintage texture."),
    ("B1", "Hand-drawn ink cartoon", ["hand drawn", "sketch", "ink", "illustrated", "graphic novel"], "Original hand-drawn ink animation with expressive linework and textured backgrounds."),
    ("B4", "Character-led explainer", ["character explainer", "step by step", "tutorial", "lesson"], "Character-led explainer animation with clear staging, visual metaphors and readable pacing."),
    ("B5", "Cinematic painterly", ["cinematic painterly", "painterly", "epic landscape", "dramatic landscape"], "Original cinematic painterly cartoon with layered environments and atmospheric lighting."),
    ("A8", "Hand-painted fantasy", ["fantasy", "magical", "magic", "dragon", "fairy", "enchanted", "adventure", "wonder"], "Original hand-painted fantasy cartoon with painterly environments, atmospheric depth and gentle cinematic motion."),
    ("A3", "Prehistoric cartoon", ["prehistoric", "caveman", "dinosaur", "stone age", "ice age"], "Prehistoric cartoon with earthy textures, primitive tools and playful expressive staging."),
    ("A4", "Cozy storytelling", ["family", "friendship", "relationship", "emotional", "heartwarming", "daily life", "kindness", "grief"], "Warm, intimate storybook cartoon with soft colour, expressive acting and human-scale framing."),
    ("A2", "Modern pop", ["technology", "artificial intelligence", "ai ", "future", "robot", "science", "startup", "internet"], "Modern pop cartoon with clean graphic shapes, energetic composition and crisp colour accents."),
    ("A1", "Classic explainer", ["explain", "education", "science", "psychology", "facts", "how to", "guide", "concept"], "Minimalist black-and-white stickman explainer with clear visual metaphors and readable staging."),
]
DEFAULT_STYLE = ("A1", "Classic explainer", "Minimalist black-and-white stickman explainer with clear visual metaphors and readable staging.")

def choose_style(text):
    low = text.lower()
    # Score all matching rules; first rule wins ties by curated specificity.
    scored = []
    for code, name, words, desc in STYLE_RULES:
        score = sum(1 for w in words if w in low)
        if score: scored.append((score, -STYLE_RULES.index((code, name, words, desc)), code, name, desc))
    if not scored: return DEFAULT_STYLE
    best = max(scored)
    return best[2], best[3], best[4]

def section(text, heading):
    m = re.search(rf"(?ims)^\s*{re.escape(heading)}(?:\s*\([^\n]*\))?\s*:?\s*\n(.*?)(?=^\s*[A-Z][A-Z _-]{{2,}}(?:\s*\([^\n]*\))?\s*:?\s*$|\Z)", text)
    return m.group(1).strip() if m else ""

def extract_title(text):
    m = re.search(r"(?im)^\s*TITLE\s*:\s*(.+)$", text)
    if m: return m.group(1).strip().strip('"')
    for line in text.splitlines():
        line=line.strip().lstrip("#").strip()
        if line: return line[:100]
    return "Untitled story"

def extract_scenes(text):
    block = section(text, "SCENE PLAN") or section(text, "STORYBOARD")
    scenes=[]
    for line in block.splitlines():
        m = re.match(r"\s*(\d{1,3})[.)]\s*(.*)", line)
        if m:
            body=m.group(2).strip()
            if body: scenes.append({"number":int(m.group(1)),"brief":body})
    return scenes

def extract_characters(text):
    block = section(text, "CHARACTERS")
    chars=[]
    for line in block.splitlines():
        line=line.strip().lstrip("-*• ")
        if not line: continue
        m=re.match(r"([^:—-]{2,50})\s*[:—-]\s*(.+)",line)
        if m: chars.append({"name":m.group(1).strip(),"visual_identity":m.group(2).strip(),"reference_id":re.sub(r"[^a-z0-9]+","_",m.group(1).lower()).strip("_")})
    return chars

def parse_duration(text):
    m=re.search(r"(?i)(?:total length|duration|about)\s*:?\s*(?:(?:is|of|about)\s*)?(\d+(?:\.\d+)?)\s*(seconds?|secs?|s)\b",text)
    return float(m.group(1)) if m else None

def parse_aspect(text):
    m=re.search(r"\b(16:9|9:16|1:1)\b",text)
    return m.group(1) if m else "16:9"

def build_plan(brief):
    title=extract_title(brief); code,style,style_desc=choose_style(brief)
    scenes=extract_scenes(brief); chars=extract_characters(brief)
    narration=section(brief,"NARRATION")
    if not scenes:
        # Derive beat cards from narration lines/paragraphs without inventing plot facts.
        lines=[x.strip() for x in narration.splitlines() if x.strip()] or [x.strip() for x in brief.splitlines() if len(x.strip())>35]
        if not lines and brief.strip():
            lines=[brief.strip()]
        scenes=[{"number":i+1,"brief":f"Visualize this story beat faithfully: {line}"} for i,line in enumerate(lines[:12])]
    # User-approved project default: every new video is exactly 10 seconds.
    # Do not infer a longer runtime from source text; extend only after user review and approval.
    duration=10.0
    aspect=parse_aspect(brief)
    no_narration=[s["number"] for s in scenes if re.search(r"(?i)no narration|silent|end card",s["brief"])]
    mood="tense and dramatic" if re.search(r"(?i)thriller|tense|dark|mystery|fight|danger|suspense",brief) else "matched to the story's emotional arc"
    narration_words=len(re.findall(r"\b[\w'’-]+\b", narration)) if narration else 0
    narration_seconds=round(narration_words/2.35,1) if narration else 0
    end_card_match=re.search(r"(?i)hold\s+(\d+(?:\.\d+)?)\s*seconds?",brief)
    end_card_seconds=float(end_card_match.group(1)) if end_card_match else 0
    explicit_silence=sum(float(m.group(1)) for m in re.finditer(r"(?i)no narration[^\n]*?(?:~|about\s+)(\d+(?:\.\d+)?)\s*s",brief))
    minimum_timeline=round(narration_seconds+explicit_silence+end_card_seconds,1)
    timing_check=(f"Estimated narration plus specified silent holds/end card is at least {minimum_timeline}s versus a {duration}s target; flag for timing revision. Preserve every required line and hold; do not silently cut or rewrite." if minimum_timeline > duration else f"Estimated narration and specified holds total at least {minimum_timeline}s within the {duration}s target; allow additional pauses and transitions.") if narration else "No narration script detected."
    audio={"narration":"Use the supplied narration word-for-word; preserve line breaks as subtitle units." if narration else "Prepare narration only if requested; do not invent dialogue.","voice_direction":"Choose pace and delivery to fit the story; calculate spoken duration before locking the edit.","music":"Select or propose a licensed/owned music bed only when requested; shape intensity around story beats.","sound_effects":"Map requested diegetic effects to exact scene beats; avoid adding unrelated effects.","ambience":"Use restrained location ambience where it supports continuity.","mix":"Keep narration intelligible; duck music under speech; deliver separate stems where supported.","mood":mood,"silent_scene_numbers":no_narration,"narration_word_count":narration_words,"estimated_narration_seconds":narration_seconds,"explicit_silent_scene_seconds":round(explicit_silence,1),"end_card_hold_seconds":end_card_seconds,"estimated_minimum_timeline_seconds":minimum_timeline,"timing_check":timing_check}
    storyboard=[]
    fixed={}
    for sc in scenes:
        tm=re.search(r"\[(\d{2}):(\d{2})\s*[–-]\s*(\d{2}):(\d{2})\]",sc["brief"])
        if tm:
            start_seconds=int(tm.group(1))*60+int(tm.group(2))
            end_seconds=int(tm.group(3))*60+int(tm.group(4))
            if end_seconds>start_seconds: fixed[sc["number"]]=float(end_seconds-start_seconds)
        else:
            tm=re.search(r"(?i)(?:~|about\s+)(\d+(?:\.\d+)?)\s*s\b",sc["brief"])
            if tm and re.search(r"(?i)no narration|end card",sc["brief"]): fixed[sc["number"]]=float(tm.group(1))
    remaining=max(0.0,duration-sum(fixed.values()))
    flexible=[sc for sc in scenes if sc["number"] not in fixed]
    weights=[max(1,len(re.findall(r"\b[\w'-]+\b",sc["brief"]))) for sc in flexible]
    total_weight=sum(weights) or 1
    timing={sc["number"]:fixed[sc["number"]] for sc in scenes if sc["number"] in fixed}
    for sc,w in zip(flexible,weights): timing[sc["number"]]=remaining*w/total_weight
    for i,s in enumerate(scenes):
        storyboard.append({"scene":s["number"],"time_estimate_seconds":round(timing.get(s["number"],0),2),"visual_brief":s["brief"],"camera":"Choose framing and movement that clarify the action; vary shot scale while preserving screen direction.","motion":"Continuous motivated character/environment motion; avoid static slideshow frames.","audio_cue":"Follow the audio plan and supplied script timing."})
    outline=[f"Opening hook: establish the central danger, question or promise immediately.","Escalation: show the consequences and deepen the audience's understanding.","Turning point: reveal the key relationship, discovery or reversal.","Climax: stage the decisive conflict or emotional choice.","Ending: resolve or deliberately hold the final question, matching the supplied ending."]
    return {"schema_version":1,"director":"AI Cinematic Director","title":title,"status":"awaiting_user_approval","created_at":datetime.now(timezone.utc).isoformat(),"automatic_style_selection":{"mode":"automatic","style_code":code,"style_name":style,"style_direction":style_desc,"reason":"Selected from story keywords and narrative context; user may override manually."},"format":{"aspect_ratio":aspect,"target_duration_seconds":duration,"duration_is_estimate":True},"story_outline":outline,"characters":chars,"audio_plan":audio,"storyboard":storyboard,"narration_text":narration,"source_brief":brief,"generation_prompts_status":"locked_until_approval","production_safety":{"external_generation_started":False,"paid_services_require_separate_explicit_cost_approval":True,"external_upload_requires_explicit_approval":True,"reusable_audio_subtitles_not_auto_attached":True}}

def render_markdown(p):
    out=[f"# Production plan — {p['title']}","",f"**Status:** {p['status']}  ",f"**Auto-selected style:** {p['automatic_style_selection']['style_code']} — {p['automatic_style_selection']['style_name']}  ",f"**Format:** {p['format']['aspect_ratio']} · about {p['format']['target_duration_seconds']} seconds","","## Story outline"]
    out += [f"{i+1}. {x}" for i,x in enumerate(p['story_outline'])]
    out += ["","## Character reference sheets"]
    if p['characters']:
        out += [f"- **{c['name']}** (`{c['reference_id']}`): {c['visual_identity']}" for c in p['characters']]
    else: out.append("- No explicit character list detected; derive and present proposed references from the story before generation.")
    out += ["","## Audio plan"]+[f"- **{k.replace('_',' ').title()}:** {v}" for k,v in p['audio_plan'].items() if isinstance(v,str)]
    out += ["","## Storyboard"]
    for s in p['storyboard']: out.append(f"- **Scene {s['scene']}** (~{s['time_estimate_seconds']}s): {s['visual_brief']} Camera: {s['camera']} Motion: {s['motion']}")
    out += ["","**Timing check:** "+p["audio_plan"]["timing_check"],"","## Approval gate","No video generation, external upload, paid API call, or quota consumption starts at this stage.","After approval, run the approval command to unlock self-contained prompts for every scene."]
    return "\n".join(out)+"\n"

def approve(project):
    f=project/"production_plan.json"
    if not f.exists(): raise SystemExit(f"Missing {f}")
    p=json.loads(f.read_text(encoding="utf8"))
    p["status"]="approved_for_prompt_generation"; p["approved_at"]=datetime.now(timezone.utc).isoformat(); p["generation_prompts_status"]="unlocked"
    prompts=[]
    character_block="; ".join(f"{c['name']} [{c['reference_id']}]: {c['visual_identity']}" for c in p.get("characters",[])) or "Use only story-established original characters; keep each design consistent."
    for s in p["storyboard"]:
        prompts.append({"scene":s["scene"],"prompt":"Create one self-contained animated scene for the original film ‘%s’. Scene action: %s Global style: %s. Character reference identities: %s. Continuity: preserve faces, clothing, proportions, props, set geography, lighting logic and screen direction; do not redesign characters. Camera: %s. Motion: %s. Audio cue: %s. Exact target clip duration: %s seconds; generate exactly one 8-second clip. Aspect ratio: %s. Preserve any supplied narration/subtitle wording exactly; do not add dialogue, captions or plot facts not in the approved script."%(p['title'],s['visual_brief'],p['automatic_style_selection']['style_direction'],character_block,s['camera'],s['motion'],s['audio_cue'],s['time_estimate_seconds'],p['format']['aspect_ratio'])})
    p["scene_generation_prompts"]=prompts
    f.write_text(json.dumps(p,ensure_ascii=False,indent=2),encoding="utf8")
    (project/"scene_generation_prompts.md").write_text("# Scene generation prompts\n\n"+"\n\n".join(f"## Scene {x['scene']}\n\n{x['prompt']}" for x in prompts)+"\n",encoding="utf8")
    (project/"production_plan.md").write_text(render_markdown(p),encoding="utf8")
    print(f"Approved. Unlocked {len(prompts)} self-contained scene prompts in {project/'scene_generation_prompts.md'}")

def main():
    ap=argparse.ArgumentParser(description=__doc__); sub=ap.add_subparsers(dest="cmd",required=True)
    pl=sub.add_parser("plan",help="Create a plan; does not generate media"); pl.add_argument("--brief",required=True,help="Path to prompt/story text file"); pl.add_argument("--project",default="production")
    apv=sub.add_parser("approve",help="Unlock scene prompts after explicit approval"); apv.add_argument("--project",default="production"); apv.add_argument("--confirm",choices=["yes"],required=True)
    st=sub.add_parser("status"); st.add_argument("--project",default="production")
    a=ap.parse_args(); project=Path(a.project)
    if a.cmd=="plan":
        brief=Path(a.brief).read_text(encoding="utf8"); project.mkdir(parents=True,exist_ok=True); p=build_plan(brief)
        (project/"production_plan.json").write_text(json.dumps(p,ensure_ascii=False,indent=2),encoding="utf8")
        (project/"production_plan.md").write_text(render_markdown(p),encoding="utf8")
        print(f"Plan ready: {project/'production_plan.md'}\nStyle: {p['automatic_style_selection']['style_code']} — {p['automatic_style_selection']['style_name']}\nScenes: {len(p['storyboard'])}\nStatus: awaiting_user_approval. No media generated.")
    elif a.cmd=="approve": approve(project)
    else:
        f=project/"production_plan.json"
        if not f.exists(): raise SystemExit("No plan found")
        p=json.loads(f.read_text(encoding="utf8")); print(json.dumps({"title":p['title'],"status":p['status'],"style":p['automatic_style_selection'],"scenes":len(p['storyboard']),"prompts":p['generation_prompts_status']},ensure_ascii=False,indent=2))
if __name__=="__main__": main()
