#!/usr/bin/env node
/**
 * Automatic Google Flow -> NOOR Landing Video Pipeline (FFmpeg)
 *
 * Drop your Google Flow (Veo) downloads into: google-flow-kit/raw-videos/
 * Supported filenames:
 *   - clip1_aerial_to_suite.mp4     (OR split into clip1a_aerial_to_deck.mp4 + clip1b_deck_to_suite.mp4)
 *   - clip2_suite_to_living.mp4     (Master Suite door opening -> Living Room)
 *   - optional: suite_pan.mp4       (Horizontal room pan inside Master Suite)
 *   - optional: living_pan.mp4      (Horizontal room pan inside Living Room)
 *
 * Then run:
 *   npm run build-flow-videos
 */

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync, unlinkSync } from 'node:fs';
import { resolve } from 'node:path';

const rawDir = resolve(process.cwd(), 'google-flow-kit/raw-videos');
const outDir = resolve(process.cwd(), 'public/assets/videos');
mkdirSync(rawDir, { recursive: true });
mkdirSync(outDir, { recursive: true });

const encodePair = (inputPath, edgeId) => {
  const fwd = resolve(outDir, `${edgeId}-fwd.mp4`);
  const rev = resolve(outDir, `${edgeId}-rev.mp4`);
  const flags = [
    '-an',
    '-c:v', 'libx264',
    '-profile:v', 'high',
    '-pix_fmt', 'yuv420p',
    '-crf', '19',
    '-preset', 'medium',
    '-g', '12',
    '-movflags', '+faststart'
  ];

  console.log(`Encoding ${edgeId} forward -> ${fwd}`);
  execFileSync('ffmpeg', ['-y', '-i', inputPath, '-vf', 'scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080', ...flags, fwd], {
    stdio: 'inherit'
  });

  console.log(`Encoding ${edgeId} reverse -> ${rev}`);
  execFileSync('ffmpeg', ['-y', '-i', inputPath, '-vf', 'scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,reverse', ...flags, rev], {
    stdio: 'inherit'
  });
};

const encodeScrubPan = (inputPath, outName) => {
  const out = resolve(outDir, outName);
  console.log(`Encoding all-intra scrub pan -> ${out}`);
  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-i', inputPath,
      '-an',
      '-vf', 'scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080',
      '-c:v', 'libx264',
      '-pix_fmt', 'yuv420p',
      '-crf', '20',
      '-g', '1', // keyframe every single frame for 0ms instant mouse/trackpad scrubbing!
      '-movflags', '+faststart',
      out
    ],
    { stdio: 'inherit' }
  );
};

// 1. Aerial -> Master Suite (supports either single clip OR stitched 2-part clip1a + clip1b)
const clip1Single = resolve(rawDir, 'clip1_aerial_to_suite.mp4');
const clip1a = resolve(rawDir, 'clip1a_aerial_to_deck.mp4');
const clip1b = resolve(rawDir, 'clip1b_deck_to_suite.mp4');

if (existsSync(clip1Single)) {
  encodePair(clip1Single, 'aerial-to-suite');
} else if (existsSync(clip1a) && existsSync(clip1b)) {
  const stitched = resolve(rawDir, '_stitched_aerial_to_suite.mp4');
  const listFile = resolve(rawDir, '_concat.txt');
  writeFileSync(listFile, `file '${clip1a.replace(/\\/g, '/')}'\nfile '${clip1b.replace(/\\/g, '/')}'\n`);
  console.log('Stitching clip1a + clip1b into continuous flight...');
  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-i', clip1a,
      '-i', clip1b,
      '-filter_complex',
      '[0:v]scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,setsar=1,fps=30[v0];[1:v]scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,setsar=1,fps=30[v1];[v0][v1]concat=n=2:v=1:a=0[v]',
      '-map', '[v]',
      '-c:v', 'libx264',
      '-crf', '18',
      '-pix_fmt', 'yuv420p',
      stitched
    ],
    { stdio: 'inherit' }
  );
  encodePair(stitched, 'aerial-to-suite');
  unlinkSync(listFile);
  unlinkSync(stitched);
} else {
  console.log('Skipping aerial-to-suite (no clip1_aerial_to_suite.mp4 or clip1a+clip1b found yet)');
}

// 2. Master Suite -> Living Room (Door opening)
const clip2 = resolve(rawDir, 'clip2_suite_to_living.mp4');
if (existsSync(clip2)) {
  encodePair(clip2, 'suite-to-living');
} else {
  console.log('Skipping suite-to-living (no clip2_suite_to_living.mp4 found yet)');
}

// 3. Optional room pan scrub clips
const suitePan = resolve(rawDir, 'suite_pan.mp4');
if (existsSync(suitePan)) encodeScrubPan(suitePan, 'suite-pan.mp4');

const livingPan = resolve(rawDir, 'living_pan.mp4');
if (existsSync(livingPan)) encodeScrubPan(livingPan, 'living-pan.mp4');

console.log('\nDone! Reload http://127.0.0.1:5173/ to see your Google Flow Veo videos live.');
