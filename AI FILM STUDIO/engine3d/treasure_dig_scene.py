#!/usr/bin/env python3
"""Create a 10-second cinematic 3D scene: a man digs and tosses soil while searching for treasure."""
import bpy, math, os
from mathutils import Vector

def mat(name, color, rough=0.8, metallic=0.0):
    m=bpy.data.materials.new(name); m.diffuse_color=(*color,1)
    m.use_nodes=True; bs=m.node_tree.nodes.get("Principled BSDF")
    bs.inputs["Base Color"].default_value=(*color,1); bs.inputs["Roughness"].default_value=rough
    bs.inputs["Metallic"].default_value=metallic
    return m

def uv(name, loc, scale, material, parent=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, location=loc)
    o=bpy.context.object; o.name=name; o.scale=scale; o.data.materials.append(material)
    if parent: o.parent=parent; o.matrix_parent_inverse.identity()
    return o

def cyl_between(name, a, b, radius, material, parent=None, vertices=16):
    a,b=Vector(a),Vector(b); d=b-a
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=d.length, location=(a+b)/2)
    o=bpy.context.object; o.name=name; o.rotation_mode="QUATERNION"
    o.rotation_quaternion=d.to_track_quat("Z","Y"); o.data.materials.append(material)
    if parent: o.parent=parent; o.matrix_parent_inverse.identity()
    return o

def key(o, frame, loc=None, rot=None):
    if loc is not None: o.location=loc; o.keyframe_insert(data_path="location",frame=frame)
    if rot is not None: o.rotation_euler=rot; o.keyframe_insert(data_path="rotation_euler",frame=frame)

