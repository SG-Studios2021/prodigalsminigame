//  // import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
// import { Canvas, useFrame, useThree } from "@react-three/fiber";
// import { useAnimations, useGLTF, useProgress } from "@react-three/drei";
// import { SkeletonUtils } from "three-stdlib";
// import * as THREE from "three";
// import {
//   addDoc,
//   collection,
//   limit,
//   onSnapshot,
//   orderBy,
//   query,
//   serverTimestamp,
// } from "firebase/firestore";
// import { signInWithPopup } from "firebase/auth";
// import { auth, db, googleProvider, facebookProvider } from "./firebase";

// // ============================================================================
// // CUSTOMIZABLE POSITION, DIFFICULTY & MOBILE MEMORY CONTROLS
// // ============================================================================
// // Higher number (e.g., -1.55, -1.4) = Character moves HIGHER on screen
// // Lower number  (e.g., -1.8, -2.0)  = Character moves LOWER on screen
// const CHARHEIGHTADJUSTER = -1.65;

// // Adjust how far down from the top "/minigamelogo.png" sits (just below "Swipe or use...")
// const MINIGAME_LOGO_TOP = "clamp(88px, 15vh, 132px)";

// // Interval in ms between each staged step when loading obstacles for mobile safety
// const STAGED_LOAD_STEP_MS = 2000;

// // Faster opening speed & tighter obstacle spacing for challenge with fewer shoes
// const START_SPEED = 16.5;
// const SPEED_ACCEL = 0.45;
// const MOBILE_SHOE_POOL_SIZE = 2; // 2 shoes on mobile for low RAM, still challenging
// const DESKTOP_SHOE_POOL_SIZE = 3;
// const MOBILE_SPAWN_Z_START = -22;
// const MOBILE_SPAWN_Z_STEP = 14;
// const MOBILE_RECYCLE_Z = -48;

// const LANES = [-2.5, 0, 2.5]; // Left, Center, Right
// const GROUND_Y = 0.05;
// const CHARACTER_SCALE = 1.0;

// // Mobile only uses shoe1 and shoe2; desktop uses all shoe models in SHOE_MODELS
// const MOBILE_SHOE_MODELS = ["/shoe1.glb", "/shoe2.glb"];
// const SHOE_MODELS = [
//   "/shoe1.glb",
//   "/shoe2.glb",
//   "/shoe3.glb",
//   "/shoe4.glb",
// ];
// const SHOE_SCALE = 1.15;

// // Random size range for each spawned shoe (challenging size with mobile-safe cap)
// const MIN_SHOE_MULT = 1.3;
// const MAX_SHOE_MULT = 2.05;
// const randomShoeSize = () =>
//   MIN_SHOE_MULT + Math.random() * (MAX_SHOE_MULT - MIN_SHOE_MULT);

// const CHARACTERS = [
//   {
//     id: "edrian",
//     name: "Edrian Caburnay",
//     model: "/character.glb",
//     image: "/edrian.png",
//   },
//   {
//     id: "carl",
//     name: "Carl Jabagat",
//     model: "/carl.glb",
//     image: "/carl.png",
//   },
//   {
//     id: "vench",
//     name: "Vench Villamor",
//     model: "/vench.glb",
//     image: "/vench.png",
//   },
//   {
//     id: "cris",
//     name: "Cris Vale",
//     model: "/cris.glb",
//     image: "/cris.png",
//   },
// ];

// const PLAYER_PROFILE_KEY = "prodigal_runner_profile_v1";

// const generateAnonName = () =>
//   `Anonymous#${Math.floor(1000 + Math.random() * 9000)}`;

// const detectMobileViewport = () =>
//   typeof window !== "undefined" &&
//   (window.innerWidth <= 768 ||
//     /Android|iPhone|iPad|iPod/i.test(navigator.userAgent));

// /* -------------------------------------------------------------------------- */
// /* 1. STAGED GPU PRE-WARMER (Compiles shaders once, then unmounts meshes)     */
// /* -------------------------------------------------------------------------- */
// function StagedShoePrewarmer({ shoeModels, warmStep, onGpuReady }) {
//   const { gl, scene, camera } = useThree();
//   const completedRef = useRef(false);
//   const [compiledCount, setCompiledCount] = useState(0);

//   const activeCount = Math.min(shoeModels.length, Math.max(1, warmStep));
//   const modelsToCompile = shoeModels.slice(0, activeCount);

//   useEffect(() => {
//     const raf = requestAnimationFrame(() => {
//       try {
//         gl.compile(scene, camera);
//       } catch (e) {
//         console.warn("Shader pre-compile warning:", e);
//       }

//       setCompiledCount(activeCount);

//       if (warmStep >= shoeModels.length && !completedRef.current) {
//         completedRef.current = true;
//         onGpuReady();
//       }
//     });

//     return () => cancelAnimationFrame(raf);
//   }, [gl, scene, camera, warmStep, activeCount, shoeModels.length, onGpuReady]);

//   if (compiledCount >= activeCount) {
//     return null;
//   }

//   return (
//     <group position={[0, -200, -200]} scale={[0.0001, 0.0001, 0.0001]}>
//       {modelsToCompile.map((path) => (
//         <Suspense key={path} fallback={null}>
//           <SingleShoePreloadItem path={path} />
//         </Suspense>
//       ))}
//     </group>
//   );
// }

// function SingleShoePreloadItem({ path }) {
//   const gltf = useGLTF(path);
//   return <primitive object={gltf.scene} />;
// }

// /* -------------------------------------------------------------------------- */
// /* 2. INITIAL CHARACTER & STAGED GPU LOADING SCREEN (2-second steps)        */
// /* -------------------------------------------------------------------------- */
// function LoadingScreen({
//   selectedCharacter,
//   shoeModels,
//   warmStep,
//   onAdvanceWarmStep,
//   gpuReady,
//   onLoadComplete,
// }) {
//   const { active, progress } = useProgress();
//   const [pct, setPct] = useState(0);

//   useEffect(() => {
//     if (warmStep >= shoeModels.length) return;
//     const timer = setTimeout(() => {
//       onAdvanceWarmStep();
//     }, STAGED_LOAD_STEP_MS);
//     return () => clearTimeout(timer);
//   }, [warmStep, shoeModels.length, onAdvanceWarmStep]);

//   useEffect(() => {
//     const stepCap = Math.min(
//       95,
//       Math.round((warmStep / shoeModels.length) * 85) + (active ? 0 : 10)
//     );
//     const target =
//       gpuReady && !active && Math.round(progress) >= 100 ? 100 : stepCap;

//     const interval = setInterval(() => {
//       setPct((prev) => {
//         if (prev >= target) return prev;
//         return Math.min(target, prev + 2);
//       });
//     }, 80);

//     return () => clearInterval(interval);
//   }, [warmStep, shoeModels.length, gpuReady, active, progress]);

//   useEffect(() => {
//     if (pct === 100) {
//       const timer = setTimeout(() => {
//         onLoadComplete();
//       }, 450);
//       return () => clearTimeout(timer);
//     }
//   }, [pct, onLoadComplete]);

