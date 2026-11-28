import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Plus } from 'lucide-react';

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const lerp = (a, b, t) => a + (b - a) * t;

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function normalizeAngleDelta(fromDeg, toDeg) {
  let d = ((toDeg - fromDeg + 540) % 360) - 180;
  if (d < -180) d += 360;
  return d;
}

function sphericalToVector3(yawDeg, pitchDeg, radius = 480) {
  const u = (yawDeg + 180) / 360;
  const phi = u * Math.PI * 2;
  const lat = THREE.MathUtils.degToRad(pitchDeg);
  const cosLat = Math.cos(lat);
  return new THREE.Vector3(
    radius * Math.cos(phi) * cosLat,
    radius * Math.sin(lat),
    radius * Math.sin(phi) * cosLat
  );
}

function computeCoverRect(imgW, imgH, viewW, viewH, zoom, panX, panY, maxPanX, maxPanY) {
  const scale = Math.max(viewW / imgW, viewH / imgH);
  const drawW = imgW * scale * zoom;
  const drawH = imgH * scale * zoom;
  const left = clamp(viewW * 0.5 - 0.5 * drawW - panX * maxPanX * drawW, viewW - drawW, 0);
  const top = clamp(viewH * 0.5 - 0.5 * drawH - panY * maxPanY * drawH, viewH - drawH, 0);
  return { left, top, width: drawW, height: drawH };
}

/**
 * Seamless Hybrid Engine:
 * - Aerial mode: High-res parallax canvas for Lagoon Villa exterior
 * - 360° Room mode: True Three.js WebGL spherical viewer for Master Suite & Living Room
 * - Transitions: Smooth camera alignment -> real Google Flow Veo forward/reverse MP4 playback
 *   with zero-flash 260ms optical crossfades on both ends!
 */