def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    scene.render.engine="BLENDER_EEVEE"
    scene.eevee.taa_render_samples=16
    scene.render.resolution_x=1080; scene.render.resolution_y=1920
    scene.render.resolution_percentage=100; scene.render.fps=30
    scene.frame_start=1; scene.frame_end=300
    scene.render.image_settings.file_format="FFMPEG"
    scene.render.ffmpeg.format="MPEG4"; scene.render.ffmpeg.codec="H264"
    scene.render.ffmpeg.constant_rate_factor="MEDIUM"; scene.render.ffmpeg.ffmpeg_preset="GOOD"
    scene.render.filepath=os.path.abspath("output/treasure_dig_10s.mp4")
    os.makedirs("output",exist_ok=True)
    scene.view_settings.view_transform="Standard"
    scene.view_settings.look="Medium High Contrast"

    soil=mat("Warm ochre soil",(0.28,0.14,0.055))
    soil_hi=mat("Fresh loose soil",(0.43,0.24,0.10))
    dark=mat("Deep hole",(0.045,0.025,0.012))
    skin=mat("Warm skin",(0.48,0.27,0.16))
    shirt=mat("Dusty blue shirt",(0.055,0.18,0.30))
    pants=mat("Dark work trousers",(0.07,0.09,0.12))
    boots=mat("Leather boots",(0.045,0.025,0.015))
    hair=mat("Dark hair",(0.035,0.022,0.012))
    wood=mat("Shovel wooden handle",(0.30,0.13,0.045))
    steel=mat("Shovel steel",(0.32,0.38,0.42),0.32,0.75)
    rock=mat("Pebbles",(0.18,0.15,0.12))
    gold=mat("Buried gold glint",(0.95,0.55,0.06),0.22,0.7)

    # Ground and shallow excavation, framed clearly in a vertical composition.
    bpy.ops.mesh.primitive_plane_add(size=30, location=(0,0,0)); ground=bpy.context.object
    ground.name="Dry earth ground"; ground.data.materials.append(soil)
    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=0.82, depth=0.025, location=(0.42,0.02,0.018))
    hole=bpy.context.object; hole.name="Dark shallow digging hole"; hole.scale.y=0.72; hole.data.materials.append(dark)
    # Irregular loose soil mounds beside the hole.
    for i,(x,y,s) in enumerate([(-.45,.05,.55),(.95,.28,.43),(.1,.7,.34),(-.85,.42,.28)]):
        uv("Loose soil mound %02d"%i,(x,y,.08),(s,s*.62,.18),soil_hi)

    # Character root, leaning forward as he digs.
    root=bpy.data.objects.new("Digger_Root",None); scene.collection.objects.link(root)
    root.location=(-0.95,-0.05,0)
    # Legs and boots.
    for side,x in [("L",-0.20),("R",0.20)]:
        cyl_between("Trousers_"+side,(x,0,.72),(x+(.04 if side=="L" else -.04),0,.18),.105,pants,root)
        uv("Boot_"+side,(x,-.10,.12),(.16,.28,.11),boots,root)
    # torso and head, with neck.
    uv("Torso",(0,0,1.05),(.34,.22,.52),shirt,root)
    cyl_between("Neck",(0,0,1.43),(0,0,1.57),.085,skin,root)
    uv("Head",(0,-.005,1.72),(.24,.22,.30),skin,root)
    uv("Hair",(0,.015,1.94),(.25,.22,.13),hair,root)
    # Nose facing toward the hole (+X).
    uv("Nose",(.235,-.04,1.72),(.08,.065,.055),skin,root)
    # Bent arms: pivot points at shoulders; shovel held in both hands.
    shoulderL=bpy.data.objects.new("Left_Shoulder",None); scene.collection.objects.link(shoulderL); shoulderL.parent=root; shoulderL.location=(-.27,0,1.35)
    shoulderR=bpy.data.objects.new("Right_Shoulder",None); scene.collection.objects.link(shoulderR); shoulderR.parent=root; shoulderR.location=(.27,0,1.35)
    cyl_between("Upper_arm_L",(0,0,0),(.28,-.02,-.28),.075,shirt,shoulderL)
    cyl_between("Forearm_L",(.28,-.02,-.28),(.48,-.05,-.46),.06,skin,shoulderL)
    cyl_between("Upper_arm_R",(0,0,0),(.28,.02,-.28),.075,shirt,shoulderR)
    cyl_between("Forearm_R",(.28,.02,-.28),(.48,.05,-.46),.06,skin,shoulderR)

    # Shovel: long wooden shaft and broad metal spade, parented to the right hand pivot.
    tool=bpy.data.objects.new("Shovel_Rig",None); scene.collection.objects.link(tool)
    tool.parent=shoulderR; tool.location=(.47,.0,-.46); tool.rotation_mode="XYZ"
    cyl_between("Shovel_Handle",(0,0,-.02),(.0,0,-.92),.035,wood,tool)
    blade=uv("Shovel_Blade",(0,0,-.99),(.17,.045,.22),steel,tool)
    blade.rotation_euler[1]=math.radians(8)
    # Small soil clods animate from the spade toward the right-hand pile.
    for i in range(9):
        x0=.42+(i%3)*.055; y0=-.12+(i%2)*.10; z0=.35+(i%4)*.035
        clod=uv("Flying soil clod %02d"%i,(x0,y0,z0),(.045,.04,.035),soil_hi)
        f0=35+i*5; f1=f0+22; f2=f0+48
        key(clod,f0,(x0,y0,z0)); key(clod,f1,(1.20+(i%3)*.10,y0+.15,.95+(i%4)*.08))
        key(clod,f2,(1.45+(i%3)*.08,y0+.20,.12))
    # Digging rhythm: repeated shovel lift, thrust into earth, and toss.
    poses=[(1,(.08,0,.0)),(38,(.52,0,-.18)),(72,(.10,0,.08)),
           (112,(.55,0,-.20)),(146,(.10,0,.08)),(186,(.50,0,-.18)),
           (220,(.08,0,.06)),(260,(.42,0,-.12)),(300,(.08,0,.02))]
    for fr,rot in poses:
        key(tool,fr,rot=rot)
        key(shoulderL,fr,rot=(rot[0]*.55,0,rot[2]*.4))
        key(shoulderR,fr,rot=(rot[0],0,rot[2]))
    # Subtle body weight shift synced to the digging motion.
    for fr,dx in [(1,0),(38,.04),(72,-.015),(112,.04),(146,-.015),(186,.04),(220,-.015),(260,.03),(300,0)]:
        key(root,fr,loc=(-.95+dx,-.05,0))
    # A tiny gold glimmer is barely exposed at the bottom in the final second,
    # hinting at a possible find without changing the action into a reveal.
    nugget=uv("Partly buried gold glint",(.42,-.02,.055),(.11,.07,.045),gold)
    nugget.hide_render=True; nugget.keyframe_insert(data_path="hide_render",frame=1)
    nugget.hide_render=True; nugget.keyframe_insert(data_path="hide_render",frame=265)
    nugget.hide_render=False; nugget.keyframe_insert(data_path="hide_render",frame=280)
    nugget.hide_render=False; nugget.keyframe_insert(data_path="hide_render",frame=300)

    # Pebbles and dirt texture accents.
    for i in range(18):
        x=-1.5+(i%6)*.48; y=-.55+(i//6)*.52
        uv("Pebble_%02d"%i,(x,y,.035),(.045,.035,.025),rock)

    world=bpy.data.worlds.new("Warm dusk world"); scene.world=world; world.use_nodes=True
    world.node_tree.nodes["Background"].inputs["Color"].default_value=(0.16,.20,.27,1)
    world.node_tree.nodes["Background"].inputs["Strength"].default_value=.45
    sun_data=bpy.data.lights.new("Late afternoon sun","SUN"); sun_data.energy=2.0
    sun=bpy.data.objects.new("Late afternoon sun",sun_data); scene.collection.objects.link(sun)
    sun.rotation_euler=(math.radians(28),math.radians(-25),math.radians(-32))
    area_data=bpy.data.lights.new("Soft camera fill","AREA"); area_data.energy=520; area_data.shape="DISK"; area_data.size=5
    area=bpy.data.objects.new("Soft camera fill",area_data); scene.collection.objects.link(area)
    area.location=(-3,-4,5); area.rotation_euler=(Vector((0,0,1))-area.location).to_track_quat("-Z","Y").to_euler()

    cam_data=bpy.data.cameras.new("Portrait cinematic camera"); cam=bpy.data.objects.new("Portrait cinematic camera",cam_data)
    scene.collection.objects.link(cam); cam.location=(3.7,-8.5,3.1)
    target=Vector((-.1,0,1.02)); cam.rotation_euler=(target-cam.location).to_track_quat("-Z","Y").to_euler()
    cam_data.lens=55; scene.camera=cam
    # Depth of field keeps the digger and shovel dominant.
    cam_data.dof.use_dof=True; cam_data.dof.focus_object=root; cam_data.dof.aperture_fstop=5.6
    scene.frame_set(1)
    print("TREASURE_DIG_SCENE_READY",bpy.app.version_string)
    bpy.ops.render.render(animation=True)
    print("TREASURE_DIG_MP4_COMPLETE",scene.render.filepath)

if __name__=="__main__": main()
