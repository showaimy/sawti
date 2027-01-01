# Making Scale Vertigo Shorts

The channel shows one astonishing true comparison per Short, at true scale. The owner has approved publishing finished videos on @scalevertigo without asking. Target: 10 a day, made as 2 per run, 5 runs a day.

Two good videos beat ten thin ones: YouTube stops paying and recommending channels that post repetitive, templated videos. If a video is not good enough, ship one and say why.

## The goal

**At least 3,000 SAR (800 USD) a month from YouTube**, set by the owner on 29 December 2026. The way there:
1. Get into the YouTube Partner Program: 1,000 subscribers and 20 million Shorts views in 90 days (the rule from 1 February 2027). That is about 222,000 views a day, so a few breakout videos matter far more than many average ones.
2. Stay above 10 million Shorts views every 90 days, which Shorts ad income needs from then on.

Reach it honestly: no bought views or subscribers, no engagement bait, no misleading titles, no reposts. Those get a channel removed.

## Learn before you make

At the start of a run, if the `to` time in `stats/week.json` is over 20 hours old, write the time into `stats/ask.txt`, push it, and wait up to 3 minutes for the "Channel numbers" workflow. Then read `stats/week.json` and compare videos of a similar age, by views per day since they were published:
- Make one video of the run on what is working: the same kind of question, hook or feeling as the strongest videos, with a new subject. Never the same topic or a reskin.
- Make the other an experiment, in a kind or hook style the channel has not tried.
- Drop a kind after three clearly weak videos. Under 48 hours or 5 videos of evidence is noise: do not conclude from it.

If `stats/watch.json` exists, read it too. `stayedPercent` low: the first second failed, so change the opening picture and line. `drops`: open that video's `folder`, find what was said and shown at those seconds, name the cause (a repeated idea, a still picture, a number without a picture, the answer given too early) and avoid it in this run's scripts. Say in the commit message which drop you fixed.

Write in the commit message which one was which and why.

## A video

`videos/<id>/` holds:
- `video.json`: voice, music and the script in beats. `[[shown|spoken]]` shows one thing in the captions and says another.
- `scene.mjs`: the picture, the sharp overlay, the sound cues and the music sections. A 2D video exports `draw`, `overlay`, `cues`, `sections`, `captions`, `shutter`.
- `scene.py`: only for 3D videos (`"renderer": "blender"`, `"fps": 30`); its `scene.mjs` then has no `draw`.
- `publish.json`: `title`, `description`, `tags`, `publishAt`. **Pushing it is what publishes the video.**

Learn the craft from `ocean-depth` and `trillion-dollars` (2D) and `water-ball` (3D). Shared code is in `engine/lib/` and `engine/bl/kit.py`. Add a helper there only when two videos need it.

## The bar

