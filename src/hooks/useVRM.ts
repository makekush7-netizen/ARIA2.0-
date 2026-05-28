import { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { VRM, VRMLoaderPlugin } from '@pixiv/three-vrm';

// Mixamo to VRM Bone Mapping
const mixamoVRMRigMap: Record<string, string> = {
  mixamorigHips: 'hips',
  mixamorigSpine: 'spine',
  mixamorigSpine1: 'chest',
  mixamorigSpine2: 'upperChest',
  mixamorigNeck: 'neck',
  mixamorigHead: 'head',
  mixamorigLeftShoulder: 'leftShoulder',
  mixamorigLeftArm: 'leftUpperArm',
  mixamorigLeftForeArm: 'leftLowerArm',
  mixamorigLeftHand: 'leftHand',
  mixamorigRightShoulder: 'rightShoulder',
  mixamorigRightArm: 'rightUpperArm',
  mixamorigRightForeArm: 'rightLowerArm',
  mixamorigRightHand: 'rightHand',
  mixamorigLeftUpLeg: 'leftUpperLeg',
  mixamorigLeftLeg: 'leftLowerLeg',
  mixamorigLeftFoot: 'leftFoot',
  mixamorigRightUpLeg: 'rightUpperLeg',
  mixamorigRightLeg: 'rightLowerLeg',
  mixamorigRightFoot: 'rightFoot',
};

export function useVRM(isSpeaking: boolean = false) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [loadingStatus, setLoadingStatus] = useState('Initializing canvas...');
  const [isLoaded, setIsLoaded] = useState(false);
  const [currentEmotion, setCurrentEmotion] = useState('neutral');
  const [currentAnimation, setCurrentAnimation] = useState<'idle' | 'talking'>('idle');

  // Three.js internal references
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const vrmRef = useRef<VRM | null>(null);
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const actionsRef = useRef<Record<string, THREE.AnimationAction>>({});
  const activeActionRef = useRef<THREE.AnimationAction | null>(null);

  // Sync isSpeaking to play proper animation
  const isSpeakingRef = useRef(isSpeaking);
  useEffect(() => {
    isSpeakingRef.current = isSpeaking;
    if (isSpeaking) {
      playAnimation('talking');
    } else if (isLoaded) {
      playAnimation('idle');
    }
  }, [isSpeaking, isLoaded]);


  // Retargeting Mixamo FBX animations to VRM
  const loadMixamoAnimation = useCallback(async (url: string, vrm: VRM): Promise<THREE.AnimationClip> => {
    const loader = new FBXLoader();
    const asset = await loader.loadAsync(url);
    
    // Find Mixamo animation clip
    const clip = THREE.AnimationClip.findByName(asset.animations, 'mixamo.com');
    if (!clip) throw new Error(`No Mixamo clip found at ${url}`);

    const tracks: THREE.KeyframeTrack[] = [];
    const restRotationInverse = new THREE.Quaternion();
    const parentRestWorldRotation = new THREE.Quaternion();
    const quatA = new THREE.Quaternion();
    const vec3 = new THREE.Vector3();

    // Scale translation to target VRM hips size
    const hipsNode = asset.getObjectByName('mixamorigHips');
    const motionHipsHeight = hipsNode ? hipsNode.position.y : 1.0;
    
    const vrmHips = vrm.humanoid?.getNormalizedBoneNode('hips');
    const vrmHipsY = vrmHips ? vrmHips.getWorldPosition(vec3).y : 1.0;
    const vrmRootY = vrm.scene.getWorldPosition(new THREE.Vector3()).y;
    const vrmHipsHeight = Math.abs(vrmHipsY - vrmRootY);
    const hipsPositionScale = vrmHipsHeight / motionHipsHeight;

    clip.tracks.forEach((track) => {
      const trackSplitted = track.name.split('.');
      const mixamoRigName = trackSplitted[0];
      const vrmBoneName = mixamoVRMRigMap[mixamoRigName];
      const vrmNode = vrm.humanoid?.getNormalizedBoneNode(vrmBoneName as any);
      const vrmNodeName = vrmNode?.name;
      const mixamoRigNode = asset.getObjectByName(mixamoRigName);

      if (vrmNodeName && mixamoRigNode) {
        const propertyName = trackSplitted[1];
        mixamoRigNode.getWorldQuaternion(restRotationInverse).invert();
        if (mixamoRigNode.parent) {
          mixamoRigNode.parent.getWorldQuaternion(parentRestWorldRotation);
        } else {
          parentRestWorldRotation.identity();
        }

        if (track instanceof THREE.QuaternionKeyframeTrack) {
          const values = new Float32Array(track.values.length);
          for (let i = 0; i < track.values.length; i += 4) {
            const flatQuat = track.values.slice(i, i + 4);
            quatA.fromArray(flatQuat);
            quatA.premultiply(parentRestWorldRotation).multiply(restRotationInverse);
            quatA.toArray(flatQuat);
            values[i] = flatQuat[0];
            values[i + 1] = flatQuat[1];
            values[i + 2] = flatQuat[2];
            values[i + 3] = flatQuat[3];
          }

          tracks.push(
            new THREE.QuaternionKeyframeTrack(
              `${vrmNodeName}.${propertyName}`,
              track.times,
              // vrm v0.0 models standard coordinates rotation inversion
              values.map((v, i) => (vrm.meta?.metaVersion === '0' && i % 2 === 0 ? -v : v))
            )
          );
        } else if (track instanceof THREE.VectorKeyframeTrack) {
          const value = track.values.map(
            (v, i) => (vrm.meta?.metaVersion === '0' && i % 3 !== 1 ? -v : v) * hipsPositionScale
          );
          tracks.push(
            new THREE.VectorKeyframeTrack(`${vrmNodeName}.${propertyName}`, track.times, value)
          );
        }
      }
    });

    return new THREE.AnimationClip('vrmAnimation', clip.duration, tracks);
  }, []);

  // Sets expression on VRM
  const setExpression = useCallback((name: string) => {
    const vrm = vrmRef.current;
    if (!vrm || !vrm.expressionManager) return;

    const allExprs = ['happy', 'sad', 'angry', 'surprised', 'neutral'];
    allExprs.forEach((e) => {
      try {
        vrm.expressionManager!.setValue(e, 0);
      } catch {}
    });

    if (name !== 'neutral') {
      try {
        vrm.expressionManager.setValue(name, 1.0);
      } catch {}
    }
    setCurrentEmotion(name);
  }, []);

  // Flash expression and reset to neutral after duration
  const flashExpression = useCallback((name: string, duration = 3000) => {
    setExpression(name);
    if (name !== 'neutral') {
      setTimeout(() => {
        setExpression('neutral');
      }, duration);
    }
  }, [setExpression]);

  // Set lip-sync mouth shape (for jaw opening amplitude)
  const setLipSync = useCallback((value: number) => {
    const vrm = vrmRef.current;
    if (!vrm || !vrm.expressionManager) return;
    try {
      // 'aa' is the standard jaw opening shapekey in VRM
      vrm.expressionManager.setValue('aa', Math.min(Math.max(value, 0), 1.0));
    } catch {}
  }, []);

  // Transition animation clip
  const playAnimation = useCallback((name: 'idle' | 'talking') => {
    const action = actionsRef.current[name];
    if (!action) return;

    const currentActive = activeActionRef.current;
    if (currentActive && currentActive !== action) {
      action.reset().play();
      action.crossFadeFrom(currentActive, 0.3, true);
    } else if (!currentActive) {
      action.play();
    }
    activeActionRef.current = action;
    setCurrentAnimation(name);
  }, []);

  // Initialize Three.js canvas & load VRM
  useEffect(() => {
    if (!containerRef.current) return;

    // 1. Create Scene
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // 2. Camera setup
    const camera = new THREE.PerspectiveCamera(
      28,
      containerRef.current.clientWidth / containerRef.current.clientHeight,
      0.1,
      20
    );
    camera.position.set(0, 1.35, 2.5); // Focus closer on character
    cameraRef.current = camera;

    // 3. Renderer with NoToneMapping to fix rendering colors clipping to white
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(containerRef.current.clientWidth, containerRef.current.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping; // MToon shader colors are vivid with NoToneMapping!
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // 4. Lights
    const directionalLight = new THREE.DirectionalLight(0xffffff, 1.0);
    directionalLight.position.set(1.0, 2.0, 3.0).normalize();
    scene.add(directionalLight);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.65);
    scene.add(ambientLight);

    // 5. Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.25, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.enablePan = false;
    controls.minDistance = 1.0;
    controls.maxDistance = 5.0;
    controls.update();
    controlsRef.current = controls;

    // 6. Loading Manager
    const manager = new THREE.LoadingManager();
    manager.onProgress = (_, loaded, total) => {
      const pct = (loaded / total) * 100;
      setLoadingProgress(pct);
      setLoadingStatus(`Loading character... ${Math.round(pct)}%`);
    };

    manager.onLoad = () => {
      setLoadingStatus('Ready');
      setIsLoaded(true);
    };

    // 7. Load VRM Model
    const loader = new GLTFLoader(manager);
    loader.register((parser) => new VRMLoaderPlugin(parser));

    setLoadingStatus('Loading VRM file...');
    loader.load(
      '/models/AvatarSample_I.vrm',
      async (gltf) => {
        try {
          const vrm = gltf.userData.vrm as VRM;
          if (!vrm) {
            console.error('No VRM data found in loaded GLTF');
            setLoadingStatus('Error: Invalid VRM model.');
            return;
          }
          
          vrmRef.current = vrm;
          scene.add(vrm.scene);
          
          // Prevent frustum culling from slicing character meshes
          vrm.scene.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
              obj.frustumCulled = false;
            }
          });

          // Initialize Animation Mixer
          const mixer = new THREE.AnimationMixer(vrm.scene);
          mixerRef.current = mixer;

          try {
            setLoadingStatus('Parsing animations...');
            // Load Mixamo FBX animations dynamically retargeted
            const idleClip = await loadMixamoAnimation('/animations/idle.fbx', vrm);
            const talkingClip = await loadMixamoAnimation('/animations/talking.fbx', vrm);

            actionsRef.current['idle'] = mixer.clipAction(idleClip);
            actionsRef.current['talking'] = mixer.clipAction(talkingClip);

            // Play idle by default
            playAnimation('idle');
          } catch (animErr) {
            console.error('Error loading animations:', animErr);
            setLoadingStatus('Warning: Animations failed to load. Operating in static pose.');
            // Mark as loaded even without animations
            setIsLoaded(true);
          }
        } catch (err) {
          console.error('Error processing VRM model:', err);
          setLoadingStatus('Error processing avatar.');
        }
      },
      (progress) => {
        const pct = (progress.loaded / progress.total) * 100;
        setLoadingProgress(pct);
        setLoadingStatus(`Loading character... ${Math.round(pct)}%`);
      },
      (err) => {
        console.error('VRM loading error:', err);
        setLoadingStatus(`Error loading avatar: ${err.message}`);
      }
    );

    // 8. Animation/Blink Logic and Render Loop
    const clock = new THREE.Clock();
    let blinkPhase = 0;
    let blinkTimer = 0;
    let nextBlinkTime = 2 + Math.random() * 4;

    let requestID: number;
    const animate = () => {
      requestID = requestAnimationFrame(animate);
      const delta = clock.getDelta();
      const time = clock.getElapsedTime();

      // Controls damping update
      controls.update();

      // Mixer update
      if (mixerRef.current) {
        mixerRef.current.update(delta);
      }

      const vrm = vrmRef.current;
      if (vrm) {
        // Auto-blink mechanism
        if (vrm.expressionManager) {
          if (blinkPhase === 0) {
            blinkTimer += delta;
            if (blinkTimer > nextBlinkTime) {
              blinkPhase = 1;
              blinkTimer = 0;
              nextBlinkTime = 2 + Math.random() * 4;
            }
          } else if (blinkPhase === 1) {
            let v = vrm.expressionManager.getValue('blink') || 0;
            v += delta * 14;
            if (v >= 1.0) {
              v = 1.0;
              blinkPhase = 2;
            }
            vrm.expressionManager.setValue('blink', v);
          } else if (blinkPhase === 2) {
            let v = vrm.expressionManager.getValue('blink') || 1.0;
            v -= delta * 14;
            if (v <= 0) {
              v = 0;
              blinkPhase = 0;
            }
            vrm.expressionManager.setValue('blink', v);
          }

          // Dynamic conversational lip sync mouth oscillation
          if (isSpeakingRef.current) {
            const lipValue = Math.sin(time * 15) * 0.4 + 0.4;
            vrm.expressionManager.setValue('aa', lipValue);
          } else {
            vrm.expressionManager.setValue('aa', 0.0);
          }
        }

        // Add periodic breathing / sway to spine & shoulders
        const spine = vrm.humanoid?.getNormalizedBoneNode('spine');
        const neck = vrm.humanoid?.getNormalizedBoneNode('neck');
        
        if (spine) {
          // Breathing chest breathing rotation offsets (sine wave)
          spine.rotation.z = Math.sin(time * 1.5) * 0.005;
          spine.rotation.x = Math.sin(time * 0.8) * 0.008;
        }
        if (neck) {
          // Subtle idle head swaying
          neck.rotation.y = Math.sin(time * 0.5) * 0.02;
        }

        // Apply VRM internal calculations
        vrm.update(delta);
      }

      renderer.render(scene, camera);
    };

    animate();

    // 9. Window Resize handler
    const handleResize = () => {
      if (!containerRef.current || !cameraRef.current || !rendererRef.current) return;
      const width = containerRef.current.clientWidth;
      const height = containerRef.current.clientHeight;

      cameraRef.current.aspect = width / height;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(width, height);
    };

    window.addEventListener('resize', handleResize);

    // 10. Cleanups
    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(requestID);
      
      if (rendererRef.current) {
        if (rendererRef.current.domElement && containerRef.current) {
          containerRef.current.removeChild(rendererRef.current.domElement);
        }
        rendererRef.current.dispose();
      }
    };
  }, [playAnimation, loadMixamoAnimation]);

  return {
    containerRef,
    loadingProgress,
    loadingStatus,
    isLoaded,
    currentEmotion,
    currentAnimation,
    setExpression,
    flashExpression,
    playAnimation,
    setLipSync,
  };
}
