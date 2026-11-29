# Original project prompt (what-if-spinning), 2026-11-26T12:43:34.745Z UTC

Verbatim user text from the Claude Code transcript (system reminders removed).

````text
# PROJECT: WHAT IF YOU COULDN'T STOP SPINNING?
## Minecraft 3D Animated YouTube Shorts

Buat video animasi 3D Minecraft berdasarkan script di bawah ini.

Gunakan seluruh metodologi yang terdapat di:

`C:\Users\Administrator\Desktop\CLAUDE - IBRA\MINECRAFT-ANIMATOR\prompt.md`

**WAJIB mengikuti bagian B dari prompt.md.**

Proyek referensi yang sudah jadi:

`C:\Users\Administrator\Desktop\CLAUDE - IBRA\MINECRAFT-ANIMATOR\nobody-leaves\`

Reuse engine dan sistem animasinya. Jangan membuat engine baru dari nol.

Gunakan Three.js voxel renderer, Playwright headless rendering, dan seluruh sistem karakter, kamera, lighting, world meshing, serta audio yang sudah tersedia dalam proyek referensi.

---

# 1. PROJECT SETTINGS

**ASET**

- Main Character Skin: `C:\Users\Administrator\Desktop\CLAUDE - IBRA\MINECRAFT-ANIMATOR\skin-hanss.png`
- Other Character Skins: Tidak ada. Gunakan vanilla Minecraft Villager, Chicken, dan environment assets.
- Resource Pack: `C:\Users\Administrator\Desktop\CLAUDE - IBRA\MINECRAFT-ANIMATOR\FreshAnimations_v1.11.2_26.1+`

**VIDEO SETTINGS**

- Format: 9:16 (1080x1920)
- Frame rate: 30 FPS
- Target duration: 48 seconds
- Total frames: 1440
- Renderer: Three.js
- Render method: Playwright headless
- Output: MP4 (H.264)
- Visual style: Minecraft vanilla aesthetic + exaggerated cartoon physics.
- Camera style: Cinematic, dynamic, smooth tracking and carefully composed shots.

**VOICEOVER**

- Engine: Kokoro local TTS
- Voice: Kasih 3–4 sampel suara terlebih dahulu.
- Language: English (American)
- Suggested voices: am_onyx, am_adam, bm_lewis, am_echo.
- Delivery: Energetic, slightly sarcastic, natural YouTube Shorts narrator.
- Voice speed: Natural conversational speed. Do not rush or compress the narration.
- Generate one WAV file per narration line after voice approval.

**ENVIRONMENT SETTINGS**

- Time: Daytime.
- Weather: Clear sky.
- Main location: Plains biome.
- Secondary location: Minecraft plains village.
- Lighting: Bright natural daylight with soft shadows.
- Ground: Vanilla grass blocks.
- Environment: Vanilla Minecraft trees, flowers, village houses, paths, and vegetation.
- Character facial expression: Highly expressive, exaggerated cartoon reactions.

---

# 2. MAIN ANIMATION MECHANIC: CONTINUOUS SPINNING

This is the central mechanic of the entire video.

Main Character suddenly loses the ability to stop rotating.

The character must continuously spin around the vertical Y-axis throughout the main sequence.

Rotation speed increases progressively as the story develops.

## Rotation speed timeline

| Timestamp | RPM | Rotations/Second |
|---|---:|---:|
| 00:00 | 0 | 0 |
| 00:04 | 30 | 0.5 |
| 00:10 | 90 | 1.5 |
| 00:16 | 150 | 2.5 |
| 00:23 | 240 | 4 |
| 00:30 | 480 | 8 |
| 00:35 | 900 | 15 |
| 00:38 | 1200 | 20 |
| 00:43 | 0 | 0 |
| 00:48 | 0 | 0 |

### Technical requirements

1. Rotation speed must use smooth acceleration curves between keyframes.
2. Never instantly jump from one RPM value to another.
3. Rotation must remain consistent around the vertical Y-axis.
4. Use delta time to calculate rotation, not frame-dependent increments.
5. Implement a reusable rotation controller so the speed can be controlled from story.js.
6. Make the character's head, arms, and legs respond to rotational momentum.
7. Avoid a stiff character that looks like a single rotating object.
8. At high speeds, use motion blur, rotational trails, and particles.
9. The character's silhouette must remain recognizable at maximum speed.
10. At 00:43, the character must completely stop rotating.

**IMPORTANT:** The final twist must be achieved by rotating the environment around the stationary Main Character, NOT by rotating the character again.

The environment rotation must be visually convincing and smoothly animated.

---

# 3. PRODUCTION WORKFLOW

Before production:

1. Inspect the existing nobody-leaves project.
2. Read prompt.md and follow its methodology.
3. Check all required assets and existing engine capabilities.
4. Validate the Main Character skin.
5. Inspect the existing actor rig, camera system, and rendering pipeline.
6. Identify whether the existing engine can support high-speed spinning, tornado particles, and environment rotation.
7. Report any technical limitations before making changes.

Then provide:

- Short production plan.
- Scene and asset requirements.
- Animation implementation plan.
- Camera implementation plan.
- Special effects implementation plan.
- Audio implementation plan.
- Any additional assets or systems required.

**DO NOT START PRODUCTION UNTIL I APPROVE THE PLAN.**

If the animation cannot fit into 48 seconds, explain the problem and suggest adjustments. Never silently remove important scenes.

---

# 4. FULL ANIMATION SCRIPT

## TITLE: WHAT IF YOU COULDN'T STOP SPINNING?

Total duration: 48 seconds.

Main Character: Main Character.

### SHOT 01 — THE FIRST SPIN
**Time: 00:00–00:04**
**Rotation: 0 → 30 RPM**

CAMERA:
- Medium-wide shot.
- Eye-level camera.
- Slightly low angle.
- Static camera.
- Main Character positioned in the center.

SCENE:

Main Character stands peacefully in an open grassy area.

They look around, stretch their arms, and casually take one step forward.

Suddenly, their entire body spins 360 degrees without warning.

They stop for a brief moment, looking confused.

Then they spin again.

ANIMATION:
- Begin with natural idle animation.
- At approximately 2 seconds, initiate the first 360-degree rotation.
- First rotation should be relatively slow.
- Head slightly lags behind the body.
- Arms move slightly outward due to inertia.
- Main Character looks confused after the rotation.

VOICEOVER:
"What if you suddenly couldn't stop spinning?"

SOUND:
- Birds chirping.
- Sudden cartoon whoosh.
- Short record scratch after the first spin.

TRANSITION:
Quick cut as Main Character begins spinning again.

---

### SHOT 02 — THE TREE INCIDENT
**Time: 00:04–00:10**
**Rotation: 30 → 90 RPM**

CAMERA:
- Medium shot.
- Side angle.
- Slight camera tracking following the character.
- Keep the tree visible in the composition.

SCENE:

Main Character panics and tries grabbing a nearby tree to stop themselves.

Their hands grab the trunk tightly, but their body keeps spinning around it.

The tree starts shaking violently.

Main Character spins faster and faster until the entire tree gets ripped out of the ground.

They continue spinning while holding the uprooted tree.

They briefly look at the tree in disbelief.

ANIMATION:
- Arms reach toward the tree.
- Both hands grip the trunk.
- Legs swing outward due to rotational momentum.
- Body rotation gradually increases.
- Tree bends progressively.
- Roots and dirt particles appear.
- Tree suddenly gets pulled out of the ground.
- Main Character keeps spinning without interruption.

ENVIRONMENT:
- Leaves shake.
- Dirt particles scatter.
- Small grass blocks get displaced.
- Tree trunk follows the pulling force.

VOICEOVER:
"At first, you wouldn't think much of it. You'd try grabbing a tree, but that wouldn't help."

SOUND:
- Footsteps.
- Wood creaking.
- Increasing spinning whoosh.
- Loud tree cracking.
- Dirt explosion.

TRANSITION:
Match cut from Main Character spinning around the tree to spinning on the ground.

---

### SHOT 03 — SITTING DOESN'T HELP
**Time: 00:10–00:16**
**Rotation: 90 → 150 RPM**

CAMERA:
- Low-angle medium shot.
- Follow with a close-up.
- Camera tracks the character horizontally.

SCENE:

Main Character decides to sit down and wait for the spinning to stop.

They drop onto the grass.

Instead of stopping, their body tilts sideways and starts spinning like a giant spinning top.

Their legs stick outward, and they begin sliding across the ground.

They desperately try to grab the grass, leaving a long trail behind them.

ANIMATION:
- Main Character drops into a sitting position.
- Body gradually tips sideways.
- Legs extend outward.
- Rotation speed increases.
- Arms desperately scratch the ground.
- Head remains slightly tilted due to rotational momentum.

ENVIRONMENT:
- Grass particles scatter.
- Dirt trail forms behind the character.
- Small blocks get displaced.

VOICEOVER:
"You'd try sitting down, but you'd just spin faster."

SOUND:
- Body impact.
- Spinning top sound.
- Grass scraping.
- Cartoon sliding whistle.

TRANSITION:
Main Character spins past the camera, creating a motion-blur wipe.

---

### SHOT 04 — EVEN EATING IS IMPOSSIBLE
**Time: 00:16–00:23**
**Rotation: 150 → 240 RPM**

CAMERA:
- Medium close-up.
- Front-facing camera.
- Slight dolly-in.
- Table and food visible in the foreground.

SCENE:

Main Character somehow manages to stand next to a small table.

They see a delicious steak and try to eat it.

They grab a fork and slowly bring it toward their mouth.

But their spinning body throws the fork away.

They try again.

The steak flies into the air, followed by the plate, fork, and table.

Main Character stares at the floating food while continuing to spin.

A chicken casually walks into frame and eats the steak.

ANIMATION:
- Main Character reaches for the fork.
- Rotational movement interrupts their hand.
- Fork flies away.
- Main Character tries again.
- Steak launches upward.
- Character follows the food with their eyes.
- Chicken casually enters and eats the steak.

ENVIRONMENT:
- Plate spins through the air.
- Fork flies past the camera.
- Table gets pushed away.
- Food follows exaggerated curved trajectories.

VOICEOVER:
"Even eating would become impossible."

SOUND:
- Plate and fork clinking.
- Cartoon boing.
- Food flying whoosh.
- Chicken clucking.

TRANSITION:
Chicken looks upward as Main Character's spinning accelerates.

---

### SHOT 05 — THE TAKEOFF
**Time: 00:23–00:30**
**Rotation: 240 → 480 RPM**

CAMERA:
- Low-angle shot looking upward.
- Camera tilts upward.
- Smooth tracking shot following Main Character.
- Slight camera shake as they take off.

SCENE:

Main Character's spinning becomes ridiculously fast.

Their feet slowly lift off the ground.

They look down in confusion.

A second later, they are completely airborne.

They start flying uncontrollably across the landscape like a human helicopter.

Their arms and legs become a circular blur.

ANIMATION:
- Increase rotational speed continuously.
- Feet gradually leave the ground.
- Body tilts forward.
- Arms extend outward.
- Main Character rises rapidly.
- Small debris starts getting pulled toward them.
- Legs and arms react to airflow.

ENVIRONMENT:
- Grass bends outward.
- Dirt particles lift from the ground.
- Leaves and small objects get pulled into the air.

VOICEOVER:
"And before you knew it, you'd be spinning so fast that you'd literally start flying."

SOUND:
- Rising pitch spinning sound.
- Increasing wind.
- Powerful takeoff whoosh.
- Dirt particles scattering.

TRANSITION:
Camera follows Main Character flying directly toward the village.

---

### SHOT 06 — HUMAN TORNADO
**Time: 00:30–00:38**
**Rotation: 480 → 1200 RPM**

CAMERA:
First camera:
- Wide establishing shot.
- Slightly elevated angle.
- Show the entire village.

Second camera:
- Fast tracking shot following Main Character.
- Dynamic camera movement.
- Short orbit around the tornado.

SCENE:

Main Character flies directly into a village.

Their spinning creates a massive tornado.

Villagers run in every direction.

One villager's hat flies away.

The roofs of houses get ripped off.

A chicken gets sucked into the tornado and starts orbiting Main Character.

Main Character passes through the village, completely unaware of the destruction.

The spinning reaches maximum speed.

ANIMATION:
- Main Character spins at maximum speed.
- Arms and legs extend outward.
- Body becomes a circular motion blur.
- Villagers run with exaggerated panic.
- Chicken gets pulled into the air.
- Chicken circles Main Character repeatedly.
- Main Character's eyes look terrified.

ENVIRONMENT:
- Roof blocks detach progressively.
- Leaves and debris swirl around.
- Wooden structures break apart.
- Villagers and small objects get pulled toward the tornado.
- Dust and particles create a visible tornado silhouette.

VOICEOVER:
"Soon, you'd become a human tornado, destroying everything in your path."

SOUND:
- Powerful tornado wind.
- Villager panic sounds.
- Wooden structures breaking.
- Chicken clucking rapidly.
- Flying debris impacts.

TRANSITION:
At maximum speed, Main Character suddenly loses control and crashes into the ground.

---

### SHOT 07 — FINALLY, PEACE
**Time: 00:38–00:43**
**Rotation: 1200 → 0 RPM**

CAMERA:
- Wide shot showing the impact.
- Camera follows the falling character.
- Slow dolly-in after the crash.
- End on a medium shot.

SCENE:

Main Character crashes into the grass.

A massive dust cloud appears.

Everything becomes silent.

The dust slowly clears.

Main Character lies on their back, completely motionless.

Little stars circle their head.

They slowly stand up.

They realize they are finally not spinning.

They smile and give the camera a thumbs-up.

ANIMATION:
- Fast downward movement.
- Heavy ground impact.
- Rotation progressively decelerates.
- Body lands on the ground.
- Dust particles appear.
- Character remains motionless.
- Head moves slightly with a dizzy expression.
- Slow standing animation.
- Relieved smile.
- Thumbs-up gesture.

VOICEOVER:
"But just when you thought it was finally over..."

SOUND:
- Heavy impact.
- Sudden complete silence.
- Soft birds chirping.
- Tiny sparkle sound.

TRANSITION:
Hold the camera still briefly before revealing the twist.

---

### SHOT 08 — THE FINAL TWIST
**Time: 00:43–00:48**
**Character Rotation: 0 RPM**

CAMERA:

First camera:
- Medium close-up.
- Static camera.
- Main Character facing the camera.

Second camera:
- Extreme wide shot.
- Rapid camera pullback.
- Reveal the surrounding landscape.

SCENE:

Main Character smiles at the camera.

Suddenly, a nearby tree moves sideways.

Main Character looks confused.

The clouds begin rotating.

The sun moves across the sky unnaturally fast.

The entire landscape starts spinning around Main Character.

Main Character remains completely still.

Their smile slowly disappears.

They look directly at the camera.

The camera pulls back rapidly, revealing the entire Minecraft world rotating around them like a giant spinning wheel.

Cut to black.

ANIMATION:
- Main Character stands completely still.
- Head slowly turns toward the moving tree.
- Eyes widen.
- Smile gradually disappears.
- Character looks directly at the camera.
- No character rotation whatsoever.

ENVIRONMENT:
- Trees rotate around the central character.
- Clouds rotate in the opposite direction for exaggerated visual comedy.
- Sun and sky movement accelerate.
- Entire landscape rotates as one continuous environmental movement.
- Maintain Main Character as the stationary focal point.

VOICEOVER:
"You realize the entire world is spinning around you."

SOUND:
- Low rumbling sound.
- Gradually increasing spinning whoosh.
- Deep cinematic impact.
- Record scratch.
- Complete silence.

END.

---

# 5. SPECIAL TECHNICAL IMPLEMENTATION

The following elements require special attention.

## A. Character spinning

Create a dedicated rotation controller for Main Character.

Do not simply rotate the character model without considering its rig.

The rotation system must support:
- Smooth RPM interpolation.
- Character orientation.
- Secondary motion.
- Rotation-induced arm and leg movement.
- Ground contact and collision handling.
- Smooth transition from ground rotation to airborne rotation.
- Smooth deceleration during the crash.

## B. Human tornado

Create a custom tornado effect using Three.js.

Requirements:
- Rotating dust particles.
- Leaves and grass particles.
- Flying blocks and debris.
- Curved particle trajectories around Main Character.
- Increasing particle velocity based on RPM.
- A visible tornado silhouette.
- Minecraft block-style particles.

Avoid generic realistic smoke that does not match Minecraft's visual style.

## C. Environment destruction

The village destruction must be staged and controlled.

Do not destroy random blocks without visual purpose.

Prioritize:
- Roof blocks flying away.
- Leaves and vegetation being pulled upward.
- Chicken orbiting the tornado.
- Villagers running away.
- Dust and debris.

## D. Final world rotation

This is the most important technical challenge.

Main Character must remain completely stationary at 0 RPM.

The surrounding environment must rotate around the character.

Requirements:
- Smooth rotation of the world environment.
- Preserve Main Character's screen position.
- Keep the character's feet grounded.
- Rotate landscape, trees, houses, and surrounding objects coherently.
- Animate clouds and sky separately.
- Use camera pullback to reveal the scale of the effect.

Do not rotate the entire scene in a way that also rotates the camera or Main Character.

Plan the scene hierarchy carefully to achieve this.

---

# 6. AUDIO PRODUCTION

Use the existing Kokoro local TTS workflow.

First provide 3–4 voice samples.

Do not generate the complete narration before I approve a voice.

After approval:
- Generate separate WAV files for every narration line.
- Save audio files in the existing audio directory.
- Record exact durations in vo.json.
- Synchronize VO timestamps with the scene timeline.
- Keep VO and mix.py timestamps consistent.
- Add light reverb only where appropriate.
- Mix music and sound effects around the narration.
- Final audio target: loudnorm I=-14 LUFS, TP=-1.5 dB.

## FULL VOICEOVER

1. "What if you suddenly couldn't stop spinning?"
2. "At first, you wouldn't think much of it. You'd try grabbing a tree, but that wouldn't help."
3. "You'd try sitting down, but you'd just spin faster."
4. "Even eating would become impossible."
5. "And before you knew it, you'd be spinning so fast that you'd literally start flying."
6. "Soon, you'd become a human tornado, destroying everything in your path."
7. "But just when you thought it was finally over..."
8. "You realize the entire world is spinning around you."

---

# 7. QUALITY ASSURANCE

Follow the existing QA methodology from prompt.md.

In addition, verify:

- [ ] Main Character skin is correctly loaded.
- [ ] Main Character is consistently named and referenced as Main Character.
- [ ] Rotation speed matches the timeline.
- [ ] RPM interpolation is smooth.
- [ ] No rotation jitter or animation stuttering.
- [ ] No character body parts detach or clip unexpectedly.
- [ ] Tree interaction looks physically convincing.
- [ ] Food and table interactions are properly animated.
- [ ] Takeoff has convincing acceleration.
- [ ] Tornado particles follow coherent trajectories.
- [ ] Chicken follows a controlled orbit.
- [ ] Villagers react naturally.
- [ ] Camera framing is correct for 9:16.
- [ ] Main Character remains readable during fast rotation.
- [ ] Crash animation decelerates correctly.
- [ ] Main Character remains completely stationary during the final twist.
- [ ] Environment rotation does not rotate the camera or Main Character.
- [ ] Voiceover is synchronized.
- [ ] No audio clipping.
- [ ] Final render is exactly 48 seconds.
- [ ] Final video is 1080x1920 at 30 FPS.

---

# 8. COMMUNICATION RULES

1. First inspect the project and assets.
2. Report a concise production plan.
3. Identify any limitations or additional requirements.
4. Ask for approval before editing or producing anything.
5. Provide voice samples before generating full narration.
6. Render stills and contact sheets for review.
7. Fix visual and animation issues before final rendering.
8. Never claim something has been tested if it has not.
9. Do not delete existing project files or overwrite the nobody-leaves reference project.
10. Reuse the existing engine and maintain clean project structure.

**FINAL GOAL:**

Create a highly entertaining, absurd, professionally animated Minecraft 3D YouTube Short.

The animation must have smooth character movement, convincing physics, expressive acting, creative camera work, escalating visual comedy, and a strong unexpected ending.

Prioritize animation quality and comedic timing over unnecessary visual effects.

**IMPORTANT: Begin with project inspection and a production plan. Do not start production until I approve.**
````