export default function NoorHybridEngine({
  tour,
  currentNodeId,
  transitionQueue,
  onTransitionStepComplete,
  onTransitionStateChange,
  onNavigateTo,
  onLoadProgress
}) {
  const stageRef = useRef(null);
  const aerialCanvasRef = useRef(null);
  const threeMountRef = useRef(null);
  const videoRef = useRef(null);
  const hotspotRefs = useRef({});

  const imagesRef = useRef({});
  const texturesRef = useRef({});
  const threeRef = useRef(null);

  const [isDragging, setIsDragging] = useState(false);
  const [videoOpacity, setVideoOpacity] = useState(0);
  const [renderNodeId, setRenderNodeId] = useState(currentNodeId);

  const stateRef = useRef({
    renderNodeId: currentNodeId,
    // Aerial pan state
    panX: 0,
    panY: 0,
    panTargetX: 0,
    panTargetY: 0,
    // 360° spherical camera state
    yaw: 180,
    pitch: -2,
    fov: 72,
    targetYaw: 180,
    targetPitch: -2,
    targetFov: 72,
    // Pointer drag
    dragging: false,
    lastX: 0,
    lastY: 0,
    // Active transition state
    transition: null
  });

  useEffect(() => {
    stateRef.current.renderNodeId = renderNodeId;
  }, [renderNodeId]);

  // Preload aerial still + 360° textures + warm up browser video cache
  useEffect(() => {
    const mount = threeMountRef.current;
    if (!mount) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 1, 1400);
    camera.position.set(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    mount.appendChild(renderer.domElement);

    const geo = new THREE.SphereGeometry(500, 72, 48);
    geo.scale(-1, 1, 1);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const sphere = new THREE.Mesh(geo, mat);
    scene.add(sphere);

    threeRef.current = { scene, camera, renderer, sphere, mat };

    const nodes = Object.values(tour.nodes);
    let loaded = 0;
    const markLoaded = () => {
      loaded += 1;
      onLoadProgress(loaded / nodes.length);
    };

    const texLoader = new THREE.TextureLoader();

    nodes.forEach((node) => {
      if (node.mode === 'aerial') {
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
          imagesRef.current[node.id] = img;
          markLoaded();
        };
        img.onerror = markLoaded;
        img.src = node.image;
      } else if (node.mode === 'pano360') {
        texLoader.load(
          node.panorama,
          (tex) => {
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.minFilter = THREE.LinearFilter;
            tex.magFilter = THREE.LinearFilter;
            tex.generateMipmaps = false;
            texturesRef.current[node.id] = tex;
            markLoaded();
          },
          undefined,
          markLoaded
        );
      }
    });

    // Warm browser HTTP cache for all 4 Google Flow MP4 clips in background
    tour.edges.forEach((edge) => {
      [edge.videoForward, edge.videoReverse].forEach((url) => {
        if (!url) return;
        const link = document.createElement('link');
        link.rel = 'prefetch';
        link.as = 'video';
        link.href = url;
        document.head.appendChild(link);
      });
    });

    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const portraitBoost = w / h < 0.85 ? 14 : 0;
      camera.aspect = w / h;
      camera.fov = clamp(stateRef.current.fov + portraitBoost, 48, 102);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);

      const canvas = aerialCanvasRef.current;
      if (canvas) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        canvas.style.width = `${w}px`;
        canvas.style.height = `${h}px`;
      }
    };
    onResize();
    window.addEventListener('resize', onResize);

    const camDir = new THREE.Vector3();
    const projVec = new THREE.Vector3();
    let rafId = 0;

    const tick = (now) => {
      const st = stateRef.current;
      const viewW = window.innerWidth;
      const viewH = window.innerHeight;
      const activeNode = tour.nodes[st.renderNodeId];

      // Handle active transition state machine
      if (st.transition) {
        const tr = st.transition;

        if (tr.phase === 'align') {
          const p = easeInOutCubic(clamp((now - tr.alignStart) / tr.alignDuration, 0, 1));
          if (tr.fromMode === 'pano360') {
            st.yaw = tr.startYaw + tr.deltaYaw * p;
            st.pitch = lerp(tr.startPitch, tr.alignView.pitch, p);
            st.fov = lerp(tr.startFov, tr.alignView.fov, p);
            st.targetYaw = st.yaw;
            st.targetPitch = st.pitch;
            st.targetFov = st.fov;
          } else {
            st.panX = lerp(tr.startPanX, 0, p);
            st.panY = lerp(tr.startPanY, 0, p);
            st.panTargetX = st.panX;
            st.panTargetY = st.panY;
          }

          if (p >= 1) {
            tr.phase = 'play';
            tr.playRequestedAt = now;
            const vid = videoRef.current;
            if (vid) {
              vid.src = tr.videoUrl;
              vid.currentTime = 0;
              vid.playbackRate = tr.fastChain ? 1.25 : 1.0;
              const startPlay = () => {
                vid.play().catch(() => {});
                setVideoOpacity(1);
              };
              if (vid.readyState >= 2) {
                startPlay();
              } else {
                vid.oncanplay = () => {
                  vid.oncanplay = null;
                  startPlay();
                };
                vid.load();
              }
            }
          }
        } else if (tr.phase === 'play') {
          const vid = videoRef.current;
          if (vid && vid.duration > 0) {
            const remaining = vid.duration - vid.currentTime;

            // Pre-swap underlying destination scene 320ms before video ends so crossfade is 100% seamless!
            if (!tr.destPrepared && remaining <= 0.34) {
              tr.destPrepared = true;
              const destNode = tour.nodes[tr.to];
              if (destNode.mode === 'pano360') {
                const tex = texturesRef.current[destNode.id];
                if (tex) {
                  mat.map = tex;
                  mat.needsUpdate = true;
                }
                const arrive = tr.arriveView || destNode.initialView;
                st.yaw = arrive.yaw;
                st.pitch = arrive.pitch;
                st.fov = arrive.fov;
                st.targetYaw = arrive.yaw;
                st.targetPitch = arrive.pitch;
                st.targetFov = arrive.fov;
              } else {
                st.panX = 0;
                st.panY = 0;
                st.panTargetX = 0;
                st.panTargetY = 0;
              }
              setRenderNodeId(destNode.id);
            }

            // Smooth crossfade out once during final 260ms (CSS transitions opacity smoothly)
            if (!tr.fadingOut && remaining <= 0.26) {
              tr.fadingOut = true;
              setVideoOpacity(0);
            }

            if (vid.ended || remaining <= 0.03) {
              setVideoOpacity(0);
              const arrivedId = tr.to;
              st.transition = null;
              onTransitionStepComplete(arrivedId);
            }
          }
        }
      } else {
        // Idle interactive camera damping
        if (activeNode?.mode === 'pano360') {
          st.yaw = lerp(st.yaw, st.targetYaw, 0.11);
          st.pitch = lerp(st.pitch, st.targetPitch, 0.11);
          st.fov = lerp(st.fov, st.targetFov, 0.11);
        } else {
          st.panX = lerp(st.panX, st.panTargetX, 0.075);
          st.panY = lerp(st.panY, st.panTargetY, 0.075);
        }
      }

      // Render current underlying scene (Aerial 2D Canvas OR Three.js 360° Sphere)
      if (activeNode?.mode === 'aerial') {
        const canvas = aerialCanvasRef.current;
        const img = imagesRef.current[activeNode.id];
        if (canvas && img) {
          const ctx = canvas.getContext('2d', { alpha: false });
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.fillStyle = '#07090b';
          ctx.fillRect(0, 0, viewW, viewH);

          const zoom = st.transition ? lerp(activeNode.camera.baseZoom, 1.0, 0.7) : activeNode.camera.baseZoom;
          const rect = computeCoverRect(
            img.naturalWidth,
            img.naturalHeight,
            viewW,
            viewH,
            zoom,
            st.panX,
            st.panY,
            activeNode.camera.panX,
            activeNode.camera.panY
          );
          ctx.drawImage(img, rect.left, rect.top, rect.width, rect.height);

          if (!st.transition) {
            activeNode.hotspots.forEach((hs) => {
              const el = hotspotRefs.current[hs.id];
              if (!el) return;
              const sx = rect.left + hs.x * rect.width;
              const sy = rect.top + hs.y * rect.height;
              el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`;
              el.style.opacity = '1';
              el.style.pointerEvents = 'auto';
            });
          }
        }
      } else if (activeNode?.mode === 'pano360') {
        const tex = texturesRef.current[activeNode.id];
        if (tex && mat.map !== tex) {
          mat.map = tex;
          mat.needsUpdate = true;
        }
        const portraitBoost = viewW / viewH < 0.85 ? 14 : 0;
        const desiredFov = clamp(st.fov + portraitBoost, 48, 102);
        if (Math.abs(camera.fov - desiredFov) > 0.01) {
          camera.fov = desiredFov;
          camera.updateProjectionMatrix();
        }
        camera.lookAt(sphericalToVector3(st.yaw, st.pitch, 460));
        camera.updateMatrixWorld();
        renderer.render(scene, camera);

        if (!st.transition) {
          camera.getWorldDirection(camDir);
          activeNode.hotspots.forEach((hs) => {
            const el = hotspotRefs.current[hs.id];
            if (!el) return;
            const worldPos = sphericalToVector3(hs.yaw, hs.pitch, 460);
            const dot = camDir.dot(worldPos.clone().normalize());
            projVec.copy(worldPos).project(camera);
            const sx = (projVec.x * 0.5 + 0.5) * viewW;
            const sy = (-projVec.y * 0.5 + 0.5) * viewH;

            const visible = dot > 0.22 && sx > 28 && sx < viewW - 28 && sy > 70 && sy < viewH - 60;
            if (visible) {
              el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`;
              el.style.opacity = '1';
              el.style.pointerEvents = 'auto';
              const btn = el.firstElementChild;
              if (btn) {
                if (sx > viewW * 0.66) btn.classList.add('label-left');
                else btn.classList.remove('label-left');
              }
            } else {
              el.style.opacity = '0';
              el.style.pointerEvents = 'none';
            }
          });
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      geo.dispose();
      mat.dispose();
      Object.values(texturesRef.current).forEach((t) => t.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, [tour, onLoadProgress, onTransitionStepComplete]);

  // Launch next transition step from queue
  useEffect(() => {
    const st = stateRef.current;
    if (!transitionQueue || transitionQueue.length === 0) return;

    const step = transitionQueue[0];
    if (st.transition && st.transition.stepKey === step.stepKey) return;

    const isForward = step.direction === 'forward';
    const fromNode = tour.nodes[step.from];
    const videoUrl = isForward ? step.edge.videoForward : step.edge.videoReverse;
    const alignView = isForward
      ? step.edge.forwardAlignView || fromNode.initialView || null
      : step.edge.reverseAlignView || fromNode.initialView || null;
    const arriveView = isForward
      ? step.edge.arriveForwardView || tour.nodes[step.to].initialView || null
      : step.edge.arriveReverseView || tour.nodes[step.to].initialView || null;

    let alignDuration = 160;
    let deltaYaw = 0;

    if (fromNode.mode === 'pano360' && alignView) {
      deltaYaw = normalizeAngleDelta(st.yaw, alignView.yaw);
      const dist = Math.abs(deltaYaw);
      alignDuration = dist < 8 ? 140 : clamp(Math.round(dist * 4.2), 260, 620);
    }

    st.transition = {
      stepKey: step.stepKey,
      from: step.from,
      to: step.to,
      fromMode: fromNode.mode,
      direction: step.direction,
      videoUrl,
      alignView,
      arriveView,
      alignStart: performance.now(),
      alignDuration,
      startYaw: st.yaw,
      startPitch: st.pitch,
      startFov: st.fov,
      deltaYaw,
      startPanX: st.panX,
      startPanY: st.panY,
      fastChain: transitionQueue.length > 1,
      phase: 'align',
      destPrepared: false
    };

    onTransitionStateChange(true, {
      from: step.from,
      to: step.to,
      direction: step.direction
    });
  }, [transitionQueue, tour, onTransitionStateChange]);

  // Pointer & Trackpad interactions (360° free-look inside rooms, subtle parallax on aerial)
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const onPointerDown = (e) => {
      if (e.target.closest('button')) return;
      const st = stateRef.current;
      if (st.transition) return;
      st.dragging = true;
      st.lastX = e.clientX;
      st.lastY = e.clientY;
      setIsDragging(true);
    };

    const onPointerMove = (e) => {
      const st = stateRef.current;
      if (st.transition) return;
      const activeNode = tour.nodes[st.renderNodeId];
      if (!activeNode) return;

      if (activeNode.mode === 'pano360') {
        if (!st.dragging) return;
        const dx = e.clientX - st.lastX;
        const dy = e.clientY - st.lastY;
        st.lastX = e.clientX;
        st.lastY = e.clientY;
        const sens = (st.fov / 72) * 0.22;
        st.targetYaw -= dx * sens;
        st.targetPitch = clamp(st.targetPitch + dy * sens, -62, 62);
      } else {
        const rect = stage.getBoundingClientRect();
        if (st.dragging) {
          const dx = (e.clientX - st.lastX) / rect.width;
          st.lastX = e.clientX;
          st.panTargetX = clamp(st.panTargetX - dx * 2.2, -1, 1);
        } else {
          const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
          st.panTargetX = clamp(nx * 0.65, -1, 1);
          st.panTargetY = clamp(ny * 0.4, -1, 1);
        }
      }
    };

    const onPointerUp = () => {
      if (stateRef.current.dragging) {
        stateRef.current.dragging = false;
        setIsDragging(false);
      }
    };

    const onWheel = (e) => {
      const st = stateRef.current;
      if (st.transition) return;
      const activeNode = tour.nodes[st.renderNodeId];
      if (!activeNode) return;

      if (activeNode.mode === 'pano360') {
        e.preventDefault();
        if (Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.1) {
          st.targetYaw += e.deltaX * 0.16;
        } else {
          st.targetFov = clamp(st.targetFov + e.deltaY * 0.032, 48, 88);
        }
      } else if (Math.abs(e.deltaX) > 1) {
        e.preventDefault();
        st.panTargetX = clamp(st.panTargetX + e.deltaX * 0.0028, -1, 1);
      }
    };

    stage.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    stage.addEventListener('wheel', onWheel, { passive: false });

    return () => {
      stage.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      stage.removeEventListener('wheel', onWheel);
    };
  }, [tour]);

  const activeNode = tour.nodes[renderNodeId];
  const isTransitioning = Boolean(transitionQueue && transitionQueue.length > 0);

  return (
    <div ref={stageRef} className={`spatial-stage ${isDragging ? 'is-dragging' : ''}`}>
      {/* Layer 1: Aerial Lagoon Parallax Canvas */}
      <canvas
        ref={aerialCanvasRef}
        className="spatial-canvas"
        style={{
          display: activeNode?.mode === 'aerial' ? 'block' : 'none',
          zIndex: 1
        }}
      />

      {/* Layer 2: True Three.js 360° WebGL Sphere for Master Suite & Living Room */}
      <div
        ref={threeMountRef}
        className="spatial-canvas"
        style={{
          visibility: activeNode?.mode === 'pano360' ? 'visible' : 'hidden',
          zIndex: 1
        }}
      />

      {/* Layer 3: Real Google Flow Veo Bidirectional MP4 Video Transition */}
      <video
        ref={videoRef}
        muted
        playsInline
        preload="auto"
        className="video-transition-layer"
        style={{
          opacity: videoOpacity,
          pointerEvents: 'none',
          zIndex: 3
        }}
      />

      <div className="cinematic-vignette" style={{ zIndex: 4 }} />

      {/* Pixel-Locked / 3D-Projected Minimalist Hotspots */}
      <div
        className="hotspots-layer"
        style={{
          zIndex: 6,
          opacity: isTransitioning ? 0 : 1,
          pointerEvents: isTransitioning ? 'none' : 'none',
          transition: 'opacity 0.24s ease'
        }}
      >
        {activeNode?.hotspots.map((hs) => (
          <div
            key={hs.id}
            ref={(el) => {
              if (el) hotspotRefs.current[hs.id] = el;
            }}
            className={`hotspot-anchor ${isTransitioning ? 'is-hidden' : ''}`}
            style={{
              opacity: isTransitioning ? 0 : undefined,
              pointerEvents: isTransitioning ? 'none' : undefined
            }}
          >
            <button
              type="button"
              className="hotspot-btn"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onNavigateTo(hs.targetNodeId);
              }}
            >
              <span className="hotspot-ring">
                <Plus size={15} strokeWidth={1.7} />
              </span>
              <span className="hotspot-pill">
                <span className="hotspot-label">{hs.label}</span>
              </span>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