//   return (
//     <div
//       style={{
//         position: "absolute",
//         inset: 0,
//         zIndex: 50,
//         background: "#08080f",
//         display: "flex",
//         flexDirection: "column",
//         alignItems: "center",
//         justifyContent: "center",
//         color: "#fff",
//         padding: 24,
//       }}
//     >
//       <img
//         src="/prodigalslogo.png"
//         alt="PRODIGAL$ Logo"
//         style={{
//           width: "min(220px, 58vw)",
//           height: "auto",
//           marginBottom: 18,
//           objectFit: "contain",
//         }}
//       />

//       <img
//         src={selectedCharacter.image}
//         alt={selectedCharacter.name}
//         style={{
//           width: 72,
//           height: 72,
//           borderRadius: "50%",
//           objectFit: "cover",
//           border: "2px solid #2589ff",
//           marginBottom: 12,
//         }}
//       />

//       <div
//         style={{
//           fontSize: 16,
//           fontWeight: 700,
//           color: "#fff",
//           marginBottom: 6,
//         }}
//       >
//         Preparing {selectedCharacter.name}...
//       </div>

//       <p style={{ color: "#93c5fd", fontSize: 13, margin: "0 0 18px" }}>
//         {warmStep < shoeModels.length
//           ? `Loading obstacle ${warmStep}/${shoeModels.length} gently for mobile... ${pct}%`
//           : pct < 100
//           ? `Finalizing mobile GPU shaders... ${pct}%`
//           : "Ready! 100%"}
//       </p>

//       <div
//         style={{
//           width: "min(320px, 80vw)",
//           height: 8,
//           borderRadius: 999,
//           background: "rgba(255,255,255,0.12)",
//           overflow: "hidden",
//         }}
//       >
//         <div
//           style={{
//             width: `${pct}%`,
//             height: "100%",
//             background: "linear-gradient(90deg, #2589ff, #60a5fa)",
//             borderRadius: 999,
//             transition: "width 0.15s linear",
//           }}
//         />
//       </div>
//     </div>
//   );
// }

// /* -------------------------------------------------------------------------- */
// /* 3. STAGED ARENA LOADING SCREEN (Every 2s per obstacle slot before Play)   */
// /* -------------------------------------------------------------------------- */
// function ArenaLoadingScreen({
//   selectedCharacter,
//   poolSize,
//   arenaStage,
//   onAdvanceArenaStage,
//   onDoneLoadingArena,
// }) {
//   const [pct, setPct] = useState(0);

//   useEffect(() => {
//     if (arenaStage > poolSize) return;
//     const timer = setTimeout(() => {
//       onAdvanceArenaStage();
//     }, STAGED_LOAD_STEP_MS);
//     return () => clearTimeout(timer);
//   }, [arenaStage, poolSize, onAdvanceArenaStage]);

//   useEffect(() => {
//     const totalStages = poolSize + 1;
//     const target = Math.min(100, Math.round((arenaStage / totalStages) * 100));

//     const interval = setInterval(() => {
//       setPct((prev) => {
//         if (prev >= target) return prev;
//         return Math.min(target, prev + 2);
//       });
//     }, 70);

//     return () => clearInterval(interval);
//   }, [arenaStage, poolSize]);

//   useEffect(() => {
//     if (arenaStage > poolSize && pct >= 100) {
//       const timer = setTimeout(() => {
//         onDoneLoadingArena();
//       }, 300);
//       return () => clearTimeout(timer);
//     }
//   }, [arenaStage, poolSize, pct, onDoneLoadingArena]);

//   const statusText =
//     arenaStage === 0
//       ? `Aligning ${selectedCharacter.name} on track... ${pct}%`
//       : arenaStage <= poolSize
//       ? `Spawning obstacle ${arenaStage} of ${poolSize} (limited mobile range)... ${pct}%`
//       : `Starting 3-2-1 countdown... ${pct}%`;

//   return (
//     <div
//       style={{
//         position: "absolute",
//         inset: 0,
//         zIndex: 55,
//         background: "rgba(8, 8, 15, 0.96)",
//         backdropFilter: "blur(8px)",
//         display: "flex",
//         flexDirection: "column",
//         alignItems: "center",
//         justifyContent: "center",
//         color: "#fff",
//         padding: 24,
//         textAlign: "center",
//       }}
//     >
//       <img
//         src="/minigamelogo.png"
//         alt="PRODIGAL$ RUNNER MINIGAME"
//         style={{
//           width: "min(240px, 64vw)",
//           height: "auto",
//           marginBottom: 16,
//           objectFit: "contain",
//         }}
//       />

//       <div
//         style={{
//           fontSize: 16,
//           fontWeight: 800,
//           letterSpacing: 0.8,
//           color: "#fff",
//           marginBottom: 6,
//         }}
//       >
//         LOADING OBSTACLES & TRACK...
//       </div>

//       <p style={{ color: "#93c5fd", fontSize: 13, margin: "0 0 18px" }}>
//         {statusText}
//       </p>

//       <div
//         style={{
//           width: "min(300px, 78vw)",
//           height: 8,
//           borderRadius: 999,
//           background: "rgba(255,255,255,0.12)",
//           overflow: "hidden",
//         }}
//       >
//         <div
//           style={{
//             width: `${pct}%`,
//             height: "100%",
//             background: "linear-gradient(90deg, #2589ff, #38bdf8)",
//             borderRadius: 999,
//             transition: "width 0.12s linear",
//           }}
//         />
//       </div>
//     </div>
//   );
// }

// /* -------------------------------------------------------------------------- */
// /* 4. 3 - 2 - 1 COUNTDOWN OVERLAY (Player poses on track before GO)          */
// /* -------------------------------------------------------------------------- */
// function CountdownOverlay({ countValue }) {
//   return (
//     <div
//       style={{
//         position: "absolute",
//         inset: 0,
//         zIndex: 48,
//         background: "rgba(8, 8, 15, 0.35)",
//         display: "flex",
//         flexDirection: "column",
//         alignItems: "center",
//         justifyContent: "center",
//         pointerEvents: "none",
//         color: "#fff",
//         textAlign: "center",
//       }}
//     >
//       <div
//         style={{
//           fontSize: "clamp(12px, 3vw, 15px)",
//           fontWeight: 700,
//           letterSpacing: 2,
//           color: "#93c5fd",
//           textTransform: "uppercase",
//           marginBottom: 6,
//         }}
//       >
//         Get Ready
//       </div>
//       <div
//         style={{
//           fontSize: "clamp(64px, 16vw, 112px)",
//           fontWeight: 900,
//           lineHeight: 1,
//           color: "#ffffff",
//           textShadow: "0 6px 28px rgba(37, 137, 255, 0.85)",
//         }}
//       >
//         {countValue > 0 ? countValue : "GO!"}
//       </div>
//     </div>
//   );
// }