1. **True.** Every number comes from a primary or authoritative source (NASA, USGS, NOAA, a record body, a paper), checked in this run with a web search, two sources when they could disagree. List figures and sources at the top of `scene.mjs`. The picture uses the same numbers: if a thing is 3.2 times taller, it is drawn 3.2 times taller. If something cannot be to scale, say so on screen. No guesses, no "scientists say".
2. **Hook in the first second.** The first frame already shows the subject and movement, and the first line is under 9 words. No greeting, no "did you know".
3. **One idea that escalates**, one surprise near the end, and a last line that flows back into the first so it loops.
4. **18 to 38 seconds**, 45 to 95 spoken words, simple English, short sentences.
5. **Looks made, not generated.** Each video gets its own setting, palette, light and drawn subjects. Do not reskin the previous one. Subjects must be recognisable as silhouettes without their label.
6. **Readable on a phone.** Nothing important above y 120, below y 1560 or right of x 1000 between y 900 and 1560 (YouTube's buttons). Labels never overlap each other, the captions or the tape. The picture always moves.
7. **Show the thing.** Draw what the words name: say dinosaurs, show one. A chart, clock or bar with labels is not a video on its own, and the main picture changes at least every 3 seconds.
8. **One number at a time.** A readout must agree with the voice and the caption. `kola-borehole` showed "DEPTH 6,200 m" (the camera's depth) while the voice said 12,262 m: hide a gauge whenever it is not the point.
9. **Shots, not one long glide.** Plan 6 to 10 shots before drawing: a wide one for the scale, a low one looking up, a close one on a detail, a move past the subject. Neighbouring shots differ in angle or distance, and an action carries one into the next (what falls out of one shot lands in the next). Put something with a body in the scene, a person, animal or vehicle, and let it react or do something unexpected once: a small joke is welcome, a false size is not.
10. **Original.** No logos, characters, footage, music or images from elsewhere, except the public NASA maps already in `node_modules`. No real private people, tragedies as entertainment, politics, medical advice or gore.

## Topics

Check `videos/*/video.json` and `git log` first: never repeat a topic, and do not make two of the same kind in a run. Rotate: space, ocean, buildings, animals, microscopic, time, speed, money, energy, weather, geology, the human body, history.

Starters, to check like any other idea: how thin the crust is, the largest known star against the Sun, a neutron star over a city, the deepest hole ever drilled, a blue whale's heart, a grain of sand down to an atom, all of history as one day, the speed of light around the Earth, the tallest wave recorded, Olympus Mons against Everest, how high planes, balloons and satellites really fly, the largest dinosaur in a street, how much gold exists, the oldest living things as a timeline, a lightning bolt's length, the emptiness between galaxies, how deep the roots, mines and subways go, the fastest animal against machines.

## 2D or 3D

The owner wants the 3D look: make **one 3D video a day** if no 3D `publish.json` was pushed in the last 24 hours and no 3D render is still queued. The render takes about 2 hours on 16 machines, so never more than one per run. It happens on GitHub after your push and you do not wait for it, so its length is no reason to skip the day's 3D video. Give it a `publishAt` at least 4 hours away.

**Block it in grey first.** Build the whole 3D video with plain boxes, balls and cylinders at true size, with the final camera and timing, and render one frame in every 10 with `python engine/blender.py videos/<id> still 0 10 20 ... --samples 4 --scale 20`. Look at all of them in order against the script. Only when the shots, sizes and timing tell the story without materials, add detail, materials and light.
 Choose it when light and volume are the point: planets, water, buildings in haze, animals. Use instancing, PBR materials, ray tracing, subdivision surfaces, emission, volumetric light, Rayleigh scattering, motion blur, quaternion camera moves and ACES tone mapping where they serve the shot; feather groom and inverse kinematics only for animals. Aim for under 60 seconds a frame on a 4-core machine, and measure a still before pushing.

## Steps

From `shorts/`:

1. `npm ci`, `pip install -r requirements.txt`, `python engine/setup.py` (the voice model). For 3D also `python engine/get_blender.py`.
2. Research four topics, not two: when the sources of one disagree, take the next, so the run still ships two good videos. Write ten titles and five first lines for each chosen topic, of different kinds (a question, a contrast, a dare, a wrong belief put right, a plain number), and keep the strongest true one. Then write the script. Read it aloud in your head: would a stranger keep watching at second 3, 8 and 15?
3. `python engine/voice.py videos/<id>`; for 3D then `python engine/blender.py videos/<id> prepare`; then `node engine/cues.mjs videos/<id>`, `python engine/audio.py videos/<id>`, `python engine/listen.py videos/<id>`.
4. `node engine/still.mjs videos/<id> 0 1 2.5 ...`: at least 12 moments, including every beat and the middle of every fast move, then **open `build/still.png` and look at it**. Fix overlaps, empty frames, wrong scale and unreadable subjects. Repeat until a critical stranger would find nothing. For 3D, render stills first with `python engine/blender.py videos/<id> still F ...`.
5. `node --test tests/*.mjs`. Then, for a 2D video, `node engine/render.mjs videos/<id> --draft` and `node engine/check.mjs videos/<id>`: the same gate as the publishing workflow, with the times of any fault. **Never push a `publish.json` that has not passed it.** The usual failure is a picture that stands still for 0.4 s, often under a label or at the end: keep the camera creeping or the subject moving in every hold, right to the last frame.
6. Write `publish.json`. The title is under 60 characters, specific and true, and different from every earlier title. The description has 2 or 3 sentences, the sources with links, "Narration: AI voice.", and up to 3 hashtags. Take `publishAt` from `node engine/slots.mjs 2`.
7. Commit and push to `claude/focused-dirac-mh8vn8` (pull with rebase first). The "Publish Shorts" workflow renders the video, checks it with `engine/check.mjs`, uploads it and commits `published.json`.

A 3D camera must never pass through an object or stand still: make `scene.py` stop with an error if it does, let every hold creep, and look at a low-resolution still in the middle of every move. To see a finished render, push `review.json` with its run id and video id; the frames land on the branch `claude/review`.

If the sandbox cannot download the voice model or Blender, do not publish blind: say exactly what was blocked in the final message and stop.

## Before starting new work

A push only renders the videos whose `publish.json` it adds or changes, so to retry a video, change its `publish.json` (a new `publishAt` will do).

Look at the latest "Publish Shorts" runs and at every folder with a `publish.json` but no `published.json`. If one failed, fix that first; it counts as one of the run's videos. If more than 6 are waiting, make none and say so.

Never read, print or change the YouTube secrets, never upload outside the workflow, never weaken `check.mjs` or the channel check to get a video through, and never open a pull request.
