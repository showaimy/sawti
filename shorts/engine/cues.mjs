// Writes the sound cues a scene asks for: build/cues.json
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { loadVideo } from './frame.mjs';

const v = await loadVideo(process.argv[2]);
const cues = (v.scene.cues ?? []).filter((c) => c.t < v.duration).sort((a, b) => a.t - b.t);
writeFileSync(path.join(v.folder, 'build/cues.json'), JSON.stringify({ duration: v.duration, loop: v.meta.kind === 'loop', music: { ...v.meta.music, sections: v.scene.sections }, cues }, null, 1));