// class ModelErrorBoundary extends React.Component {
//   constructor(props) {
//     super(props);
//     this.state = { hasError: false };
//   }
//   static getDerivedStateFromError() {
//     return { hasError: true };
//   }
//   render() {
//     if (this.state.hasError) {
//       return this.props.fallback || null;
//     }
//     return this.props.children;
//   }
// }

// function PlayerCharacter({ modelPath, gameState }) {
//   const group = useRef();
//   const { scene, animations } = useGLTF(modelPath);
//   const { actions, names } = useAnimations(animations, group);

//   useEffect(() => {
//     scene.traverse((child) => {
//       if (child.isMesh && child.material?.map) {
//         child.material.map.anisotropy = 2;
//         child.material.needsUpdate = true;
//       }
//     });
//   }, [scene]);

//   useEffect(() => {
//     if (!names.length) return;
//     const runAction = actions[names[0]];
//     if (!runAction) return;

//     if (gameState === "playing") {
//       runAction.paused = false;
//       runAction.reset().fadeIn(0.1).play();
//     } else {
//       runAction.reset().play();
//       runAction.paused = true;
//     }

//     return () => {
//       runAction.paused = false;
//       runAction.stop();
//     };
//   }, [actions, names, gameState, modelPath]);

//   useFrame((_, delta) => {
//     if (!group.current) return;
//     const faceTrack =
//       gameState === "playing" ||
//       gameState === "starting" ||
//       gameState === "countdown";
//     const targetRotY = faceTrack ? Math.PI : 0;
//     group.current.rotation.y +=
//       (targetRotY - group.current.rotation.y) * Math.min(delta * 12, 1);
//   });

//   return (
//     <group ref={group} dispose={null}>
//       <primitive object={scene} scale={CHARACTER_SCALE} />
//     </group>
//   );
// }

// function GlbShoe({ modelPath, sizeMultiplier }) {
//   const { scene } = useGLTF(modelPath);

//   const { clonedShoe, offset, normScale } = useMemo(() => {
//     const clone = SkeletonUtils.clone(scene);

//     const box = new THREE.Box3().setFromObject(clone);
//     const size = new THREE.Vector3();
//     const center = new THREE.Vector3();
//     box.getSize(size);
//     box.getCenter(center);

//     const maxHoriz = Math.max(size.x, size.z) || 1;
//     const baseScale = (1.65 / maxHoriz) * SHOE_SCALE;

//     return {
//       clonedShoe: clone,
//       normScale: baseScale,
//       offset: [
//         -center.x * baseScale,
//         -box.min.y * baseScale,
//         -center.z * baseScale,
//       ],
//     };
//   }, [scene]);

//   const finalScale = normScale * sizeMultiplier;

//   return (
//     <group rotation={[0, 0.35, 0]}>
//       <primitive
//         object={clonedShoe}
//         position={[
//           offset[0] * sizeMultiplier,
//           offset[1] * sizeMultiplier,
//           offset[2] * sizeMultiplier,
//         ]}
//         scale={[finalScale, finalScale, finalScale]}
//       />
//     </group>
//   );
// }

// function ShoeObstacle({ modelPath, sizeMultiplier }) {
//   return (
//     <ModelErrorBoundary fallback={null}>
//       <Suspense fallback={null}>
//         <GlbShoe
//           key={modelPath}
//           modelPath={modelPath}
//           sizeMultiplier={sizeMultiplier}
//         />
//       </Suspense>
//     </ModelErrorBoundary>
//   );
// }

// function createInitialObstacles(poolSize, isMobile, shoeModels) {
//   const zStart = isMobile ? MOBILE_SPAWN_Z_START : -26;
//   const zStep = isMobile ? MOBILE_SPAWN_Z_STEP : 17;

//   return Array.from({ length: poolSize }, (_, i) => ({
//     id: i,
//     lane: Math.floor(Math.random() * 3),
//     z: zStart - i * zStep,
//     sizeMultiplier: randomShoeSize(),
//     shoeIndex: i % shoeModels.length,
//   }));
// }

// function GameWorld({
//   selectedCharacter,
//   gameState,
//   isMobile,
//   poolSize,
//   shoeModels,
//   warmStep,
//   arenaStage,
//   onGameOver,
//   onScore,
//   onGpuReady,
// }) {
//   const playerRef = useRef();
//   const obstaclesRef = useRef([]);
//   const laneIndex = useRef(1);
//   const velocityY = useRef(0);
//   const isGrounded = useRef(true);
//   const speed = useRef(START_SPEED);
//   const scoreTimer = useRef(0);

//   // Reusable vectors to avoid per-frame allocations on mobile
//   const camCloseUp = useRef(new THREE.Vector3(0, 0.3, 3.35));
//   const camRun = useRef(new THREE.Vector3(0, 3.4, 7.2));
//   const lookCloseUp = useRef(new THREE.Vector3(0, 0.2, 0));
//   const lookRun = useRef(new THREE.Vector3(0, 1.2, -4));
//   const lookAtTarget = useRef(new THREE.Vector3(0, 0.2, 0));
//   const touchStart = useRef({ x: 0, y: 0 });

//   const [obstacles, setObstacles] = useState(() =>
//     createInitialObstacles(poolSize, isMobile, shoeModels)
//   );

//   const obstaclesData = useRef(obstacles);
//   obstaclesData.current = obstacles;

//   const moveLeft = () => {
//     laneIndex.current = Math.max(0, laneIndex.current - 1);
//   };

//   const moveRight = () => {
//     laneIndex.current = Math.min(2, laneIndex.current + 1);
//   };

//   const jump = () => {
//     if (isGrounded.current) {
//       velocityY.current = 11.8;
//       isGrounded.current = false;
//     }
//   };

//   useEffect(() => {
//     const handleKeyDown = (e) => {
//       if (gameState !== "playing") return;

//       if (e.code === "ArrowLeft" || e.code === "KeyA") {
//         moveLeft();
//       } else if (e.code === "ArrowRight" || e.code === "KeyD") {
//         moveRight();
//       } else if (
//         e.code === "Space" ||
//         e.code === "ArrowUp" ||
//         e.code === "KeyW"
//       ) {
//         jump();
//       }
//     };

//     const handleTouchStart = (e) => {
//       if (gameState !== "playing" || !e.touches.length) return;
//       touchStart.current = {
//         x: e.touches[0].clientX,
//         y: e.touches[0].clientY,
//       };
//     };

//     const handleTouchEnd = (e) => {
//       if (gameState !== "playing" || !e.changedTouches.length) return;

//       const dx = e.changedTouches[0].clientX - touchStart.current.x;
//       const dy = e.changedTouches[0].clientY - touchStart.current.y;
//       const absX = Math.abs(dx);
//       const absY = Math.abs(dy);

//       if (absX < 24 && absY < 24) {
//         jump();
//         return;
//       }

//       if (absX > absY) {
//         if (dx < -24) moveLeft();
//         else if (dx > 24) moveRight();
//       } else if (dy < -24) {
//         jump();
//       }
//     };

//     window.addEventListener("keydown", handleKeyDown);
//     window.addEventListener("touchstart", handleTouchStart, { passive: true });
//     window.addEventListener("touchend", handleTouchEnd, { passive: true });

