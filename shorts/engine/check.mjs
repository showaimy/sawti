// The last gate before a video goes public: stops on black or frozen picture, silence, wrong loudness, size or length.
// usage: node engine/check.mjs videos/<id>
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const id = JSON.parse(readFileSync(path.join(process.argv[2], 'video.json'), 'utf8')).id;
const file = path.resolve(import.meta.dirname, `../out/${id}.mp4`);
const run = (cmd, args) => {
  const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Error(`${cmd} failed: ${r.error ?? r.stderr.slice(-400)}`);
  return r;
};

const info = JSON.parse(run('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file]).stdout);
const v = info.streams.find((s) => s.codec_type === 'video'), seconds = +info.format.duration;
const log = run('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-vf', 'blackdetect=d=0.05:pix_th=0.05,freezedetect=n=-62dB:d=0.4',
  '-af', 'ebur128=peak=true,silencedetect=n=-50dB:d=0.8', '-f', 'null', '-']).stderr;
const summary = log.slice(log.lastIndexOf('Summary:'));
const loud = +summary.match(/I:\s+(-?[\d.]+) LUFS/)?.[1], peak = +summary.match(/Peak:\s+(-?[\d.]+) dBFS/)?.[1];

const bad = [];
if (v?.width !== 1080 || v?.height !== 1920) bad.push(`the picture is ${v?.width}x${v?.height}`);
if (!info.streams.some((s) => s.codec_type === 'audio')) bad.push('there is no sound');
if (!(seconds > 10 && seconds < 60)) bad.push(`it runs ${seconds.toFixed(1)} s`);
const when = (re) => [...log.matchAll(re)].map((m) => `${(+m[1]).toFixed(2)} s`).join(', ');
if (/black_start/.test(log)) bad.push(`there are black frames (from ${when(/black_start:([\d.]+)/g)})`);
if (/freeze_start/.test(log)) bad.push(`the picture freezes (from ${when(/freeze_start: ([\d.]+)/g)})`);
if (/silence_start/.test(log)) bad.push(`the sound drops out (from ${when(/silence_start: ([\d.]+)/g)})`);
if (!(Math.abs(loud + 14) <= 1)) bad.push(`the loudness is ${loud} LUFS`);
if (!(peak <= -0.9)) bad.push(`the peak is ${peak} dBTP`);
console.log(`${id}: ${seconds.toFixed(1)} s, ${loud} LUFS, peak ${peak} dBTP`);
if (bad.length) { console.error(`not good enough to publish: ${bad.join(', ')}`); process.exit(1); }
