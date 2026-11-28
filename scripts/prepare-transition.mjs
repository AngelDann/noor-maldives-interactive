#!/usr/bin/env node
/**
 * Option 1 Production Media Pipeline (FFmpeg)
 *
 * Converts any raw AI-generated transition clip (e.g. from Veo, Kling, Runway, Luma)
 * into two web-optimized MP4 files for zero-stutter bidirectional playback:
 *   1. public/assets/videos/<edge-id>-fwd.mp4  (forward clip, faststart, keyframe every 12 frames)
 *   2. public/assets/videos/<edge-id>-rev.mp4  (exact frame-accurate reverse clip)
 *
 * Usage:
 *   npm run prepare-video -- ./path/to/raw-clip.mp4 suite-to-living
 */

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const [, , inputArg, edgeId] = process.argv;

if (!inputArg || !edgeId) {
  console.error('Usage: npm run prepare-video -- <input-video.mp4> <edge-id>');
  console.error('Example: npm run prepare-video -- ./raw-door.mp4 suite-to-living');
  process.exit(1);
}

const inputPath = resolve(process.cwd(), inputArg);
if (!existsSync(inputPath)) {
  console.error(`Input file not found: ${inputPath}`);
  process.exit(1);
}

const outDir = resolve(process.cwd(), 'public/assets/videos');
mkdirSync(outDir, { recursive: true });

const fwdOut = resolve(outDir, `${edgeId}-fwd.mp4`);
const revOut = resolve(outDir, `${edgeId}-rev.mp4`);

const commonFlags = [
  '-an', // strip audio for lightweight instant autoplay
  '-c:v', 'libx264',
  '-profile:v', 'high',
  '-pix_fmt', 'yuv420p',
  '-crf', '20',
  '-preset', 'slow',
  '-g', '12', // dense keyframes for rapid seeking / scrubbing
  '-movflags', '+faststart'
];

console.log(`[1/2] Encoding forward clip -> ${fwdOut}`);
execFileSync('ffmpeg', ['-y', '-i', inputPath, '-vf', 'scale=1920:-2:flags=lanczos', ...commonFlags, fwdOut], {
  stdio: 'inherit'
});

console.log(`[2/2] Encoding exact reverse clip -> ${revOut}`);
execFileSync(
  'ffmpeg',
  ['-y', '-i', inputPath, '-vf', 'scale=1920:-2:flags=lanczos,reverse', ...commonFlags, revOut],
  { stdio: 'inherit' }
);

console.log('\nDone! Reference these files inside src/data/tourGraph.js:');
console.log(`  videoForward: '/assets/videos/${edgeId}-fwd.mp4',`);
console.log(`  videoReverse: '/assets/videos/${edgeId}-rev.mp4',`);