//     return () => {
//       window.removeEventListener("keydown", handleKeyDown);
//       window.removeEventListener("touchstart", handleTouchStart);
//       window.removeEventListener("touchend", handleTouchEnd);
//     };
//   }, [gameState]);

//   useEffect(() => {
//     if (!playerRef.current) return;

//     if (
//       gameState === "loading" ||
//       gameState === "ready" ||
//       gameState === "gameover"
//     ) {
//       playerRef.current.position.set(0, CHARHEIGHTADJUSTER, 0);
//       playerRef.current.rotation.z = 0;
//     } else if (gameState === "starting") {
//       laneIndex.current = 1;
//       velocityY.current = 0;
//       isGrounded.current = true;
//       speed.current = START_SPEED;
//       scoreTimer.current = 0;

//       playerRef.current.position.set(LANES[1], GROUND_Y, 0);
//       playerRef.current.rotation.z = 0;

//       const freshObstacles = createInitialObstacles(
//         poolSize,
//         isMobile,
//         shoeModels
//       );
//       obstaclesData.current = freshObstacles;
//       setObstacles(freshObstacles);

//       freshObstacles.forEach((obs, i) => {
//         const group = obstaclesRef.current[i];
//         if (group) {
//           group.position.set(LANES[obs.lane], 0, obs.z);
//         }
//       });
//     } else if (gameState === "countdown") {
//       playerRef.current.position.set(LANES[1], GROUND_Y, 0);
//       playerRef.current.rotation.z = 0;
//     }
//   }, [gameState, poolSize, isMobile, shoeModels]);

//   useFrame((state, delta) => {
//     const dt = Math.min(delta, 0.05);

//     const isCloseUp =
//       gameState === "loading" ||
//       gameState === "ready" ||
//       gameState === "gameover";

//     const desiredCamPos = isCloseUp ? camCloseUp.current : camRun.current;
//     const desiredLookAt = isCloseUp ? lookCloseUp.current : lookRun.current;

//     state.camera.position.lerp(desiredCamPos, Math.min(dt * 12, 1));
//     lookAtTarget.current.lerp(desiredLookAt, Math.min(dt * 12, 1));
//     state.camera.lookAt(lookAtTarget.current);

//     if (gameState !== "playing" || !playerRef.current) return;

//     const targetX = LANES[laneIndex.current];
//     playerRef.current.position.x +=
//       (targetX - playerRef.current.position.x) * 15 * dt;

//     playerRef.current.position.y += velocityY.current * dt;
//     if (playerRef.current.position.y > GROUND_Y) {
//       velocityY.current -= 31 * dt;
//     } else {
//       playerRef.current.position.y = GROUND_Y;
//       velocityY.current = 0;
//       isGrounded.current = true;
//     }

//     playerRef.current.rotation.z =
//       (playerRef.current.position.x - targetX) * 0.25;

//     speed.current += SPEED_ACCEL * dt;
//     scoreTimer.current += dt * 11;
//     onScore(Math.floor(scoreTimer.current));

//     const pPos = playerRef.current.position;
//     let needsModelSwap = false;
//     const recycleMin = isMobile ? MOBILE_RECYCLE_Z : -66;
//     const recycleJitter = isMobile ? 8 : 10;

//     obstaclesData.current.forEach((obs, i) => {
//       const group = obstaclesRef.current[i];
//       if (!group) return;

//       obs.z += speed.current * dt;

//       if (obs.z > 7) {
//         obs.z = recycleMin - Math.random() * recycleJitter;
//         obs.lane = Math.floor(Math.random() * 3);
//         obs.sizeMultiplier = randomShoeSize();
//         obs.shoeIndex = Math.floor(Math.random() * shoeModels.length);
//         needsModelSwap = true;
//       }

//       group.position.set(LANES[obs.lane], 0, obs.z);

//       const obsHeight = 0.85 * obs.sizeMultiplier;
//       const obsHalfWidth = 0.55 * obs.sizeMultiplier;
//       const obsHalfDepth = 0.65 * obs.sizeMultiplier;

//       const hitX = Math.abs(pPos.x - group.position.x) < obsHalfWidth;
//       const hitZ = Math.abs(pPos.z - group.position.z) < obsHalfDepth;
//       const hitY = pPos.y < obsHeight;

//       if (hitX && hitZ && hitY) {
//         onGameOver();
//       }
//     });

//     if (needsModelSwap) {
//       setObstacles(obstaclesData.current.map((o) => ({ ...o })));
//     }
//   });

//   const showArena =
//     gameState === "starting" ||
//     gameState === "countdown" ||
//     gameState === "playing";
//   const visibleObstacleCount =
//     gameState === "starting" ? Math.min(poolSize, arenaStage) : poolSize;

//   return (
//     <>
//       <color attach="background" args={["#08080f"]} />
//       <fog
//         attach="fog"
//         args={["#08080f", isMobile ? 16 : 24, isMobile ? 48 : 72]}
//       />

//       <ambientLight intensity={1.5} />
//       <directionalLight position={[3, 6, 6]} intensity={2.4} color="#ffffff" />
//       <directionalLight position={[-3, 4, 4]} intensity={1.1} color="#dbeafe" />

//       <StagedShoePrewarmer
//         shoeModels={shoeModels}
//         warmStep={warmStep}
//         onGpuReady={onGpuReady}
//       />

//       <group ref={playerRef} position={[0, CHARHEIGHTADJUSTER, 0]}>
//         <Suspense fallback={null}>
//           <PlayerCharacter
//             key={selectedCharacter.id}
//             modelPath={selectedCharacter.model}
//             gameState={gameState}
//           />
//         </Suspense>
//       </group>

//       <group visible={showArena} position={[0, showArena ? 0 : -50, 0]}>
//         {obstacles.slice(0, visibleObstacleCount).map((obs, i) => {
//           const safeModelPath =
//             shoeModels[obs.shoeIndex % shoeModels.length] || shoeModels[0];
//           return (
//             <group
//               key={obs.id}
//               ref={(el) => (obstaclesRef.current[i] = el)}
//               position={[LANES[obs.lane], 0, obs.z]}
//             >
//               <ShoeObstacle
//                 modelPath={safeModelPath}
//                 sizeMultiplier={obs.sizeMultiplier}
//               />
//             </group>
//           );
//         })}
//       </group>

//       <mesh
//         visible={showArena}
//         rotation={[-Math.PI / 2, 0, 0]}
//         position={[0, 0, isMobile ? -22 : -30]}
//       >
//         <planeGeometry args={[8.5, isMobile ? 64 : 100]} />
//         <meshStandardMaterial color="#11131c" roughness={0.85} />
//       </mesh>

//       {[-1.25, 1.25].map((xPos, idx) => (
//         <mesh
//           key={idx}
//           visible={showArena}
//           rotation={[-Math.PI / 2, 0, 0]}
//           position={[xPos, 0.01, isMobile ? -22 : -30]}
//         >
//           <planeGeometry args={[0.08, isMobile ? 64 : 100]} />
//           <meshBasicMaterial color="#2589ff" />
//         </mesh>
//       ))}
//     </>
//   );
// }

// export default function App() {
//   const [isMobile, setIsMobile] = useState(detectMobileViewport);
//   const [selectedCharacter, setSelectedCharacter] = useState(null);
//   const [warmStep, setWarmStep] = useState(1);
//   const [arenaStage, setArenaStage] = useState(0);
//   const [countdownVal, setCountdownVal] = useState(3);
//   const [gpuReady, setGpuReady] = useState(false);
//   const [contextLost, setContextLost] = useState(false);

//   // Stages: "select" -> "loading" -> "ready" -> "starting" -> "countdown" -> "playing" -> "gameover"
//   const [gameState, setGameState] = useState("select");
//   const [score, setScore] = useState(0);
//   const [bestScore, setBestScore] = useState(0);

//   const [leaderboard, setLeaderboard] = useState([]);
//   const [isSaving, setIsSaving] = useState(false);

//   const [savedProfile, setSavedProfile] = useState(() => {
//     try {
//       const saved = localStorage.getItem(PLAYER_PROFILE_KEY);
//       return saved ? JSON.parse(saved) : null;
//     } catch {
//       return null;
//     }
//   });

//   const [usernameInput, setUsernameInput] = useState(
//     () => savedProfile?.name || ""
//   );
//   const [scoreSubmitted, setScoreSubmitted] = useState(false);
//   const [authError, setAuthError] = useState("");
//   const [showBoardMobile, setShowBoardMobile] = useState(true);

//   const poolSize = isMobile ? MOBILE_SHOE_POOL_SIZE : DESKTOP_SHOE_POOL_SIZE;
//   const activeShoeModels = isMobile ? MOBILE_SHOE_MODELS : SHOE_MODELS;

//   useEffect(() => {
//     const handleResize = () => setIsMobile(detectMobileViewport());
//     window.addEventListener("resize", handleResize);
//     return () => window.removeEventListener("resize", handleResize);
//   }, []);

//   // Run 3 -> 2 -> 1 countdown before starting live run
//   useEffect(() => {
//     if (gameState !== "countdown") return;

//     if (countdownVal > 0) {
//       const timer = setTimeout(() => {
//         setCountdownVal((prev) => prev - 1);
//       }, 900);
//       return () => clearTimeout(timer);
//     }

//     const goTimer = setTimeout(() => {
//       setGameState("playing");
//     }, 350);
//     return () => clearTimeout(goTimer);
//   }, [gameState, countdownVal]);

//   useEffect(() => {
//     const q = query(
//       collection(db, "leaderboard"),
//       orderBy("score", "desc"),
//       limit(5)
//     );

//     const unsubscribe = onSnapshot(
//       q,
//       (snapshot) => {
//         const scores = snapshot.docs.map((doc) => ({
//           id: doc.id,
//           ...doc.data(),
//         }));
//         setLeaderboard(scores);
//       },
//       (err) => {
//         console.error("Firestore leaderboard error:", err);
//       }
//     );

//     return () => unsubscribe();
//   }, []);

//   const handleSelectCharacter = (char) => {
//     setSelectedCharacter(char);
//     setWarmStep(1);
//     setGpuReady(false);
//     setContextLost(false);
//     setGameState("loading");
//   };

//   const recordHighscore = async (
//     playerName,
//     accountType = "custom",
//     photoURL = null,
//     runScore = score
//   ) => {
//     if (isSaving || runScore <= 0) return;
//     setIsSaving(true);
//     setAuthError("");

//     const cleanName = playerName.trim() || generateAnonName();
//     const profile = { name: cleanName, type: accountType, photoURL };

//     setSavedProfile(profile);
//     setUsernameInput(cleanName);
//     localStorage.setItem(PLAYER_PROFILE_KEY, JSON.stringify(profile));

//     try {
//       await addDoc(collection(db, "leaderboard"), {
//         name: cleanName,
//         type: accountType,
//         photoURL,
//         score: runScore,
//         character: (selectedCharacter?.name || "Runner").split(" ")[0],
//         createdAt: serverTimestamp(),
//       });
//       setScoreSubmitted(true);
//     } catch (err) {
//       console.error("Failed to save score:", err);
//       setAuthError("Could not save to cloud. Check Firebase config & rules.");
//     } finally {
//       setIsSaving(false);
//     }
//   };

//   const handleSocialConnect = async (provider, providerType, label) => {
//     setAuthError("");
//     try {
//       const result = await signInWithPopup(auth, provider);
//       const user = result.user;
//       const displayName = user.displayName || generateAnonName();
//       await recordHighscore(
//         displayName,
//         providerType,
//         user.photoURL || null,
//         score
//       );
//     } catch (err) {
//       console.error(`${label} Login error:`, err);
//       if (err.code === "auth/popup-closed-by-user") {
//         setAuthError(`${label} login popup was closed.`);
//       } else if (err.code === "auth/account-exists-with-different-credential") {
//         setAuthError(
//           "An account already exists with this email using Google or Facebook. Try the other button!"
//         );
//       } else {
//         setAuthError(
//           `${label} sign-in failed. Verify your provider & authorized domain in Firebase.`
//         );
//       }
//     }
//   };

//   const handleGameOver = () => {
//     setGameState("gameover");
//     setAuthError("");
//     setBestScore((prev) => Math.max(prev, score));

//     if (
//       (savedProfile?.type === "google" || savedProfile?.type === "facebook") &&
//       score > 0
//     ) {
//       recordHighscore(
//         savedProfile.name,
//         savedProfile.type,
//         savedProfile.photoURL,
//         score
//       );
//     } else {
//       setScoreSubmitted(false);
//     }
//   };

//   const startGame = () => {
//     setScore(0);
//     setScoreSubmitted(false);
//     setAuthError("");
//     setArenaStage(0);
//     setCountdownVal(3);
//     setContextLost(false);
//     setGameState("starting");
//   };

//   return (
//     <div
//       style={{
//         width: "100vw",
//         height: "100dvh",
//         position: "relative",
//         overflow: "hidden",
//         backgroundColor: "#08080f",
//         touchAction: "none",
//         userSelect: "none",
//         WebkitUserSelect: "none",
//       }}
//     >
//       {/* Mobile WebGL Context-Lost Recovery Banner */}
//       {contextLost && (
//         <div
//           style={{
//             position: "absolute",
//             inset: 0,
//             zIndex: 70,
//             background: "#08080f",
//             color: "#fff",
//             display: "flex",
//             flexDirection: "column",
//             alignItems: "center",
//             justifyContent: "center",
//             padding: 24,
//             textAlign: "center",
//           }}
//         >
//           <div style={{ fontSize: 17, fontWeight: 700, marginBottom: 8 }}>
//             Mobile graphics memory reset
//           </div>
//           <p style={{ color: "#9ca3af", fontSize: 13, marginBottom: 18 }}>
//             Your phone freed up 3D memory. Tap below to reload safely.
//           </p>
//           <button
//             onClick={() => {
//               setContextLost(false);
//               setGameState("select");
//             }}
//             style={{
//               padding: "12px 28px",
//               borderRadius: 999,
//               border: "none",
//               background: "#2589ff",
//               color: "#fff",
//               fontWeight: 700,
//               cursor: "pointer",
//             }}
//           >
//             Back to Character Select
//           </button>
//         </div>
//       )}

//       {/* STEP 1: CHARACTER SELECTION SCREEN WITH PORTRAIT IMAGES */}
//       {gameState === "select" && (
//         <div
//           style={{
//             position: "absolute",
//             inset: 0,
//             zIndex: 40,
//             background:
//               "radial-gradient(circle at top, #131b33 0%, #08080f 70%)",
//             display: "flex",
//             flexDirection: "column",
//             alignItems: "center",
//             justifyContent: "center",
//             color: "#fff",
//             textAlign: "center",
//             padding: "20px 16px",
//             overflowY: "auto",
//           }}
//         >
//           <img
//             src="/minigamelogo.png"
//             alt="PRODIGAL$ RUNNER MINIGAME"
//             style={{
//               width: "min(230px, 58vw)",
//               height: "auto",
//               marginBottom: 12,
//               objectFit: "contain",
//             }}
//           />

//           <p
//             style={{
//               color: "#93c5fd",
//               fontSize: "clamp(12px, 3.2vw, 14px)",
//               margin: "0 0 20px",
//               fontWeight: 600,
//             }}
//           >
//             Choose your character first to load the arena
//           </p>

//           <div
//             style={{
//               display: "grid",
//               gridTemplateColumns: "repeat(2, minmax(135px, 195px))",
//               gap: 14,
//               justifyContent: "center",
//               width: "100%",
//               maxWidth: 440,
//             }}
//           >
//             {CHARACTERS.map((char) => (
//               <button
//                 key={char.id}
//                 onClick={() => handleSelectCharacter(char)}
//                 style={{
//                   display: "flex",
//                   flexDirection: "column",
//                   alignItems: "center",
//                   padding: "12px 10px 14px",
//                   borderRadius: 16,
//                   border: "1px solid rgba(37, 137, 255, 0.45)",
//                   background: "rgba(17, 22, 38, 0.92)",
//                   color: "#fff",
//                   cursor: "pointer",
//                   boxShadow: "0 8px 24px rgba(0, 0, 0, 0.45)",
//                   transition: "transform 0.15s ease, border-color 0.15s ease",
//                 }}
//               >
//                 <div
//                   style={{
//                     width: "100%",
//                     aspectRatio: "1 / 1",
//                     borderRadius: 12,
//                     overflow: "hidden",
//                     backgroundColor: "#0c101d",
//                     marginBottom: 10,
//                     border: "1px solid rgba(255,255,255,0.1)",
//                   }}
//                 >
//                   <img
//                     src={char.image}
//                     alt={char.name}
//                     style={{
//                       width: "100%",
//                       height: "100%",
//                       objectFit: "cover",
//                       objectPosition: "top center",
//                       display: "block",
//                     }}
//                   />
//                 </div>

//                 <div
//                   style={{
//                     fontSize: 10,
//                     color: "#60a5fa",
//                     marginBottom: 2,
//                     textTransform: "uppercase",
//                     letterSpacing: 0.8,
//                     fontWeight: 700,
//                   }}
//                 >
//                   Select Runner
//                 </div>
//                 <div style={{ fontSize: 14, fontWeight: 700 }}>{char.name}</div>
//               </button>
//             ))}
//           </div>
//         </div>
//       )}

//       {/* STEP 2: STAGED CHARACTER & GPU SHADER LOADING SCREEN */}
//       {gameState === "loading" && selectedCharacter && (
//         <LoadingScreen
//           selectedCharacter={selectedCharacter}
//           shoeModels={activeShoeModels}
//           warmStep={warmStep}
//           onAdvanceWarmStep={() =>
//             setWarmStep((prev) => Math.min(activeShoeModels.length, prev + 1))
//           }
//           gpuReady={gpuReady}
//           onLoadComplete={() => setGameState("ready")}
//         />
//       )}

//       {/* STEP 3B: STAGED OBSTACLE LOADING SCREEN WHEN PRESSING PLAY NOW */}
//       {gameState === "starting" && selectedCharacter && (
//         <ArenaLoadingScreen
//           selectedCharacter={selectedCharacter}
//           poolSize={poolSize}
//           arenaStage={arenaStage}
//           onAdvanceArenaStage={() => setArenaStage((prev) => prev + 1)}
//           onDoneLoadingArena={() => {
//             setCountdownVal(3);
//             setGameState("countdown");
//           }}
//         />
//       )}

//       {/* STEP 3C: 3-2-1 COUNTDOWN BEFORE STARTING RUN */}
//       {gameState === "countdown" && (
//         <CountdownOverlay countValue={countdownVal} />
//       )}

//       {/* 3D CANVAS */}
//       {selectedCharacter && gameState !== "select" && (
//         <Canvas
//           dpr={isMobile ? [1, 1.25] : [1, 1.5]}
//           gl={{ powerPreference: "low-power", antialias: false }}
//           camera={{ position: [0, 0.3, 3.35], fov: 44 }}
//           onCreated={({ gl }) => {
//             const canvasEl = gl.domElement;
//             const handleLost = (e) => {
//               e.preventDefault();
//               setContextLost(true);
//             };
//             canvasEl.addEventListener("webglcontextlost", handleLost, false);
//           }}
//         >
//           <GameWorld
//             selectedCharacter={selectedCharacter}
//             gameState={gameState}
//             isMobile={isMobile}
//             poolSize={poolSize}
//             shoeModels={activeShoeModels}
//             warmStep={warmStep}
//             arenaStage={arenaStage}
//             onGameOver={handleGameOver}
//             onScore={setScore}
//             onGpuReady={() => setGpuReady(true)}
//           />
//         </Canvas>
//       )}

//       {/* HUD: Live Score on Top-Left */}
//       {gameState === "playing" && selectedCharacter && (
//         <div
//           style={{
//             position: "absolute",
//             top: 20,
//             left: 22,
//             color: "#fff",
//             fontSize: 20,
//             fontWeight: 700,
//             letterSpacing: 1,
//             pointerEvents: "none",
//           }}
//         >
//           SCORE: <span style={{ color: "#2589ff" }}>{score}</span>
//           <div style={{ fontSize: 13, color: "#888", marginTop: 4 }}>
//             BEST: {bestScore}
//           </div>
//           <div style={{ fontSize: 13, color: "#60a5fa", marginTop: 4 }}>
//             Playing as {selectedCharacter.name}
//           </div>
//         </div>
//       )}

//       {/* Side Logo + Global Top 5 Highscore Leaderboard */}
//       {gameState !== "loading" &&
//         gameState !== "starting" &&
//         gameState !== "countdown" && (
//           <div
//             style={{
//               position: "absolute",
//               top: 16,
//               right: 16,
//               zIndex: 45,
//               display: "flex",
//               flexDirection: "column",
//               alignItems: "flex-end",
//               gap: 10,
//               pointerEvents: "auto",
//             }}
//           >
//             {gameState !== "select" && (
//               <img
//                 src="/prodigalslogo.png"
//                 alt="PRODIGAL$"
//                 style={{
//                   width: "clamp(95px, 18vw, 145px)",
//                   height: "auto",
//                   objectFit: "contain",
//                   opacity: 0.92,
//                   pointerEvents: "none",
//                 }}
//               />
//             )}

//             {/* Global Leaderboard Widget */}
//             <div
//               style={{
//                 background: "rgba(12, 15, 26, 0.82)",
//                 backdropFilter: "blur(8px)",
//                 border: "1px solid rgba(37, 137, 255, 0.35)",
//                 borderRadius: 14,
//                 padding: "10px 12px",
//                 width: "clamp(170px, 40vw, 235px)",
//                 color: "#fff",
//                 boxShadow: "0 8px 24px rgba(0, 0, 0, 0.45)",
//               }}
//             >
//               <div
//                 onClick={() => setShowBoardMobile((prev) => !prev)}
//                 style={{
//                   display: "flex",
//                   alignItems: "center",
//                   justifyContent: "space-between",
//                   fontSize: 11,
//                   fontWeight: 800,
//                   letterSpacing: 1,
//                   color: "#60a5fa",
//                   cursor: "pointer",
//                 }}
//               >
//                 <span>GLOBAL TOP 5</span>
//                 <span style={{ fontSize: 10, color: "#9ca3af" }}>
//                   {showBoardMobile ? "HIDE" : "SHOW"}
//                 </span>
//               </div>

//               {showBoardMobile && (
//                 <div
//                   style={{
//                     marginTop: 8,
//                     display: "flex",
//                     flexDirection: "column",
//                     gap: 6,
//                   }}
//                 >
//                   {leaderboard.length === 0 ? (
//                     <div style={{ fontSize: 11, color: "#9ca3af" }}>
//                       No scores yet. Be #1!
//                     </div>
//                   ) : (
//                     leaderboard.map((entry, idx) => (
//                       <div
//                         key={entry.id}
//                         style={{
//                           display: "flex",
//                           alignItems: "center",
//                           justifyContent: "space-between",
//                           fontSize: 12,
//                           paddingBottom: 4,
//                           borderBottom:
//                             idx < leaderboard.length - 1
//                               ? "1px solid rgba(255,255,255,0.08)"
//                               : "none",
//                         }}
//                       >
//                         <div
//                           style={{
//                             display: "flex",
//                             alignItems: "center",
//                             gap: 5,
//                             overflow: "hidden",
//                             textOverflow: "ellipsis",
//                             whiteSpace: "nowrap",
//                             maxWidth: "72%",
//                           }}
//                         >
//                           <span
//                             style={{
//                               color: idx === 0 ? "#facc15" : "#60a5fa",
//                               fontWeight: 700,
//                             }}
//                           >
//                             #{idx + 1}
//                           </span>
//                           {entry.photoURL && (
//                             <img
//                               src={entry.photoURL}
//                               alt=""
//                               style={{
//                                 width: 15,
//                                 height: 15,
//                                 borderRadius: "50%",
//                                 objectFit: "cover",
//                               }}
//                             />
//                           )}
//                           <span style={{ fontWeight: 600 }}>{entry.name}</span>
//                         </div>
//                         <span style={{ fontWeight: 700, color: "#93c5fd" }}>
//                           {entry.score}
//                         </span>
//                       </div>
//                     ))
//                   )}
//                 </div>
//               )}
//             </div>
//           </div>
//         )}

//       {/* STEP 3: READY (PLAY BUTTON) & GAME OVER OVERLAY */}
//       {(gameState === "ready" || gameState === "gameover") &&
//         selectedCharacter && (
//           <div
//             style={{
//               position: "absolute",
//               inset: 0,
//               background:
//                 "linear-gradient(to bottom, rgba(8,8,15,0.75) 0%, rgba(8,8,15,0.0) 26%, rgba(8,8,15,0.0) 64%, rgba(8,8,15,0.92) 100%)",
//               display: "flex",
//               flexDirection: "column",
//               alignItems: "center",
//               justifyContent: "space-between",
//               color: "#fff",
//               textAlign: "center",
//               padding: "16px 16px 24px",
//               pointerEvents: "none",
//             }}
//           >
//             {/* Top Header */}
//             <div style={{ maxWidth: "60vw" }}>
//               <h1
//                 style={{
//                   fontSize: "clamp(24px, 5vw, 36px)",
//                   margin: 0,
//                   letterSpacing: 1.5,
//                 }}
//               >
//                 {gameState === "ready" ? "READY TO RUN!" : "CRASHED!"}
//               </h1>
//               <p
//                 style={{
//                   color: "#d1d5db",
//                   marginTop: 6,
//                   fontSize: "clamp(12px, 3.2vw, 14px)",
//                 }}
//               >
//                 {gameState === "ready"
//                   ? "Swipe or use A / D • Swipe Up, Tap, or SPACE to jump"
//                   : `Final Score: ${score} • Best: ${bestScore}`}
//               </p>
//             </div>

//             {/* Minigame Logo Higher Up Just Below "Swipe or use A / D..." */}
//             {gameState === "ready" && (
//               <div
//                 style={{
//                   position: "absolute",
//                   top: MINIGAME_LOGO_TOP,
//                   left: "50%",
//                   transform: "translateX(-50%)",
//                   pointerEvents: "none",
//                   zIndex: 10,
//                 }}
//               >
//                 <img
//                   src="/minigamelogo.png"
//                   alt="PRODIGAL$ RUNNER MINIGAME"
//                   style={{
//                     width: "min(230px, 56vw)",
//                     height: "auto",
//                     objectFit: "contain",
//                     filter: "drop-shadow(0 6px 18px rgba(37, 137, 255, 0.45))",
//                   }}
//                 />
//               </div>
//             )}

//             {/* Bottom Score Save Card & Play Button */}
//             <div
//               style={{
//                 pointerEvents: "auto",
//                 display: "flex",
//                 flexDirection: "column",
//                 alignItems: "center",
//                 gap: 10,
//                 maxWidth: 760,
//                 width: "100%",
//               }}
//             >
//               {/* Save Highscore Prompt on Crash */}
//               {gameState === "gameover" && score > 0 && (
//                 <div
//                   style={{
//                     background: "rgba(15, 20, 36, 0.92)",
//                     border: "1px solid rgba(37, 137, 255, 0.45)",
//                     borderRadius: 16,
//                     padding: "12px 16px",
//                     width: "min(400px, 92vw)",
//                     boxShadow: "0 10px 30px rgba(0, 0, 0, 0.55)",
//                     marginBottom: 4,
//                   }}
//                 >
//                   {!scoreSubmitted ? (
//                     <>
//                       <div
//                         style={{
//                           fontSize: 13,
//                           fontWeight: 700,
//                           color: "#93c5fd",
//                           marginBottom: 8,
//                         }}
//                       >
//                         Save your score ({score}) to the Global Leaderboard!
//                       </div>

//                       {/* Username Input + Save Button */}
//                       <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
//                         <input
//                           type="text"
//                           maxLength={18}
//                           placeholder="Enter username..."
//                           value={usernameInput}
//                           disabled={isSaving}
//                           onChange={(e) => setUsernameInput(e.target.value)}
//                           style={{
//                             flex: 1,
//                             padding: "8px 12px",
//                             borderRadius: 10,
//                             border: "1px solid rgba(255,255,255,0.2)",
//                             background: "rgba(8, 10, 18, 0.9)",
//                             color: "#fff",
//                             fontSize: 13,
//                             outline: "none",
//                           }}
//                         />
//                         <button
//                           disabled={isSaving}
//                           onClick={() =>
//                             recordHighscore(
//                               usernameInput || generateAnonName(),
//                               usernameInput.trim() ? "custom" : "guest"
//                             )
//                           }
//                           style={{
//                             padding: "8px 14px",
//                             borderRadius: 10,
//                             border: "none",
//                             background: "#2589ff",
//                             color: "#fff",
//                             fontSize: 13,
//                             fontWeight: 700,
//                             cursor: isSaving ? "not-allowed" : "pointer",
//                             opacity: isSaving ? 0.6 : 1,
//                           }}
//                         >
//                           {isSaving ? "..." : "Save"}
//                         </button>
//                       </div>

//                       {/* Google & Facebook Login Buttons with Side Logos */}
//                       <div
//                         style={{
//                           display: "flex",
//                           flexDirection: "column",
//                           gap: 6,
//                           marginBottom: 6,
//                         }}
//                       >
//                         {/* Google Login Button */}
//                         <button
//                           disabled={isSaving}
//                           onClick={() =>
//                             handleSocialConnect(
//                               googleProvider,
//                               "google",
//                               "Google"
//                             )
//                           }
//                           style={{
//                             display: "flex",
//                             alignItems: "center",
//                             justifyContent: "center",
//                             gap: 8,
//                             width: "100%",
//                             padding: "8px 12px",
//                             borderRadius: 10,
//                             border: "none",
//                             background: "#ffffff",
//                             color: "#1f1f1f",
//                             fontSize: 12,
//                             fontWeight: 700,
//                             cursor: isSaving ? "not-allowed" : "pointer",
//                           }}
//                         >
//                           <svg
//                             width="16"
//                             height="16"
//                             viewBox="0 0 48 48"
//                             aria-hidden="true"
//                           >
//                             <path
//                               fill="#EA4335"
//                               d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
//                             />
//                             <path
//                               fill="#4285F4"
//                               d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
//                             />
//                             <path
//                               fill="#FBBC05"
//                               d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
//                             />
//                             <path
//                               fill="#34A853"
//                               d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
//                             />
//                           </svg>
//                           <span>Continue with Google</span>
//                         </button>

//                         {/* Facebook Login Button */}
//                         <button
//                           disabled={isSaving}
//                           onClick={() =>
//                             handleSocialConnect(
//                               facebookProvider,
//                               "facebook",
//                               "Facebook"
//                             )
//                           }
//                           style={{
//                             display: "flex",
//                             alignItems: "center",
//                             justifyContent: "center",
//                             gap: 8,
//                             width: "100%",
//                             padding: "8px 12px",
//                             borderRadius: 10,
//                             border: "none",
//                             background: "#1877F2",
//                             color: "#ffffff",
//                             fontSize: 12,
//                             fontWeight: 700,
//                             cursor: isSaving ? "not-allowed" : "pointer",
//                           }}
//                         >
//                           <svg
//                             width="16"
//                             height="16"
//                             viewBox="0 0 24 24"
//                             fill="#ffffff"
//                             aria-hidden="true"
//                           >
//                             <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
//                           </svg>
//                           <span>Continue with Facebook</span>
//                         </button>
//                       </div>

//                       {/* Anonymous Guest Option */}
//                       <button
//                         disabled={isSaving}
//                         onClick={() =>
//                           recordHighscore(
//                             savedProfile?.type === "guest"
//                               ? savedProfile.name
//                               : generateAnonName(),
//                             "guest"
//                           )
//                         }
//                         style={{
//                           width: "100%",
//                           padding: "7px 10px",
//                           borderRadius: 10,
//                           border: "1px solid rgba(255,255,255,0.22)",
//                           background: "rgba(255,255,255,0.08)",
//                           color: "#d1d5db",
//                           fontSize: 12,
//                           fontWeight: 600,
//                           cursor: isSaving ? "not-allowed" : "pointer",
//                         }}
//                       >
//                         Guest (Anonymous)
//                       </button>

//                       {authError && (
//                         <div
//                           style={{
//                             fontSize: 11,
//                             color: "#fbbf24",
//                             marginTop: 6,
//                             lineHeight: 1.35,
//                           }}
//                         >
//                           {authError}
//                         </div>
//                       )}
//                     </>
//                   ) : (
//                     <div
//                       style={{
//                         fontSize: 13,
//                         fontWeight: 700,
//                         color: "#4ade80",
//                       }}
//                     >
//                       Saved globally as {savedProfile?.name}!
//                     </div>
//                   )}
//                 </div>
//               )}

//               {/* Selected Character Confirmation Text */}
//               <div
//                 style={{
//                   fontSize: 15,
//                   fontWeight: 600,
//                   color: "#93c5fd",
//                   letterSpacing: 0.4,
//                 }}
//               >
//                 Playing as {selectedCharacter.name}
//               </div>

//               {/* Play / Retry + Change Character Buttons */}
//               <div
//                 style={{
//                   display: "flex",
//                   gap: 10,
//                   flexWrap: "wrap",
//                   justifyContent: "center",
//                   marginTop: 2,
//                 }}
//               >
//                 <button
//                   onClick={startGame}
//                   style={{
//                     padding: "14px 40px",
//                     fontSize: 16,
//                     fontWeight: 700,
//                     borderRadius: 50,
//                     border: "none",
//                     background: "#2589ff",
//                     color: "#fff",
//                     cursor: "pointer",
//                     boxShadow: "0 6px 24px rgba(37, 137, 255, 0.45)",
//                   }}
//                 >
//                   {gameState === "ready" ? "PLAY NOW" : "PLAY AGAIN"}
//                 </button>

//                 <button
//                   onClick={() => setGameState("select")}
//                   style={{
//                     padding: "14px 22px",
//                     fontSize: 14,
//                     fontWeight: 600,
//                     borderRadius: 50,
//                     border: "1px solid rgba(255,255,255,0.25)",
//                     background: "rgba(17, 19, 28, 0.85)",
//                     color: "#d1d5db",
//                     cursor: "pointer",
//                   }}
//                 >
//                   Change Character
//                 </button>
//               </div>
//             </div>
//           </div>
//         )}
//     </div>
//   );
// } // *