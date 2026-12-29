import * as THREE from 'three';
import {
  BALL_RADIUS,
  DefenderArchetype,
  getPitchBounds,
  GOAL_HALF_WIDTH,
  GOAL_HEIGHT,
  GOAL_Z_ATTACK,
  POST_RADIUS,
} from './physics';
import { MatchTeamRosters } from './elevenVsEleven';
import {
  createBannerTexture,
  createBuildingFacadeTexture,
  createContactShadowTexture,
  createEarthBelowTexture,
  createJerseyTexture,
  createOverheadNameplateTexture,
  createPitchTexture,
  createSoccerBallTexture,
  createStationSignTexture,
  createTacticalBoardTexture,
} from './textures';
import {
  getOpenWorldGroundHeight,
  OPEN_WORLD_NPCS,
  OpenWorldFastZoneId,
} from './openWorldStory';
import { OpponentFixture, OpenWorldGymExerciseId, StageConfig } from './types';

const _v3 = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();

export interface PlayerAvatarMeshes {
  group: THREE.Group;
  hipsGroup: THREE.Group;
  torsoPivot: THREE.Group;
  torso: THREE.Mesh;
  headGroup: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftKnee: THREE.Group;
  rightKnee: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftElbow: THREE.Group;
  rightElbow: THREE.Group;
  leftDumbbell: THREE.Group;
  rightDumbbell: THREE.Group;
  telegraphRing: THREE.Mesh;
  contactShadow: THREE.Mesh;
}

export interface BallCarrierIndicator {
  group: THREE.Group;
  turfRing: THREE.Mesh;
  beaconArrow: THREE.Mesh;
}

export interface WorldHandles {
  root: THREE.Group;
  ballGroup: THREE.Group;
  ballMesh: THREE.Mesh;
  ballShadow: THREE.Mesh;
  carrierIndicator: BallCarrierIndicator;
  playerAvatarMeshes: PlayerAvatarMeshes;
  gkMeshes: PlayerAvatarMeshes;
  ourGkMeshes: PlayerAvatarMeshes;
  teammateMeshes: PlayerAvatarMeshes;
  teammateMeshesList: PlayerAvatarMeshes[];
  defenderMeshes: PlayerAvatarMeshes[];
  rainPoints: THREE.Points | null;
  cloudGroups: THREE.Group[];
  tunnelGroup: THREE.Group | null;
  beachWaterMesh: THREE.Mesh | null;
  crowdMesh: THREE.InstancedMesh | null;
  crowdBasePositions: { x: number; y: number; z: number }[];
  dispose: () => void;
}

export interface LockerRoomHandles {
  root: THREE.Group;
  ballMesh: THREE.Mesh;
  jerseyGroup: THREE.Group;
  dispose: () => void;
}

export type OpenWorldZoneId = OpenWorldFastZoneId;

export interface OpenWorldStation {
  id: OpenWorldZoneId;
  titleAr: string;
  subtitleAr: string;
  x: number;
  z: number;
  radius: number;
  beaconMesh: THREE.Mesh;
}

export interface OpenWorldNpcActor {
  id: string;
  nameAr: string;
  roleAr: string;
  x: number;
  z: number;
  homeX: number;
  homeZ: number;
  baseYaw: number;
  yaw: number;
  waypoints: [number, number][];
  waypointIdx: number;
  paceSpeed: number;
  activity: 'walk' | 'jog' | 'warmup';
  walked: number;
  pauseTimer: number;
  avatar: PlayerAvatarMeshes;
  greetTimer: number;
}

export interface OpenWorldCarActor {
  mesh: THREE.Group;
  z: number;
  y: number;
  speed: number;
  minX: number;
  maxX: number;
}

export interface OpenWorldHandles {
  root: THREE.Group;
  playerAvatar: PlayerAvatarMeshes;
  playerMarker: THREE.Mesh;
  companionAvatar: PlayerAvatarMeshes;
  npcActors: OpenWorldNpcActor[];
  carActors: OpenWorldCarActor[];
  practiceBallGroup: THREE.Group;
  practiceBallMesh: THREE.Mesh;
  oceanMesh: THREE.Mesh;
  fountainWater: THREE.Mesh;
  stations: OpenWorldStation[];
  dispose: () => void;
}

export const GYM_EQUIPMENT_ANCHORS: Record<
  OpenWorldGymExerciseId,
  { x: number; y: number; z: number; yaw: number; camOffsetX: number; camOffsetY: number; camOffsetZ: number }
> = {
  dumbbells: {
    x: 30.2,
    y: 0.14,
    z: -55.2,
    yaw: Math.PI * 0.85,
    camOffsetX: 2.35,
    camOffsetY: 1.85,
    camOffsetZ: 3.15,
  },
  squats: {
    x: 34.0,
    y: 0.14,
    z: -57.2,
    yaw: Math.PI,
    camOffsetX: -2.45,
    camOffsetY: 1.75,
    camOffsetZ: 3.45,
  },
  treadmill: {
    x: 38.0,
    y: 0.42,
    z: -55.8,
    yaw: 0.2,
    camOffsetX: -2.75,
    camOffsetY: 1.95,
    camOffsetZ: 2.55,
  },
};

export function buildGoalGroup(
  goalZ: number = GOAL_Z_ATTACK,
  backDir: -1 | 1 = -1,
  goalHalfWidth: number = GOAL_HALF_WIDTH,
  goalHeight: number = GOAL_HEIGHT,
): THREE.Group {
  const goal = new THREE.Group();

  const postMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.25,
    metalness: 0.75,
  });
  const basePlateMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.65,
    metalness: 0.5,
  });
  const netMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.85,
    metalness: 0.05,
    wireframe: true,
    transparent: true,
    opacity: 0.55,
  });

  const postGeo = new THREE.CylinderGeometry(
    POST_RADIUS,
    POST_RADIUS,
    goalHeight,
    16,
  );
  const leftPost = new THREE.Mesh(postGeo, postMat);
  leftPost.position.set(-goalHalfWidth, goalHeight / 2, goalZ);
  leftPost.castShadow = true;

  const rightPost = new THREE.Mesh(postGeo, postMat);
  rightPost.position.set(goalHalfWidth, goalHeight / 2, goalZ);
  rightPost.castShadow = true;

  const crossbarGeo = new THREE.CylinderGeometry(
    POST_RADIUS,
    POST_RADIUS,
    goalHalfWidth * 2 + POST_RADIUS * 2,
    16,
  );
  const crossbar = new THREE.Mesh(crossbarGeo, postMat);
  crossbar.rotation.z = Math.PI / 2;
  crossbar.position.set(0, goalHeight, goalZ);
  crossbar.castShadow = true;

  const plateGeo = new THREE.CylinderGeometry(0.18, 0.2, 0.06, 12);
  const plateL = new THREE.Mesh(plateGeo, basePlateMat);
  plateL.position.set(-goalHalfWidth, 0.03, goalZ);
  const plateR = new THREE.Mesh(plateGeo, basePlateMat);
  plateR.position.set(goalHalfWidth, 0.03, goalZ);

  const depth = goalHalfWidth > 3.2 ? 2.1 : 1.65;
  const halfDepthZ = goalZ + backDir * (depth / 2);
  const fullBackZ = goalZ + backDir * depth;

  const backSupportGeo = new THREE.CylinderGeometry(0.045, 0.045, depth, 10);
  const backTopL = new THREE.Mesh(backSupportGeo, basePlateMat);
  backTopL.rotation.x = Math.PI / 2;
  backTopL.position.set(-goalHalfWidth, goalHeight - 0.1, halfDepthZ);

  const backTopR = new THREE.Mesh(backSupportGeo, basePlateMat);
  backTopR.rotation.x = Math.PI / 2;
  backTopR.position.set(goalHalfWidth, goalHeight - 0.1, halfDepthZ);

  const backPostGeo = new THREE.CylinderGeometry(0.045, 0.045, goalHeight - 0.1, 10);
  const backPostL = new THREE.Mesh(backPostGeo, basePlateMat);
  backPostL.position.set(-goalHalfWidth, (goalHeight - 0.1) / 2, fullBackZ);

  const backPostR = new THREE.Mesh(backPostGeo, basePlateMat);
  backPostR.position.set(goalHalfWidth, (goalHeight - 0.1) / 2, fullBackZ);

  const backNet = new THREE.Mesh(
    new THREE.PlaneGeometry(goalHalfWidth * 2, goalHeight - 0.1, 16, 8),
    netMat,
  );
  backNet.position.set(0, (goalHeight - 0.1) / 2, fullBackZ);

  const topNet = new THREE.Mesh(
    new THREE.PlaneGeometry(goalHalfWidth * 2, depth, 16, 6),
    netMat,
  );
  topNet.rotation.x = Math.PI / 2;
  topNet.position.set(0, goalHeight - 0.1, halfDepthZ);

  const sideNetGeo = new THREE.PlaneGeometry(depth, goalHeight - 0.1, 6, 8);
  const sideNetL = new THREE.Mesh(sideNetGeo, netMat);
  sideNetL.rotation.y = Math.PI / 2;
  sideNetL.position.set(-goalHalfWidth, (goalHeight - 0.1) / 2, halfDepthZ);

  const sideNetR = new THREE.Mesh(sideNetGeo, netMat);
  sideNetR.rotation.y = Math.PI / 2;
  sideNetR.position.set(goalHalfWidth, (goalHeight - 0.1) / 2, halfDepthZ);

  goal.add(
    leftPost,
    rightPost,
    crossbar,
    plateL,
    plateR,
    backTopL,
    backTopR,
    backPostL,
    backPostR,
    backNet,
    topNet,
    sideNetL,
    sideNetR,
  );
  return goal;
}

export interface OverheadNameplateConfig {
  name: string;
  ovr: number;
  tier: 'low' | 'mid' | 'high' | 'legend';
  subtitle?: string;
  isControlled?: boolean;
  isOpponent?: boolean;
}

export interface FootballerKitOptions {
  playerName?: string;
  jerseyNumber?: number;
  maxAnisotropy?: number;
  skinHex?: number;
  bootHex?: number;
  disposables?: { dispose: () => void }[];
  overheadBadge?: OverheadNameplateConfig;
}

export function buildFootballerGroup(
  primaryColor: string,
  secondaryColor: string,
  shadowTex: THREE.Texture,
  isGoalkeeper: boolean,
  archetype?: DefenderArchetype,
  kitOpts?: FootballerKitOptions,
): PlayerAvatarMeshes {
  const group = new THREE.Group();

  const jerseyMat = new THREE.MeshStandardMaterial({
    color: primaryColor,
    roughness: 0.56,
    metalness: 0.08,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: secondaryColor,
    roughness: 0.52,
    metalness: 0.12,
  });
  const shortsMat = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    roughness: 0.65,
    metalness: 0.05,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: kitOpts?.skinHex ?? 0xd3956b,
    roughness: 0.58,
    metalness: 0.0,
  });
  const hairFadeMat = new THREE.MeshStandardMaterial({
    color: 0x2c221e,
    roughness: 0.88,
  });
  const hairTopMat = new THREE.MeshStandardMaterial({
    color: 0x1a1412,
    roughness: 0.9,
  });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.3,
  });
  const eyePupilMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.25,
  });
  const bootUpperMat = new THREE.MeshStandardMaterial({
    color: kitOpts?.bootHex ?? (archetype === 'tackler' ? 0xef4444 : 0x0ea5e9),
    roughness: 0.26,
    metalness: 0.32,
  });
  const bootSoleMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.35,
    metalness: 0.15,
  });
  const sockMat = new THREE.MeshStandardMaterial({
    color: secondaryColor,
    roughness: 0.65,
  });

  // Hips / pelvis root (athletic stance at y = 0.88)
  const hipsGroup = new THREE.Group();
  hipsGroup.position.set(0, 0.88, 0);

  const pelvis = new THREE.Mesh(
    new THREE.CylinderGeometry(0.195, 0.225, 0.24, 14),
    shortsMat,
  );
  pelvis.scale.set(1.06, 1, 0.82);
  pelvis.position.set(0, 0.01, 0);
  pelvis.castShadow = true;
  const waistband = new THREE.Mesh(
    new THREE.CylinderGeometry(0.198, 0.198, 0.045, 14),
    accentMat,
  );
  waistband.scale.set(1.06, 1, 0.82);
  waistband.position.set(0, 0.11, 0);
  hipsGroup.add(pelvis, waistband);

  // Articulated Athletic Legs: Muscular Quads -> Knee -> Tapered Calves/Striped Socks -> 3-Part Cleats
  const thighGeo = new THREE.CylinderGeometry(0.102, 0.078, 0.36, 12);
  const calfTopGeo = new THREE.CylinderGeometry(0.08, 0.068, 0.2, 12);
  const ankleGeo = new THREE.CylinderGeometry(0.064, 0.052, 0.2, 12);
  const sockCuffGeo = new THREE.CylinderGeometry(0.084, 0.082, 0.055, 12);
  const sockBandGeo = new THREE.CylinderGeometry(0.082, 0.078, 0.04, 12);

  const makeLeg = (side: -1 | 1) => {
    const hipPivot = new THREE.Group();
    hipPivot.position.set(side * 0.125, -0.02, 0);

    const thigh = new THREE.Mesh(thighGeo, skinMat);
    thigh.position.set(0, -0.18, 0);
    thigh.castShadow = true;

    const shortLeg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.116, 0.114, 0.18, 12),
      shortsMat,
    );
    shortLeg.position.set(0, -0.08, 0);

    // Signature vertical athletic stripe & hem trim on shorts
    const shortStripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.025, 0.18, 0.06),
      accentMat,
    );
    shortStripe.position.set(side * 0.112, -0.08, 0);
    const shortHem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.116, 0.117, 0.028, 12),
      accentMat,
    );
    shortHem.position.set(0, -0.162, 0);

    hipPivot.add(thigh, shortLeg, shortStripe, shortHem);

    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -0.36, 0);

    const kneeJoint = new THREE.Mesh(
      new THREE.SphereGeometry(0.074, 10, 8),
      skinMat,
    );

    const calfTop = new THREE.Mesh(calfTopGeo, sockMat);
    calfTop.position.set(0, -0.12, 0);
    calfTop.castShadow = true;

    const ankleSock = new THREE.Mesh(ankleGeo, sockMat);
    ankleSock.position.set(0, -0.3, 0);
    ankleSock.castShadow = true;

    const sockCuff = new THREE.Mesh(sockCuffGeo, shortsMat);
    sockCuff.position.set(0, -0.055, 0);
    const sockBand = new THREE.Mesh(sockBandGeo, jerseyMat);
    sockBand.position.set(0, -0.18, 0);

    // 3-Part Sculpted Cleat (Upper + Heel Counter + Studded Soleplate)
    const bootGroup = new THREE.Group();
    bootGroup.position.set(0, -0.43, -0.042);

    const bootUpper = new THREE.Mesh(
      new THREE.BoxGeometry(0.116, 0.078, 0.235),
      bootUpperMat,
    );
    const toeCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.056, 10, 8),
      bootUpperMat,
    );
    toeCap.scale.set(1.0, 0.68, 1.1);
    toeCap.position.set(0, -0.008, -0.105);

    const heelCounter = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.075, 0.07),
      bootSoleMat,
    );
    heelCounter.position.set(0, 0.004, 0.088);

    const solePlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.122, 0.022, 0.255),
      bootSoleMat,
    );
    solePlate.position.set(0, -0.045, -0.01);

    bootGroup.add(bootUpper, toeCap, heelCounter, solePlate);
    kneePivot.add(kneeJoint, calfTop, ankleSock, sockCuff, sockBand, bootGroup);
    hipPivot.add(kneePivot);
    hipsGroup.add(hipPivot);

    return { hipPivot, kneePivot };
  };

  const leftLegBuilt = makeLeg(-1);
  const rightLegBuilt = makeLeg(1);

  // Articulated V-Taper Athletic Torso with Front & Back Printed Kit
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.08, 0);

  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.258, 0.194, 0.52, 16),
    jerseyMat,
  );
  torso.scale.set(1.08, 1, 0.78);
  torso.position.set(0, 0.25, 0);
  torso.castShadow = true;

  // V-Neck collar + athletic shoulder yoke accent
  const shoulderYoke = new THREE.Mesh(
    new THREE.CylinderGeometry(0.262, 0.244, 0.11, 16),
    accentMat,
  );
  shoulderYoke.scale.set(1.08, 1, 0.79);
  shoulderYoke.position.set(0, 0.195, 0);

  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.105, 0.022, 8, 14),
    accentMat,
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.265, 0);

  // Side jersey stripes
  for (const side of [-1, 1]) {
    const sidePanel = new THREE.Mesh(
      new THREE.BoxGeometry(0.032, 0.48, 0.11),
      accentMat,
    );
    sidePanel.position.set(side * 0.238, 0.0, 0);
    torso.add(sidePanel);
  }

  // Front & Back crisp kit graphics (Crest + Number + Player Name)
  if (kitOpts?.jerseyNumber !== undefined) {
    const aniso = kitOpts.maxAnisotropy ?? 2;
    const pName = kitOpts.playerName || 'FC 27';
    const backTex = createJerseyTexture(
      primaryColor,
      secondaryColor,
      kitOpts.jerseyNumber,
      pName,
      aniso,
      'back',
    );
    const frontTex = createJerseyTexture(
      primaryColor,
      secondaryColor,
      kitOpts.jerseyNumber,
      pName,
      aniso,
      'front',
    );
    kitOpts.disposables?.push(backTex, frontTex);

    const backMat = new THREE.MeshStandardMaterial({
      map: backTex,
      roughness: 0.52,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const frontMat = new THREE.MeshStandardMaterial({
      map: frontTex,
      roughness: 0.52,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    kitOpts.disposables?.push(backMat, frontMat);

    const backGeo = new THREE.CylinderGeometry(
      0.264,
      0.201,
      0.44,
      14,
      1,
      true,
      -Math.PI * 0.32,
      Math.PI * 0.64,
    );
    const backPanel = new THREE.Mesh(backGeo, backMat);
    backPanel.position.set(0, 0.0, 0);

    const frontGeo = new THREE.CylinderGeometry(
      0.264,
      0.201,
      0.44,
      14,
      1,
      true,
      Math.PI - Math.PI * 0.32,
      Math.PI * 0.64,
    );
    const frontPanel = new THREE.Mesh(frontGeo, frontMat);
    frontPanel.position.set(0, 0.0, 0);
    kitOpts.disposables?.push(backGeo, frontGeo);
    torso.add(backPanel, frontPanel);
  }

  torso.add(shoulderYoke, collar);
  torsoPivot.add(torso);

  // Sculpted Athletic Head + Jawline + Ears + Curly-Fade Hairstyle (facing -Z)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.55, 0);

  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.082, 0.12, 10),
    skinMat,
  );
  neck.position.set(0, 0.045, 0);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.148, 16, 14), skinMat);
  head.scale.set(0.92, 1.07, 0.98);
  head.position.set(0, 0.175, 0);
  head.castShadow = true;

  // Sculpted jawline & nose bridge
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.095, 0.145), skinMat);
  jaw.position.set(0, -0.075, -0.032);
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.048, 0.042), skinMat);
  nose.position.set(0, -0.004, -0.142);

  // Ears
  const earGeo = new THREE.SphereGeometry(0.03, 8, 8);
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.scale.set(0.55, 1.25, 0.85);
    ear.position.set(side * 0.138, 0.0, 0.01);
    head.add(ear);
  }

  // Tapered mid-fade hair shell + curly textured crown (matching TEAMMATE 27 sheets)
  const hairFade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.142, 0.085, 14, 1, false),
    hairFadeMat,
  );
  hairFade.position.set(0, 0.065, 0.018);

  const hairCrown = new THREE.Group();
  hairCrown.position.set(0, 0.118, 0.01);
  const puffOffsets: [number, number, number, number][] = [
    [0, 0.015, 0, 0.088],
    [-0.065, 0.005, -0.045, 0.066],
    [0.065, 0.005, -0.045, 0.066],
    [-0.068, 0.002, 0.045, 0.068],
    [0.068, 0.002, 0.045, 0.068],
    [0, 0.018, -0.065, 0.064],
    [0, 0.012, 0.068, 0.068],
  ];
  const puffGeo = new THREE.SphereGeometry(1, 8, 8);
  for (const [px, py, pz, pr] of puffOffsets) {
    const puff = new THREE.Mesh(puffGeo, hairTopMat);
    puff.scale.set(pr, pr * 0.82, pr);
    puff.position.set(px, py, pz);
    hairCrown.add(puff);
  }

  // Sharp brows, eyes, mouth facing -Z
  const eyeGeo = new THREE.SphereGeometry(0.02, 8, 8);
  const pupilGeo = new THREE.SphereGeometry(0.011, 8, 8);
  const browGeo = new THREE.BoxGeometry(0.046, 0.013, 0.016);
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, eyeWhiteMat);
    eye.position.set(side * 0.052, 0.014, -0.132);
    const pupil = new THREE.Mesh(pupilGeo, eyePupilMat);
    pupil.position.set(side * 0.052, 0.014, -0.146);
    const brow = new THREE.Mesh(browGeo, hairTopMat);
    brow.rotation.z = side * -0.08;
    brow.position.set(side * 0.052, 0.046, -0.134);
    head.add(eye, pupil, brow);
  }
  const mouth = new THREE.Mesh(
    new THREE.BoxGeometry(0.048, 0.011, 0.014),
    new THREE.MeshStandardMaterial({ color: 0x883a2d, roughness: 0.65 }),
  );
  mouth.position.set(0, -0.058, -0.132);
  head.add(jaw, nose, hairFade, hairCrown, mouth);

  headGroup.add(neck, head);
  torsoPivot.add(headGroup);

  // Articulated Athletic Arms: Deltoid Sleeve w/ Trim -> Bicep -> Forearm -> Shaped Palm/Thumb Hand + Dumbbell
  const upperArmGeo = new THREE.CylinderGeometry(0.058, 0.048, 0.23, 10);
  const forearmGeo = new THREE.CylinderGeometry(0.048, 0.036, 0.22, 10);
  const sleeveGeo = new THREE.CylinderGeometry(0.072, 0.064, 0.16, 10);
  const cuffGeo = new THREE.CylinderGeometry(0.066, 0.066, 0.024, 10);
  const barMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.75, roughness: 0.25 });
  const plateMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.3 });

  const makeArm = (side: -1 | 1) => {
    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.set(side * (isGoalkeeper ? 0.32 : 0.305), 0.445, 0);
    shoulderPivot.rotation.z = side * (isGoalkeeper ? -0.35 : -0.1);

    const upperArm = new THREE.Mesh(
      upperArmGeo,
      isGoalkeeper ? jerseyMat : skinMat,
    );
    upperArm.position.set(0, -0.115, 0);
    const sleeve = new THREE.Mesh(sleeveGeo, jerseyMat);
    sleeve.position.set(0, -0.058, 0);
    const sleeveCuff = new THREE.Mesh(cuffGeo, accentMat);
    sleeveCuff.position.set(0, -0.132, 0);
    shoulderPivot.add(upperArm, sleeve, sleeveCuff);

    const elbowPivot = new THREE.Group();
    elbowPivot.position.set(0, -0.23, 0);

    const forearm = new THREE.Mesh(
      forearmGeo,
      isGoalkeeper ? jerseyMat : skinMat,
    );
    forearm.position.set(0, -0.11, 0);
    elbowPivot.add(forearm);

    if (isGoalkeeper) {
      const glove = new THREE.Mesh(
        new THREE.BoxGeometry(0.115, 0.13, 0.095),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 }),
      );
      glove.position.set(0, -0.23, -0.01);
      elbowPivot.add(glove);
    } else {
      // Sculpted anatomical hand (palm + fingers + thumb) instead of sphere!
      const handGroup = new THREE.Group();
      handGroup.position.set(0, -0.225, 0);
      const palm = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.068, 0.064), skinMat);
      const fingers = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.055, 0.054), skinMat);
      fingers.position.set(0, -0.055, -0.004);
      const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.042, 0.024), skinMat);
      thumb.position.set(-side * 0.012, -0.02, -0.038);
      thumb.rotation.x = -0.35;
      handGroup.add(palm, fingers, thumb);
      elbowPivot.add(handGroup);
    }

    const dumbbell = new THREE.Group();
    dumbbell.position.set(0, -0.24, -0.03);
    const dbBar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.24, 8), barMat);
    dbBar.rotation.z = Math.PI / 2;
    const dbPlateL = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.04, 10), plateMat);
    dbPlateL.rotation.z = Math.PI / 2;
    dbPlateL.position.x = -0.1;
    const dbPlateR = dbPlateL.clone();
    dbPlateR.position.x = 0.1;
    dumbbell.add(dbBar, dbPlateL, dbPlateR);
    dumbbell.visible = false;
    elbowPivot.add(dumbbell);

    shoulderPivot.add(elbowPivot);
    torsoPivot.add(shoulderPivot);

    return { shoulderPivot, elbowPivot, dumbbell };
  };

  const leftArmBuilt = makeArm(-1);
  const rightArmBuilt = makeArm(1);

  hipsGroup.add(torsoPivot);

  const ringGeo = new THREE.RingGeometry(0.55, 0.72, 24);
  const ringMat = new THREE.MeshBasicMaterial({
    color: archetype === 'tackler' ? 0xef4444 : 0x38bdf8,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0,
  });
  const telegraphRing = new THREE.Mesh(ringGeo, ringMat);
  telegraphRing.rotation.x = -Math.PI / 2;
  telegraphRing.position.y = 0.03;

  const contactShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.55, 16),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }),
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.015;

  group.add(contactShadow, telegraphRing, hipsGroup);

  if (kitOpts?.overheadBadge) {
    const badge = kitOpts.overheadBadge;
    const defaultSub =
      badge.tier === 'low'
        ? 'أوفر منخفض · أداء ضعيف'
        : badge.tier === 'legend'
          ? 'قوة أسطورية خارقة'
          : badge.tier === 'high'
            ? 'قوة خاصة عالية'
            : 'أداء متوازن';
    const plateTex = createOverheadNameplateTexture(
      badge.name,
      badge.ovr,
      badge.tier,
      badge.subtitle ?? defaultSub,
      kitOpts.maxAnisotropy ?? 4,
      {
        isControlled: badge.isControlled,
        isOpponent: badge.isOpponent,
      },
    );
    const plateMat = new THREE.SpriteMaterial({
      map: plateTex,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(plateMat);
    sprite.renderOrder = badge.isControlled ? 20 : badge.isOpponent ? 14 : 16;
    sprite.position.set(0, badge.isControlled ? 2.66 : 2.48, 0);
    if (badge.isControlled) {
      sprite.scale.set(2.85, 0.88, 1);
    } else if (badge.isOpponent) {
      sprite.scale.set(2.1, 0.64, 1);
    } else {
      sprite.scale.set(2.35, 0.72, 1);
    }
    group.add(sprite);
    kitOpts.disposables?.push(plateTex, plateMat);
  }

  return {
    group,
    hipsGroup,
    torsoPivot,
    torso,
    headGroup,
    leftLeg: leftLegBuilt.hipPivot,
    rightLeg: rightLegBuilt.hipPivot,
    leftKnee: leftLegBuilt.kneePivot,
    rightKnee: rightLegBuilt.kneePivot,
    leftArm: leftArmBuilt.shoulderPivot,
    rightArm: rightArmBuilt.shoulderPivot,
    leftElbow: leftArmBuilt.elbowPivot,
    rightElbow: rightArmBuilt.elbowPivot,
    leftDumbbell: leftArmBuilt.dumbbell,
    rightDumbbell: rightArmBuilt.dumbbell,
    telegraphRing,
    contactShadow,
  };
}

export type AvatarAnimMode =
  | 'idle'
  | 'walk'
  | 'run'
  | 'greet'
  | 'celebrate'
  | 'kick'
  | 'gym_dumbbells'
  | 'gym_squats'
  | 'gym_treadmill';

export function animateArticulatedAvatar(
  avatar: PlayerAvatarMeshes,
  opts: {
    mode: AvatarAnimMode;
    phase: number;
    elapsedSec: number;
    leanZ?: number;
  },
): void {
  const { mode, phase, elapsedSec, leanZ = 0 } = opts;

  avatar.leftDumbbell.visible = mode === 'gym_dumbbells';
  avatar.rightDumbbell.visible = mode === 'gym_dumbbells';

  if (mode === 'gym_dumbbells') {
    const curl = 0.5 + 0.5 * Math.sin(elapsedSec * 3.8);
    avatar.hipsGroup.position.y = 0.87 + Math.sin(elapsedSec * 3.8) * 0.015;
    avatar.torsoPivot.rotation.set(0.06, 0, 0);
    avatar.headGroup.rotation.set(-0.04, Math.sin(elapsedSec * 1.4) * 0.06, 0);
    avatar.leftLeg.rotation.set(0.08, 0, -0.05);
    avatar.rightLeg.rotation.set(-0.08, 0, 0.05);
    avatar.leftKnee.rotation.set(-0.18, 0, 0);
    avatar.rightKnee.rotation.set(-0.18, 0, 0);
    avatar.leftArm.rotation.set(0.18, 0, 0.1);
    avatar.rightArm.rotation.set(0.18, 0, -0.1);
    avatar.leftElbow.rotation.set(0.45 + curl * 1.45, 0, 0);
    avatar.rightElbow.rotation.set(0.45 + curl * 1.45, 0, 0);
    return;
  }

  if (mode === 'gym_squats') {
    const depth = 0.5 + 0.5 * Math.sin(elapsedSec * 2.8);
    avatar.hipsGroup.position.y = 0.88 - depth * 0.34;
    avatar.torsoPivot.rotation.set(0.12 + depth * 0.24, 0, 0);
    avatar.headGroup.rotation.set(-0.18 * depth, 0, 0);
    avatar.leftLeg.rotation.set(depth * 1.05, 0, -0.08);
    avatar.rightLeg.rotation.set(depth * 1.05, 0, 0.08);
    avatar.leftKnee.rotation.set(-depth * 1.65, 0, 0);
    avatar.rightKnee.rotation.set(-depth * 1.65, 0, 0);
    avatar.leftArm.rotation.set(0.55 + depth * 0.55, 0, 0.14);
    avatar.rightArm.rotation.set(0.55 + depth * 0.55, 0, -0.14);
    avatar.leftElbow.rotation.set(0.5, 0, 0);
    avatar.rightElbow.rotation.set(0.5, 0, 0);
    return;
  }

  if (mode === 'gym_treadmill') {
    const p = elapsedSec * 9.5;
    const s = Math.sin(p);
    avatar.hipsGroup.position.y = 0.88 + Math.abs(Math.cos(p)) * 0.055;
    avatar.torsoPivot.rotation.set(0.14, -s * 0.08, 0);
    avatar.headGroup.rotation.set(-0.08, 0, 0);
    avatar.leftLeg.rotation.set(s * 0.68, 0, 0);
    avatar.rightLeg.rotation.set(-s * 0.68, 0, 0);
    avatar.leftKnee.rotation.set(-Math.max(0.08, Math.cos(p) * 0.82), 0, 0);
    avatar.rightKnee.rotation.set(-Math.max(0.08, -Math.cos(p) * 0.82), 0, 0);
    avatar.leftArm.rotation.set(-s * 0.55, 0, 0.12);
    avatar.rightArm.rotation.set(s * 0.55, 0, -0.12);
    avatar.leftElbow.rotation.set(1.25, 0, 0);
    avatar.rightElbow.rotation.set(1.25, 0, 0);
    return;
  }

  if (mode === 'greet' || mode === 'celebrate') {
    const wave = Math.sin(elapsedSec * 9.5);
    avatar.hipsGroup.position.y = 0.88 + Math.abs(Math.sin(elapsedSec * 4.5)) * 0.03;
    avatar.torsoPivot.rotation.set(0.03, Math.sin(elapsedSec * 2.5) * 0.08, leanZ);
    avatar.headGroup.rotation.set(-0.05, Math.sin(elapsedSec * 3.0) * 0.08, 0);
    avatar.leftLeg.rotation.set(0.06, 0, -0.04);
    avatar.rightLeg.rotation.set(-0.06, 0, 0.04);
    avatar.leftKnee.rotation.set(-0.1, 0, 0);
    avatar.rightKnee.rotation.set(-0.1, 0, 0);
    avatar.rightArm.rotation.set(2.05, 0, -0.35 + wave * 0.25);
    avatar.rightElbow.rotation.set(0.65 + wave * 0.2, 0, 0);
    if (mode === 'celebrate') {
      avatar.leftArm.rotation.set(2.05, 0, 0.35 - wave * 0.25);
      avatar.leftElbow.rotation.set(0.65 - wave * 0.2, 0, 0);
    } else {
      avatar.leftArm.rotation.set(-0.06, 0, 0.1);
      avatar.leftElbow.rotation.set(0.25, 0, 0);
    }
    return;
  }

  if (mode === 'walk' || mode === 'run') {
    const isRun = mode === 'run';
    const legAmp = isRun ? 0.68 : 0.44;
    const armAmp = isRun ? 0.62 : 0.36;
    const s = Math.sin(phase);
    const c = Math.cos(phase);
    avatar.hipsGroup.position.y = 0.88 + Math.abs(c) * (isRun ? 0.055 : 0.025);
    avatar.torsoPivot.rotation.set(isRun ? 0.13 : 0.05, -s * 0.08, leanZ);
    avatar.headGroup.rotation.set(isRun ? -0.08 : -0.02, s * 0.04, 0);

    avatar.leftLeg.rotation.set(s * legAmp, 0, 0);
    avatar.rightLeg.rotation.set(-s * legAmp, 0, 0);
    avatar.leftKnee.rotation.set(-Math.max(0.06, c * (isRun ? 0.85 : 0.55)), 0, 0);
    avatar.rightKnee.rotation.set(-Math.max(0.06, -c * (isRun ? 0.85 : 0.55)), 0, 0);

    avatar.leftArm.rotation.set(-s * armAmp, 0, 0.1);
    avatar.rightArm.rotation.set(s * armAmp, 0, -0.1);
    avatar.leftElbow.rotation.set(isRun ? 1.15 : 0.45 + Math.max(0, -s) * 0.35, 0, 0);
    avatar.rightElbow.rotation.set(isRun ? 1.15 : 0.45 + Math.max(0, s) * 0.35, 0, 0);
    return;
  }

  // Idle breathing & subtle athletic stance
  const breath = Math.sin(elapsedSec * 2.2);
  avatar.hipsGroup.position.y = 0.88 + breath * 0.012;
  avatar.torsoPivot.rotation.set(0.02, Math.sin(elapsedSec * 0.9) * 0.04, leanZ);
  avatar.headGroup.rotation.set(breath * 0.02, Math.sin(elapsedSec * 0.7) * 0.09, 0);
  avatar.leftLeg.rotation.set(0.04, 0, -0.04);
  avatar.rightLeg.rotation.set(-0.04, 0, 0.04);
  avatar.leftKnee.rotation.set(-0.08, 0, 0);
  avatar.rightKnee.rotation.set(-0.08, 0, 0);
  avatar.leftArm.rotation.set(0.04 + breath * 0.03, 0, 0.09);
  avatar.rightArm.rotation.set(-0.04 + breath * 0.03, 0, -0.09);
  avatar.leftElbow.rotation.set(0.22, 0, 0);
  avatar.rightElbow.rotation.set(0.22, 0, 0);
}

export function buildFppBootRig(
  kitPrimary: string,
  kitSecondary: string,
  bootColor = '#FACC15',
): { rig: THREE.Group; kickFoot: THREE.Group } {
  const rig = new THREE.Group();
  const kickFoot = new THREE.Group();

  const sockMat = new THREE.MeshStandardMaterial({
    color: kitPrimary,
    roughness: 0.75,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: bootColor || kitSecondary,
    roughness: 0.25,
    metalness: 0.3,
  });
  const soleMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.4,
  });

  const shin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.055, 0.42, 10),
    sockMat,
  );
  shin.position.set(0, 0.16, 0.05);
  shin.rotation.x = -0.22;

  const bootBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.09, 0.27),
    bootMat,
  );
  bootBody.position.set(0, -0.05, -0.06);

  const sole = new THREE.Mesh(
    new THREE.BoxGeometry(0.115, 0.025, 0.28),
    soleMat,
  );
  sole.position.set(0, -0.1, -0.06);

  kickFoot.add(shin, bootBody, sole);
  kickFoot.position.set(0.28, -0.68, -0.56);
  rig.add(kickFoot);

  return { rig, kickFoot };
}

function createCloudCluster(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.0,
    transparent: true,
    opacity: 0.9,
  });
  const puffs: [number, number, number, number][] = [
    [0, 0, 0, 2.2],
    [-1.8, -0.35, 0.4, 1.65],
    [1.9, -0.25, -0.3, 1.75],
    [0.6, 0.55, 0.7, 1.5],
    [-0.9, 0.4, -0.6, 1.4],
  ];
  for (const [x, y, z, r] of puffs) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mat);
    m.position.set(x * scale, y * scale, z * scale);
    m.scale.set(1.25 * scale, 0.65 * scale, 1.05 * scale);
    g.add(m);
  }
  return g;
}

export function buildStageWorld(
  scene: THREE.Scene,
  stage: StageConfig,
  maxAnisotropy: number,
  opponentOverride?: OpponentFixture,
  playerOpts?: {
    playerName?: string;
    jerseyNumber?: number;
    overheadBadge?: OverheadNameplateConfig;
  },
  teammateOpts?: {
    playerName?: string;
    jerseyNumber?: number;
    overheadBadge?: OverheadNameplateConfig;
  },
  rosters?: MatchTeamRosters,
): WorldHandles {
  const root = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const cloudGroups: THREE.Group[] = [];
  const crowdBasePositions: { x: number; y: number; z: number }[] = [];
  let tunnelGroup: THREE.Group | null = null;
  let beachWaterMesh: THREE.Mesh | null = null;
  let crowdMesh: THREE.InstancedMesh | null = null;

  const env = stage.environment;
  const isGiant = Boolean(stage.isGiantTwoVTwo);
  const isElevenVsEleven = rosters ? rosters.isElevenVsEleven : !isGiant;
  const isLargePitch = isGiant || isElevenVsEleven;
  const bounds = getPitchBounds(isGiant, isElevenVsEleven);
  const isSkyGlass = env.surfaceType === 'sky_glass' || Boolean(stage.isSkyAerial);
  const isClubStadium = env.surfaceType === 'club_stadium';
  const isBiagiCage = env.surfaceType === 'biagi_cage';
  const isBeachSand = env.surfaceType === 'beach_sand' || Boolean(stage.isBeachStadium);

  scene.background = new THREE.Color(env.skyColor);
  scene.fog = new THREE.FogExp2(env.fogColor, env.fogDensity);

  const hemi = new THREE.HemisphereLight(
    env.hemiSky,
    env.hemiGround,
    isSkyGlass || isBeachSand ? 1.45 : 1.25,
  );
  root.add(hemi);

  const sun = new THREE.DirectionalLight(env.sunColor, env.sunIntensity * 1.15);
  sun.position.set(isLargePitch ? 28 : 16, isLargePitch ? 44 : 28, isLargePitch ? 24 : 14);
  sun.castShadow = true;
  sun.shadow.mapSize.width = 512;
  sun.shadow.mapSize.height = 512;
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = isLargePitch ? 120 : 75;
  sun.shadow.camera.left = isLargePitch ? -45 : -24;
  sun.shadow.camera.right = isLargePitch ? 45 : 24;
  sun.shadow.camera.top = isLargePitch ? 50 : 26;
  sun.shadow.camera.bottom = isLargePitch ? -50 : -26;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  root.add(sun);

  const rimLight = new THREE.DirectionalLight(env.accentColor, 0.9);
  rimLight.position.set(-14, 12, isLargePitch ? -48 : -26);
  root.add(rimLight);

  // Reusable Locker-Room Exit Tunnel Builder on West Touchline (-X side)
  const buildTunnelArch = (style: 'stadium' | 'biagi' | 'beach' | 'street') => {
    const tGroup = new THREE.Group();
    const tx = -bounds.halfWidth - (style === 'stadium' ? 2.4 : 1.8);
    tGroup.position.set(tx, 0, 0);

    const frameColor =
      style === 'beach'
        ? '#78350f'
        : style === 'biagi'
          ? '#334155'
          : '#0f172a';
    const trimColor =
      style === 'beach'
        ? '#0284c7'
        : style === 'biagi'
          ? '#10b981'
          : stage.kitPrimary;

    const frameMat = new THREE.MeshStandardMaterial({
      color: frameColor,
      roughness: style === 'beach' ? 0.85 : 0.45,
      metalness: style === 'beach' ? 0.08 : 0.4,
    });
    const glowMat = new THREE.MeshStandardMaterial({
      color: trimColor,
      emissive: trimColor,
      emissiveIntensity: 0.75,
      roughness: 0.3,
    });

    const archW = 3.2;
    const archH = 3.1;
    const corridorLen = style === 'stadium' ? 6.5 : 4.2;

    const pillarN = new THREE.Mesh(new THREE.BoxGeometry(corridorLen, archH, 0.42), frameMat);
    pillarN.position.set(-corridorLen / 2 + 0.4, archH / 2, -archW / 2);
    const pillarS = pillarN.clone();
    pillarS.position.z = archW / 2;

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(corridorLen, 0.38, archW + 0.84),
      frameMat,
    );
    roof.position.set(-corridorLen / 2 + 0.4, archH + 0.16, 0);

    const backVoid = new THREE.Mesh(
      new THREE.PlaneGeometry(archW, archH),
      new THREE.MeshBasicMaterial({ color: 0x050811 }),
    );
    backVoid.rotation.y = Math.PI / 2;
    backVoid.position.set(-corridorLen + 0.65, archH / 2, 0);

    const neonBar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, archW + 0.6), glowMat);
    neonBar.position.set(0.38, archH - 0.08, 0);

    const carpet = new THREE.Mesh(
      new THREE.BoxGeometry(corridorLen + 2.8, 0.025, 2.2),
      new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.78 }),
    );
    carpet.position.set(-corridorLen / 2 + 1.4, 0.015, 0);

    const tunSignTex = createStationSignTexture(
      style === 'beach' ? 'مدخل الشاطئ' : style === 'biagi' ? 'بوابة ملعب بياجي' : 'نفق غرفة الملابس',
      stage.clubNameEn,
      trimColor,
      maxAnisotropy,
    );
    disposables.push(tunSignTex);
    const tunSign = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.9, archW + 0.4),
      new THREE.MeshStandardMaterial({ map: tunSignTex, roughness: 0.35 }),
    );
    tunSign.position.set(0.42, archH + 0.65, 0);

    const tunLight = new THREE.PointLight(trimColor, 6, 12);
    tunLight.position.set(-1.2, 2.4, 0);

    tGroup.add(pillarN, pillarS, roof, backVoid, neonBar, carpet, tunSign, tunLight);
    root.add(tGroup);
    return tGroup;
  };

  if (isSkyGlass) {
    // Earth landscape far below (-52m) visible straight through the glass floor!
    const earthTex = createEarthBelowTexture(maxAnisotropy);
    disposables.push(earthTex);
    const earthPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(360, 360),
      new THREE.MeshBasicMaterial({ map: earthTex }),
    );
    earthPlane.rotation.x = -Math.PI / 2;
    earthPlane.position.y = -52;
    root.add(earthPlane);

    for (let i = 0; i < 12; i++) {
      const cluster = createCloudCluster(0.95 + (i % 4) * 0.35);
      const x = ((i % 4) - 1.5) * 14 + (Math.random() - 0.5) * 8;
      const y = -6 - (i % 4) * 4.2;
      const z = (Math.floor(i / 4) - 1.5) * 16 + (Math.random() - 0.5) * 8;
      cluster.position.set(x, y, z);
      root.add(cluster);
      cloudGroups.push(cluster);
    }

    const { map: pitchMap } = createPitchTexture(env, maxAnisotropy);
    disposables.push(pitchMap);
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      map: pitchMap,
      transparent: true,
      opacity: 0.44,
      roughness: 0.14,
      metalness: 0.22,
      side: THREE.DoubleSide,
    });
    const pitchMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(bounds.halfWidth * 2, bounds.halfLength * 2),
      glassMat,
    );
    pitchMesh.rotation.x = -Math.PI / 2;
    pitchMesh.position.y = 0;
    root.add(pitchMesh);

    const steelMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      roughness: 0.25,
      metalness: 0.75,
    });
    const railGlassMat = new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.28,
      roughness: 0.1,
    });
    const sideFrameL = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 0.3, bounds.halfLength * 2 + 0.8),
      steelMat,
    );
    sideFrameL.position.set(-bounds.halfWidth - 0.2, -0.1, 0);
    const sideFrameR = sideFrameL.clone();
    sideFrameR.position.x = bounds.halfWidth + 0.2;
    const endFrameN = new THREE.Mesh(
      new THREE.BoxGeometry(bounds.halfWidth * 2 + 0.8, 0.3, 0.4),
      steelMat,
    );
    endFrameN.position.set(0, -0.1, -bounds.halfLength - 0.2);
    const endFrameS = endFrameN.clone();
    endFrameS.position.z = bounds.halfLength + 0.2;
    root.add(sideFrameL, sideFrameR, endFrameN, endFrameS);

    const sideGlassL = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 1.25, bounds.halfLength * 2),
      railGlassMat,
    );
    sideGlassL.position.set(-bounds.halfWidth - 0.2, 0.65, 0);
    const sideGlassR = sideGlassL.clone();
    sideGlassR.position.x = bounds.halfWidth + 0.2;
    root.add(sideGlassL, sideGlassR);
    tunnelGroup = buildTunnelArch('stadium');
  } else if (isBeachSand) {
    // ------------------------------------------------------------------
    // BEACH STADIUM ("ملعب شاطئ FC 27") — Golden Sand + Animated Ocean!
    // ------------------------------------------------------------------
    const oceanGeo = new THREE.PlaneGeometry(360, 360);
    const oceanMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      roughness: 0.18,
      metalness: 0.18,
    });
    beachWaterMesh = new THREE.Mesh(oceanGeo, oceanMat);
    beachWaterMesh.rotation.x = -Math.PI / 2;
    beachWaterMesh.position.y = -0.34;
    root.add(beachWaterMesh);

    // Shoreline wave foam ring around the sandy island
    const foamRing = new THREE.Mesh(
      new THREE.BoxGeometry(bounds.halfWidth * 2 + 22, 0.08, bounds.halfLength * 2 + 22),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.72 }),
    );
    foamRing.position.y = -0.22;
    root.add(foamRing);

    // Raised golden sandy beach island
    const islandSand = new THREE.Mesh(
      new THREE.BoxGeometry(bounds.halfWidth * 2 + 18, 0.26, bounds.halfLength * 2 + 18),
      new THREE.MeshStandardMaterial({ color: 0xf3d08a, roughness: 0.94 }),
    );
    islandSand.position.y = -0.14;
    islandSand.receiveShadow = true;
    root.add(islandSand);

    // Playable beach sand pitch
    const { map: pitchMap, bumpMap: pitchBump } = createPitchTexture(env, maxAnisotropy);
    disposables.push(pitchMap, pitchBump);
    const pitchMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(bounds.halfWidth * 2, bounds.halfLength * 2),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: pitchMap,
        bumpMap: pitchBump,
        bumpScale: 0.05,
        roughness: 0.92,
        metalness: 0.02,
      }),
    );
    pitchMesh.rotation.x = -Math.PI / 2;
    pitchMesh.position.y = 0;
    pitchMesh.receiveShadow = true;
    root.add(pitchMesh);

    // Blue beach-soccer boundary ribbon tape
    const ribbonMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.55 });
    const sideRibbonL = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.06, bounds.halfLength * 2 + 0.3),
      ribbonMat,
    );
    sideRibbonL.position.set(-bounds.halfWidth - 0.08, 0.03, 0);
    const sideRibbonR = sideRibbonL.clone();
    sideRibbonR.position.x = bounds.halfWidth + 0.08;
    const endRibbonN = new THREE.Mesh(
      new THREE.BoxGeometry(bounds.halfWidth * 2 + 0.3, 0.06, 0.16),
      ribbonMat,
    );
    endRibbonN.position.set(0, 0.03, -bounds.halfLength - 0.08);
    const endRibbonS = endRibbonN.clone();
    endRibbonS.position.z = bounds.halfLength + 0.08;
    root.add(sideRibbonL, sideRibbonR, endRibbonN, endRibbonS);

    // Wooden boardwalk & surf shack along East touchline
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 });
    const boardwalk = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.14, bounds.halfLength * 2 + 12),
      woodMat,
    );
    boardwalk.position.set(bounds.halfWidth + 3.2, 0.05, 0);
    root.add(boardwalk);

    // Surf shack
    const shack = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 2.5, 5.2),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.82 }),
    );
    shack.position.set(bounds.halfWidth + 6.2, 1.25, -8);
    const shackRoof = new THREE.Mesh(
      new THREE.ConeGeometry(4.1, 1.35, 4),
      new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.8 }),
    );
    shackRoof.rotation.y = Math.PI / 4;
    shackRoof.position.set(bounds.halfWidth + 6.2, 3.15, -8);
    const beachSignTex = createBannerTexture(
      'FC 27 BEACH ARENA',
      'بطولة الشاطئ العالمية',
      '#0284c7',
      '#f59e0b',
      maxAnisotropy,
    );
    disposables.push(beachSignTex);
    const beachSign = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 1.1, 4.6),
      new THREE.MeshStandardMaterial({ map: beachSignTex, roughness: 0.45 }),
    );
    beachSign.position.set(bounds.halfWidth + 3.9, 2.4, -8);
    root.add(shack, shackRoof, beachSign);

    // Low wooden beach bleachers & spectator crowd on East touchline
    const bleacher = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 1.1, bounds.halfLength * 1.4),
      woodMat,
    );
    bleacher.position.set(bounds.halfWidth + 5.8, 0.55, 5);
    root.add(bleacher);

    const crowdGeo = new THREE.BoxGeometry(0.42, 0.72, 0.42);
    const crowdMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 });
    const beachCrowdCount = 36;
    crowdMesh = new THREE.InstancedMesh(crowdGeo, crowdMat, beachCrowdCount);
    const cDummy = new THREE.Object3D();
    const tmpColor = new THREE.Color();
    for (let i = 0; i < beachCrowdCount; i++) {
      const bx = bounds.halfWidth + 5.3 + (i % 2) * 0.9;
      const by = 1.48 + (i % 2) * 0.3;
      const bz = -bounds.halfLength * 0.65 + Math.floor(i / 2) * 1.5;
      crowdBasePositions.push({ x: bx, y: by, z: bz });
      cDummy.position.set(bx, by, bz);
      cDummy.updateMatrix();
      crowdMesh.setMatrixAt(i, cDummy.matrix);
      tmpColor.set(i % 3 === 0 ? '#38bdf8' : i % 3 === 1 ? '#f59e0b' : '#f43f5e');
      crowdMesh.setColorAt(i, tmpColor);
    }
    crowdMesh.instanceMatrix.needsUpdate = true;
    if (crowdMesh.instanceColor) crowdMesh.instanceColor.needsUpdate = true;
    root.add(crowdMesh);

    // Beach Umbrellas & Palm Trees
    const poleMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 });
    const umbColors = [0xef4444, 0x0ea5e9, 0xf59e0b, 0x10b981];
    for (let i = 0; i < 6; i++) {
      const ux = i % 2 === 0 ? -bounds.halfWidth - 4.8 : bounds.halfWidth + 5.4;
      const uz = -bounds.halfLength + 4 + i * 6.4;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.3, 8), poleMat);
      pole.position.set(ux, 1.15, uz);
      const canopy = new THREE.Mesh(
        new THREE.ConeGeometry(1.45, 0.48, 10),
        new THREE.MeshStandardMaterial({ color: umbColors[i % umbColors.length], roughness: 0.65 }),
      );
      canopy.position.set(ux, 2.35, uz);
      root.add(pole, canopy);
    }

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    const frondMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.78 });
    const palmSpots: [number, number][] = [
      [-bounds.halfWidth - 6.5, -bounds.halfLength - 4],
      [bounds.halfWidth + 7.2, -bounds.halfLength - 3],
      [-bounds.halfWidth - 6.8, bounds.halfLength + 4],
      [bounds.halfWidth + 7.2, bounds.halfLength + 4],
      [-bounds.halfWidth - 7.5, -6],
      [-bounds.halfWidth - 7.5, 8],
    ];
    for (const [px, pz] of palmSpots) {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 5.4, 8), trunkMat);
      trunk.position.set(px, 2.7, pz);
      root.add(trunk);
      for (let f = 0; f < 5; f++) {
        const frond = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.12, 0.48), frondMat);
        frond.position.set(px, 5.4, pz);
        frond.rotation.y = (f * Math.PI) / 2.5;
        frond.rotation.z = 0.22;
        root.add(frond);
      }
    }

    tunnelGroup = buildTunnelArch('beach');
  } else if (isBiagiCage) {
    // ------------------------------------------------------------------
    // BIAGI BOOKING CAGE ("ملعب بياجي") — Neighborhood 5v5 Chain-Link Arena
    // ------------------------------------------------------------------
    const outerGround = new THREE.Mesh(
      new THREE.PlaneGeometry(180, 180),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 }),
    );
    outerGround.rotation.x = -Math.PI / 2;
    outerGround.position.y = -0.02;
    outerGround.receiveShadow = true;
    root.add(outerGround);

    // Sidewalk apron around the cage
    const sidewalkApron = new THREE.Mesh(
      new THREE.BoxGeometry(bounds.halfWidth * 2 + 12, 0.05, bounds.halfLength * 2 + 12),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 }),
    );
    sidewalkApron.position.y = -0.01;
    root.add(sidewalkApron);

    const { map: pitchMap, bumpMap: pitchBump } = createPitchTexture(env, maxAnisotropy);
    disposables.push(pitchMap, pitchBump);
    const pitchMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(bounds.halfWidth * 2, bounds.halfLength * 2),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: pitchMap,
        bumpMap: pitchBump,
        bumpScale: 0.03,
        roughness: 0.8,
      }),
    );
    pitchMesh.rotation.x = -Math.PI / 2;
    pitchMesh.receiveShadow = true;
    root.add(pitchMesh);

    // Cushioned 1.05m rebound walls (with gap on West side for tunnel gate!)
    const boardMat = new THREE.MeshStandardMaterial({
      color: env.wallColor || '#065f46',
      roughness: 0.68,
    });
    const gateGap = 3.4;
    const westSegmentLen = (bounds.halfLength * 2 - gateGap) / 2;
    const westBoardN = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 1.05, westSegmentLen),
      boardMat,
    );
    westBoardN.position.set(
      -bounds.halfWidth - 0.22,
      0.52,
      -bounds.halfLength + westSegmentLen / 2,
    );
    const westBoardS = westBoardN.clone();
    westBoardS.position.z = bounds.halfLength - westSegmentLen / 2;

    const eastBoard = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 1.05, bounds.halfLength * 2 + 0.9),
      boardMat,
    );
    eastBoard.position.set(bounds.halfWidth + 0.22, 0.52, 0);

    const endBoardGeo = new THREE.BoxGeometry(bounds.halfWidth * 2 + 0.9, 1.05, 0.45);
    const northBoard = new THREE.Mesh(endBoardGeo, boardMat);
    northBoard.position.set(0, 0.52, -bounds.halfLength - 0.22);
    const southBoard = new THREE.Mesh(endBoardGeo, boardMat);
    southBoard.position.set(0, 0.52, bounds.halfLength + 0.22);
    root.add(westBoardN, westBoardS, eastBoard, northBoard, southBoard);

    // 4.2m Tall Wire Chain-Link Cage Fence on all 4 sides
    const cageMeshMat = new THREE.MeshBasicMaterial({
      color: 0x94a3b8,
      wireframe: true,
      transparent: true,
      opacity: 0.34,
    });
    const cageH = 3.4;
    const eastCage = new THREE.Mesh(
      new THREE.PlaneGeometry(bounds.halfLength * 2, cageH, 24, 6),
      cageMeshMat,
    );
    eastCage.rotation.y = Math.PI / 2;
    eastCage.position.set(bounds.halfWidth + 0.24, 1.05 + cageH / 2, 0);

    const westCageN = new THREE.Mesh(
      new THREE.PlaneGeometry(westSegmentLen, cageH, 10, 6),
      cageMeshMat,
    );
    westCageN.rotation.y = Math.PI / 2;
    westCageN.position.set(
      -bounds.halfWidth - 0.24,
      1.05 + cageH / 2,
      -bounds.halfLength + westSegmentLen / 2,
    );
    const westCageS = westCageN.clone();
    westCageS.position.z = bounds.halfLength - westSegmentLen / 2;

    const northCage = new THREE.Mesh(
      new THREE.PlaneGeometry(bounds.halfWidth * 2, cageH, 18, 6),
      cageMeshMat,
    );
    northCage.position.set(0, 1.05 + cageH / 2, -bounds.halfLength - 0.24);
    const southCage = northCage.clone();
    southCage.position.z = bounds.halfLength + 0.24;
    root.add(eastCage, westCageN, westCageS, northCage, southCage);

    // Steel Cage Posts + Top Perimeter Rail
    const steelPostMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.38,
      metalness: 0.78,
    });
    const postCoords: [number, number][] = [];
    for (let z = -bounds.halfLength; z <= bounds.halfLength; z += 4.2) {
      if (Math.abs(z) > 1.8) postCoords.push([-bounds.halfWidth - 0.25, z]);
      postCoords.push([bounds.halfWidth + 0.25, z]);
    }
    for (let x = -bounds.halfWidth; x <= bounds.halfWidth; x += 4.2) {
      postCoords.push([x, -bounds.halfLength - 0.25]);
      postCoords.push([x, bounds.halfLength + 0.25]);
    }
    const postInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.065, 0.075, 4.45, 8),
      steelPostMat,
      postCoords.length,
    );
    const pDummy = new THREE.Object3D();
    postCoords.forEach(([px, pz], idx) => {
      pDummy.position.set(px, 2.22, pz);
      pDummy.updateMatrix();
      postInst.setMatrixAt(idx, pDummy.matrix);
    });
    postInst.computeBoundingSphere();
    root.add(postInst);

    // Banners ("ملعب بياجي الخماسي")
    const bannerTex = createBannerTexture(
      'BIAGI CAGE 5v5',
      'حجز ملعب بياجي · دوري الأصدقاء',
      '#10b981',
      '#f59e0b',
      maxAnisotropy,
    );
    disposables.push(bannerTex);
    const bannerMat = new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.45 });
    for (const bz of [-bounds.halfLength - 0.6, bounds.halfLength + 0.6]) {
      const bPanel = new THREE.Mesh(new THREE.BoxGeometry(10.5, 1.15, 0.14), bannerMat);
      bPanel.position.set(0, 0.85, bz);
      root.add(bPanel);
    }

    // Outside Neighborhood Spectators watching behind the cage
    const crowdGeo = new THREE.BoxGeometry(0.42, 0.74, 0.42);
    const crowdMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 });
    const biagiSpectators = 28;
    crowdMesh = new THREE.InstancedMesh(crowdGeo, crowdMat, biagiSpectators);
    const cDummy = new THREE.Object3D();
    const tmpColor = new THREE.Color();
    for (let i = 0; i < biagiSpectators; i++) {
      const bx = bounds.halfWidth + 2.2 + (i % 2) * 0.9;
      const by = 0.85;
      const bz = -bounds.halfLength * 0.7 + Math.floor(i / 2) * 1.95;
      crowdBasePositions.push({ x: bx, y: by, z: bz });
      cDummy.position.set(bx, by, bz);
      cDummy.updateMatrix();
      crowdMesh.setMatrixAt(i, cDummy.matrix);
      tmpColor.set(i % 3 === 0 ? '#10b981' : i % 3 === 1 ? '#f59e0b' : '#cbd5e1');
      crowdMesh.setColorAt(i, tmpColor);
    }
    crowdMesh.instanceMatrix.needsUpdate = true;
    if (crowdMesh.instanceColor) crowdMesh.instanceColor.needsUpdate = true;
    root.add(crowdMesh);

    // 4 Compact Street Floodlights
    const lampMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfef3c7,
      emissiveIntensity: 2.1,
    });
    for (const [lx, lz] of [
      [-bounds.halfWidth - 1.2, -bounds.halfLength - 1.2],
      [bounds.halfWidth + 1.2, -bounds.halfLength - 1.2],
      [-bounds.halfWidth - 1.2, bounds.halfLength + 1.2],
      [bounds.halfWidth + 1.2, bounds.halfLength + 1.2],
    ]) {
      const mast = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.2, 8.5, 8),
        steelPostMat,
      );
      mast.position.set(lx, 4.25, lz);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.55, 0.35), lampMat);
      lamp.position.set(lx, 8.6, lz);
      lamp.lookAt(0, 1, 0);
      root.add(mast, lamp);
    }

    // Neighborhood brick apartments & café backdrop
    const brickTex = createBuildingFacadeTexture('#7c2d12', '#fde68a', maxAnisotropy);
    const urbanTex = createBuildingFacadeTexture('#1e293b', '#38bdf8', maxAnisotropy);
    disposables.push(brickTex, urbanTex);
    const bldSpots: [number, number, number, number, THREE.CanvasTexture][] = [
      [-bounds.halfWidth - 14, -10, 9, 12, brickTex],
      [-bounds.halfWidth - 14, 10, 9, 10, urbanTex],
      [bounds.halfWidth + 13, -12, 10, 13, urbanTex],
      [bounds.halfWidth + 13, 12, 10, 11, brickTex],
      [-8, -bounds.halfLength - 14, 12, 11, brickTex],
      [10, -bounds.halfLength - 14, 11, 13, urbanTex],
      [-10, bounds.halfLength + 14, 11, 12, urbanTex],
      [10, bounds.halfLength + 14, 11, 10, brickTex],
    ];
    for (const [bx, bz, bw, bh, tex] of bldSpots) {
      const bMesh = new THREE.Mesh(
        new THREE.BoxGeometry(bw, bh, bw),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78 }),
      );
      bMesh.position.set(bx, bh / 2, bz);
      root.add(bMesh);
    }

    tunnelGroup = buildTunnelArch('biagi');
  } else if (isClubStadium) {
    // ------------------------------------------------------------------
    // FULL 3D CLUB STADIUM ("ملعب نادي حقيقي وجماهير")
    // ------------------------------------------------------------------
    const outerApron = new THREE.Mesh(
      new THREE.PlaneGeometry(isGiant ? 280 : 200, isGiant ? 280 : 200),
      new THREE.MeshStandardMaterial({ color: 0x0f291a, roughness: 0.92 }),
    );
    outerApron.rotation.x = -Math.PI / 2;
    outerApron.position.y = -0.02;
    outerApron.receiveShadow = true;
    root.add(outerApron);

    // Playable Grass Pitch
    const { map: pitchMap, bumpMap: pitchBump } = createPitchTexture(env, maxAnisotropy);
    disposables.push(pitchMap, pitchBump);
    const pitchMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(bounds.halfWidth * 2, bounds.halfLength * 2),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: pitchMap,
        bumpMap: pitchBump,
        bumpScale: 0.03,
        roughness: 0.82,
      }),
    );
    pitchMesh.rotation.x = -Math.PI / 2;
    pitchMesh.receiveShadow = true;
    root.add(pitchMesh);

    // LED Perimeter Ad Boards around all 4 sides (with gap on West for Tunnel Exit!)
    const bannerTex = createBannerTexture(
      stage.clubNameEn,
      stage.leagueNameAr,
      stage.kitPrimary,
      stage.kitSecondary,
      maxAnisotropy,
    );
    disposables.push(bannerTex);
    const bannerMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: bannerTex,
      emissive: stage.kitPrimary,
      emissiveIntensity: 0.16,
      roughness: 0.4,
    });
    for (const bz of [-bounds.halfLength - 1.3, bounds.halfLength + 1.3]) {
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(bounds.halfWidth * 2 + 2.2, 1.05, 0.22),
        bannerMat,
      );
      board.position.set(0, 0.52, bz);
      root.add(board);
    }
    const eastLed = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 1.05, bounds.halfLength * 2 + 2.2),
      bannerMat,
    );
    eastLed.position.set(bounds.halfWidth + 1.3, 0.52, 0);
    root.add(eastLed);

    const westLedHalf = bounds.halfLength - 2.2;
    const westLedN = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 1.05, westLedHalf),
      bannerMat,
    );
    westLedN.position.set(-bounds.halfWidth - 1.3, 0.52, -bounds.halfLength + westLedHalf / 2);
    const westLedS = westLedN.clone();
    westLedS.position.z = bounds.halfLength - westLedHalf / 2;
    root.add(westLedN, westLedS);

    // 4-Sided Multi-Tiered Club Stadium Bowl Stands
    const standMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72 });
    const tierTrimMat = new THREE.MeshStandardMaterial({
      color: stage.kitPrimary,
      emissive: stage.kitPrimary,
      emissiveIntensity: 0.2,
      roughness: 0.4,
    });
    const tiers = isGiant
      ? [
          { dist: 4.5, h: 2.6, d: 4.2 },
          { dist: 8.7, h: 5.4, d: 4.2 },
          { dist: 12.9, h: 8.6, d: 4.4 },
        ]
      : [
          { dist: 4.0, h: 2.2, d: 3.6 },
          { dist: 7.6, h: 4.6, d: 3.6 },
          { dist: 11.2, h: 7.4, d: 3.8 },
        ];

    for (const side of [-1, 1]) {
      const standLen = bounds.halfLength * 2 + 10;
      const tunnelHalfGap = 2.2;
      for (let ti = 0; ti < tiers.length; ti++) {
        const tier = tiers[ti];
        if (side === -1 && ti < 2) {
          const segLen = standLen / 2 - tunnelHalfGap;
          const segN = new THREE.Mesh(
            new THREE.BoxGeometry(tier.d, tier.h, segLen),
            standMat,
          );
          segN.position.set(
            side * (bounds.halfWidth + tier.dist),
            tier.h / 2,
            -(tunnelHalfGap + segLen / 2),
          );
          const segS = segN.clone();
          segS.position.z = tunnelHalfGap + segLen / 2;
          root.add(segN, segS);
        } else {
          const sStand = new THREE.Mesh(
            new THREE.BoxGeometry(tier.d, tier.h, standLen),
            standMat,
          );
          sStand.position.set(side * (bounds.halfWidth + tier.dist), tier.h / 2, 0);
          root.add(sStand);
        }

        const eStand = new THREE.Mesh(
          new THREE.BoxGeometry(bounds.halfWidth * 2 + 12, tier.h, tier.d),
          standMat,
        );
        eStand.position.set(0, tier.h / 2, side * (bounds.halfLength + tier.dist));
        root.add(eStand);
      }
    }

    // Stadium Upper Roof Crown + Illuminated Club Accent Ring
    const roofH = isGiant ? 12.5 : 10.6;
    const roofMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.32,
      metalness: 0.5,
    });
    const roofSpanX = bounds.halfWidth * 2 + 28;
    const roofSpanZ = bounds.halfLength * 2 + 28;
    const roofE = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.7, roofSpanZ), roofMat);
    roofE.position.set(bounds.halfWidth + 10.5, roofH, 0);
    const roofW = roofE.clone();
    roofW.position.x = -bounds.halfWidth - 10.5;
    const roofN = new THREE.Mesh(new THREE.BoxGeometry(roofSpanX, 0.7, 6.5), roofMat);
    roofN.position.set(0, roofH, -bounds.halfLength - 10.5);
    const roofS = roofN.clone();
    roofS.position.z = bounds.halfLength + 10.5;
    root.add(roofE, roofW, roofN, roofS);

    const haloN = new THREE.Mesh(
      new THREE.BoxGeometry(bounds.halfWidth * 2 + 16, 0.32, 0.32),
      tierTrimMat,
    );
    haloN.position.set(0, roofH - 0.5, -bounds.halfLength - 7.4);
    const haloS = haloN.clone();
    haloS.position.z = bounds.halfLength + 7.4;
    const haloE = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.32, bounds.halfLength * 2 + 16),
      tierTrimMat,
    );
    haloE.position.set(bounds.halfWidth + 7.4, roofH - 0.5, 0);
    const haloW = haloE.clone();
    haloW.position.x = -bounds.halfWidth - 7.4;
    root.add(haloN, haloS, haloE, haloW);

    // High-Density Animated Spectator Crowd on ALL 4 Stadium Stands
    const crowdGeo = new THREE.BoxGeometry(0.46, 0.78, 0.46);
    const crowdMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65 });
    const sideSpots: { x: number; y: number; z: number; c: string }[] = [];

    for (let t = 0; t < tiers.length; t++) {
      const tier = tiers[t];
      const yPos = tier.h + 0.38;
      // East & West stands
      for (let z = -bounds.halfLength; z <= bounds.halfLength; z += 1.65) {
        sideSpots.push({
          x: bounds.halfWidth + tier.dist,
          y: yPos,
          z,
          c: Math.abs(z) < 6 ? stage.kitPrimary : stage.kitSecondary,
        });
        if (t > 0 || Math.abs(z) > 3.2) {
          sideSpots.push({
            x: -bounds.halfWidth - tier.dist,
            y: yPos,
            z,
            c: stage.kitPrimary,
          });
        }
      }
      // North (Home Ultra End) & South (Away Ultra End) stands
      for (let x = -bounds.halfWidth + 1; x <= bounds.halfWidth - 1; x += 1.65) {
        sideSpots.push({
          x,
          y: yPos,
          z: -bounds.halfLength - tier.dist,
          c: opponentOverride?.kitPrimary ?? stage.opponentKitPrimary,
        });
        sideSpots.push({
          x,
          y: yPos,
          z: bounds.halfLength + tier.dist,
          c: stage.kitPrimary,
        });
      }
    }

    crowdMesh = new THREE.InstancedMesh(crowdGeo, crowdMat, sideSpots.length);
    const cDummy = new THREE.Object3D();
    const tmpColor = new THREE.Color();
    sideSpots.forEach((sp, idx) => {
      crowdBasePositions.push({ x: sp.x, y: sp.y, z: sp.z });
      cDummy.position.set(sp.x, sp.y, sp.z);
      cDummy.updateMatrix();
      crowdMesh!.setMatrixAt(idx, cDummy.matrix);
      tmpColor.set(idx % 4 === 0 ? '#f8fafc' : sp.c);
      crowdMesh!.setColorAt(idx, tmpColor);
    });
    crowdMesh.instanceMatrix.needsUpdate = true;
    if (crowdMesh.instanceColor) crowdMesh.instanceColor.needsUpdate = true;
    root.add(crowdMesh);

    // 4 Corner Flags & 4 Towering Stadium Floodlights
    const flagPoleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
    const flagClothMat = new THREE.MeshStandardMaterial({
      color: stage.kitPrimary,
      emissive: stage.kitPrimary,
      emissiveIntensity: 0.25,
      side: THREE.DoubleSide,
    });
    for (const [cx, cz] of [
      [-bounds.halfWidth + 0.5, -bounds.halfLength + 0.5],
      [bounds.halfWidth - 0.5, -bounds.halfLength + 0.5],
      [-bounds.halfWidth + 0.5, bounds.halfLength - 0.5],
      [bounds.halfWidth - 0.5, bounds.halfLength - 0.5],
    ]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.45, 6), flagPoleMat);
      pole.position.set(cx, 0.72, cz);
      const pennant = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.34), flagClothMat);
      pennant.position.set(cx + (cx < 0 ? 0.25 : -0.25), 1.28, cz);
      root.add(pole, pennant);
    }

    const poleMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4, metalness: 0.8 });
    const lampMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: env.sunColor,
      emissiveIntensity: 2.3,
    });
    const mastH = isGiant ? 21 : 15;
    for (const [tx, tz] of [
      [-bounds.halfWidth - 11, -bounds.halfLength - 11],
      [bounds.halfWidth + 11, -bounds.halfLength - 11],
      [-bounds.halfWidth - 11, bounds.halfLength + 11],
      [bounds.halfWidth + 11, bounds.halfLength + 11],
    ]) {
      const tower = new THREE.Group();
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.38, mastH, 8), poleMat);
      mast.position.y = mastH / 2;
      const headFrame = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.2, 0.5), poleMat);
      headFrame.position.y = mastH;
      const lampPanel = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.9, 0.55), lampMat);
      lampPanel.position.y = mastH;
      tower.add(mast, headFrame, lampPanel);
      tower.position.set(tx, 0, tz);
      tower.lookAt(0, mastH * 0.5, 0);
      root.add(tower);
    }

    tunnelGroup = buildTunnelArch('stadium');
  } else {
    // Fallback Street / Urban Arena
    const outerGroundMat = new THREE.MeshStandardMaterial({
      color: env.surfaceType === 'camp_turf' ? 0x0f291a : 0x181c24,
      roughness: 0.92,
      metalness: 0.05,
    });
    const outerGround = new THREE.Mesh(
      new THREE.PlaneGeometry(isGiant ? 280 : 180, isGiant ? 280 : 180),
      outerGroundMat,
    );
    outerGround.rotation.x = -Math.PI / 2;
    outerGround.position.y = -0.02;
    outerGround.receiveShadow = true;
    root.add(outerGround);

    const { map: pitchMap, bumpMap: pitchBump } = createPitchTexture(env, maxAnisotropy);
    disposables.push(pitchMap, pitchBump);
    const pitchMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: pitchMap,
      bumpMap: pitchBump,
      bumpScale: 0.03,
      roughness: env.surfaceType === 'wet_concrete' ? 0.35 : 0.82,
      metalness: env.surfaceType === 'wet_concrete' ? 0.2 : 0.04,
    });
    const pitchMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(bounds.halfWidth * 2, bounds.halfLength * 2),
      pitchMat,
    );
    pitchMesh.rotation.x = -Math.PI / 2;
    pitchMesh.receiveShadow = true;
    root.add(pitchMesh);

    const curbMat = new THREE.MeshStandardMaterial({
      color: env.wallColor,
      roughness: 0.78,
      metalness: 0.12,
    });
    const sideCurbGeo = new THREE.BoxGeometry(0.5, 0.55, bounds.halfLength * 2 + 1.0);
    const curbR = new THREE.Mesh(sideCurbGeo, curbMat);
    curbR.position.set(bounds.halfWidth + 0.25, 0.27, 0);
    const westCurbHalf = bounds.halfLength - 2.0;
    const curbLN = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.55, westCurbHalf), curbMat);
    curbLN.position.set(-bounds.halfWidth - 0.25, 0.27, -bounds.halfLength + westCurbHalf / 2);
    const curbLS = curbLN.clone();
    curbLS.position.z = bounds.halfLength - westCurbHalf / 2;
    const endCurbGeo = new THREE.BoxGeometry(bounds.halfWidth * 2 + 1.0, 0.55, 0.5);
    const curbBack = new THREE.Mesh(endCurbGeo, curbMat);
    curbBack.position.set(0, 0.27, bounds.halfLength + 0.25);
    const curbGoalEnd = new THREE.Mesh(endCurbGeo, curbMat);
    curbGoalEnd.position.set(0, 0.27, -bounds.halfLength - 0.25);
    root.add(curbLN, curbLS, curbR, curbBack, curbGoalEnd);

    const standMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75 });
    const tierOffset = [
      { dist: 3.2, h: 1.6, w: 3.2 },
      { dist: 6.4, h: 3.4, w: 3.2 },
    ];
    for (const side of [-1, 1]) {
      const standLen = bounds.halfLength * 2 + 4;
      const tunnelHalfGap = 2.2;
      for (const tier of tierOffset) {
        if (side === -1) {
          const segLen = standLen / 2 - tunnelHalfGap;
          const standN = new THREE.Mesh(new THREE.BoxGeometry(tier.w, tier.h, segLen), standMat);
          standN.position.set(
            side * (bounds.halfWidth + tier.dist),
            tier.h / 2,
            -(tunnelHalfGap + segLen / 2),
          );
          const standS = standN.clone();
          standS.position.z = tunnelHalfGap + segLen / 2;
          root.add(standN, standS);
        } else {
          const stand = new THREE.Mesh(
            new THREE.BoxGeometry(tier.w, tier.h, standLen),
            standMat,
          );
          stand.position.set(side * (bounds.halfWidth + tier.dist), tier.h / 2, 0);
          root.add(stand);
        }
      }
    }
    const crowdGeo = new THREE.BoxGeometry(0.45, 0.75, 0.45);
    const crowdMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 });
    const crowdCount = 72;
    crowdMesh = new THREE.InstancedMesh(crowdGeo, crowdMat, crowdCount);
    const cDummy = new THREE.Object3D();
    const tmpColor = new THREE.Color();
    const stridePerRow = (bounds.halfLength * 2 - 4) / Math.max(1, crowdCount / 4);
    for (let i = 0; i < crowdCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const tier = Math.floor(i / 2) % 2;
      const rowPos = -bounds.halfLength + 2 + Math.floor(i / 4) * stridePerRow;
      const cx = side * (bounds.halfWidth + 3.2 + tier * 3.1);
      const cy = tier === 0 ? 1.98 : 3.78;
      crowdBasePositions.push({ x: cx, y: cy, z: rowPos });
      cDummy.position.set(cx, cy, rowPos);
      cDummy.updateMatrix();
      crowdMesh.setMatrixAt(i, cDummy.matrix);
      tmpColor.set(
        i % 3 === 0 ? stage.kitPrimary : i % 3 === 1 ? stage.kitSecondary : '#94a3b8',
      );
      crowdMesh.setColorAt(i, tmpColor);
    }
    crowdMesh.instanceMatrix.needsUpdate = true;
    if (crowdMesh.instanceColor) crowdMesh.instanceColor.needsUpdate = true;
    root.add(crowdMesh);

    const bannerTex = createBannerTexture(
      stage.clubNameEn,
      stage.leagueNameAr,
      stage.kitPrimary,
      stage.kitSecondary,
      maxAnisotropy,
    );
    disposables.push(bannerTex);
    const bannerMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: bannerTex, roughness: 0.45 });
    for (const bz of [-bounds.halfLength - 0.75, bounds.halfLength + 0.75]) {
      const bL = new THREE.Mesh(new THREE.BoxGeometry(8.5, 1.45, 0.16), bannerMat);
      bL.position.set(-8.2, 0.95, bz);
      const bR = new THREE.Mesh(new THREE.BoxGeometry(8.5, 1.45, 0.16), bannerMat);
      bR.position.set(8.2, 0.95, bz);
      root.add(bL, bR);
    }

    const facadeTex = createBuildingFacadeTexture('#172033', '#bae6fd', maxAnisotropy);
    disposables.push(facadeTex);
    const buildingMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: facadeTex, roughness: 0.82 });
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2;
      const dist = 36 + (i % 3) * 7;
      const bh = 9 + (i % 4) * 3.5;
      const bw = 6.5 + (i % 3) * 2.5;
      const body = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bw), buildingMat);
      body.position.set(Math.cos(angle) * dist, bh / 2, Math.sin(angle) * dist);
      body.lookAt(0, bh / 2, 0);
      root.add(body);
    }

    tunnelGroup = buildTunnelArch('street');
  }

  // BOTH GOALS! Opponent goal at -Z, Our goal at +Z
  const attackGoalGroup = buildGoalGroup(
    bounds.goalZAttack,
    -1,
    bounds.goalHalfWidth,
    bounds.goalHeight,
  );
  const defendGoalGroup = buildGoalGroup(
    bounds.goalZDefend,
    1,
    bounds.goalHalfWidth,
    bounds.goalHeight,
  );
  root.add(attackGoalGroup, defendGoalGroup);

  const shadowTex = createContactShadowTexture();
  disposables.push(shadowTex);

  // Soccer Ball
  const ballTex = createSoccerBallTexture(env.accentColor, maxAnisotropy);
  disposables.push(ballTex);
  const ballGroup = new THREE.Group();
  const ballMesh = new THREE.Mesh(
    new THREE.SphereGeometry(BALL_RADIUS, 20, 20),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: ballTex,
      roughness: 0.38,
      metalness: 0.08,
    }),
  );
  ballMesh.castShadow = true;
  const ballShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.32, 16),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }),
  );
  ballShadow.rotation.x = -Math.PI / 2;
  ballShadow.position.y = 0.015;
  ballGroup.add(ballMesh, ballShadow);
  root.add(ballGroup);

  // Dynamic Ball-Carrier Indicator
  const carrierGroup = new THREE.Group();
  const carrierRing = new THREE.Mesh(
    new THREE.RingGeometry(0.64, 0.88, 28),
    new THREE.MeshBasicMaterial({
      color: 0x22c55e,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    }),
  );
  carrierRing.rotation.x = -Math.PI / 2;
  carrierRing.position.y = 0.04;

  const carrierArrow = new THREE.Mesh(
    new THREE.ConeGeometry(0.24, 0.44, 4),
    new THREE.MeshBasicMaterial({
      color: 0x22c55e,
      transparent: true,
      opacity: 0.95,
    }),
  );
  carrierArrow.rotation.x = Math.PI;
  carrierArrow.position.y = 2.38;

  carrierGroup.add(carrierRing, carrierArrow);
  root.add(carrierGroup);
  const carrierIndicator: BallCarrierIndicator = {
    group: carrierGroup,
    turfRing: carrierRing,
    beaconArrow: carrierArrow,
  };

  // User Player Avatar (with full kitOpts + crisp overhead nameplate)
  const playerAvatarMeshes = buildFootballerGroup(
    stage.kitPrimary,
    stage.kitSecondary,
    shadowTex,
    false,
    undefined,
    {
      playerName: rosters?.userPlayer.nameAr ?? playerOpts?.playerName ?? 'STRIKER',
      jerseyNumber: rosters?.userPlayer.jerseyNumber ?? playerOpts?.jerseyNumber ?? 10,
      maxAnisotropy,
      skinHex: rosters?.userPlayer.skinHex ?? 0xd3956b,
      bootHex: rosters?.userPlayer.bootHex ?? 0x0ea5e9,
      disposables,
      overheadBadge:
        playerOpts?.overheadBadge ??
        (rosters
          ? {
              name: rosters.userPlayer.nameAr,
              ovr: rosters.userPlayer.ovr,
              tier: rosters.userPlayer.power.tier,
              subtitle: rosters.userPlayer.position,
              isControlled: true,
            }
          : undefined),
    },
  );
  playerAvatarMeshes.group.visible = false;
  root.add(playerAvatarMeshes.group);

  // Opponent Goalkeeper (11th opponent player)
  const gkMeshes = buildFootballerGroup('#FACC15', '#111827', shadowTex, true, undefined, {
    playerName: rosters?.oppGk.nameAr ?? 'KEEPER',
    jerseyNumber: rosters?.oppGk.jerseyNumber ?? 1,
    maxAnisotropy,
    skinHex: 0xc98a63,
    bootHex: 0xfacc15,
    disposables,
    overheadBadge: rosters
      ? {
          name: rosters.oppGk.nameAr,
          ovr: rosters.oppGk.ovr,
          tier: 'mid',
          subtitle: 'GK',
          isOpponent: true,
        }
      : undefined,
  });
  gkMeshes.group.position.set(0, 0, bounds.goalZAttack + 0.45);
  root.add(gkMeshes.group);

  // Allied Goalkeeper (11th player on our team defending +Z goal!)
  const ourGkMeshes = buildFootballerGroup('#06B6D4', '#0F172A', shadowTex, true, undefined, {
    playerName: rosters?.ourGk.nameAr ?? 'GK',
    jerseyNumber: rosters?.ourGk.jerseyNumber ?? 1,
    maxAnisotropy,
    skinHex: 0xd99b72,
    bootHex: 0x06b6d4,
    disposables,
    overheadBadge: rosters
      ? {
          name: rosters.ourGk.nameAr,
          ovr: rosters.ourGk.ovr,
          tier: 'high',
          subtitle: 'GK',
        }
      : undefined,
  });
  ourGkMeshes.group.position.set(0, 0, bounds.goalZDefend - 0.45);
  ourGkMeshes.group.rotation.y = Math.PI;
  root.add(ourGkMeshes.group);

  // AI Teammates (9 teammates in 11v11, or 1 in 2v2 Giant)
  const teammateMeshesList: PlayerAvatarMeshes[] = [];
  if (rosters && rosters.ourTeammates.length > 0) {
    rosters.ourTeammates.forEach((mate) => {
      const tm = buildFootballerGroup(
        stage.kitPrimary,
        stage.kitSecondary,
        shadowTex,
        false,
        undefined,
        {
          playerName: mate.nameAr,
          jerseyNumber: mate.jerseyNumber,
          maxAnisotropy,
          skinHex: mate.skinHex,
          bootHex: mate.bootHex,
          disposables,
          overheadBadge: {
            name: mate.nameAr,
            ovr: mate.ovr,
            tier: mate.power.tier,
            subtitle: mate.position,
          },
        },
      );
      tm.group.position.set(mate.homeX, 0, mate.homeZ);
      root.add(tm.group);
      teammateMeshesList.push(tm);
    });
  } else {
    const singleMate = buildFootballerGroup(
      stage.kitPrimary,
      stage.kitSecondary,
      shadowTex,
      false,
      undefined,
      {
        playerName: teammateOpts?.playerName ?? 'TEAMMATE',
        jerseyNumber: teammateOpts?.jerseyNumber ?? 27,
        maxAnisotropy,
        skinHex: 0xc6865c,
        bootHex: 0x38bdf8,
        disposables,
        overheadBadge: teammateOpts?.overheadBadge,
      },
    );
    singleMate.group.position.set(isGiant ? -9.0 : -4.5, 0, isGiant ? 12.0 : 7.5);
    root.add(singleMate.group);
    teammateMeshesList.push(singleMate);
  }
  const teammateMeshes = teammateMeshesList[0];

  // Opponent Outfielders (10 in 11v11, or stage.defenders in legacy/2v2)
  const defenderMeshes: PlayerAvatarMeshes[] = [];
  const oppPrimary = opponentOverride?.kitPrimary ?? stage.opponentKitPrimary;
  const oppSecondary =
    opponentOverride?.kitSecondary ?? stage.opponentKitSecondary;
  const skinPalette = [0xd3956b, 0x8d5524, 0xe0ac69, 0xb8764c];

  if (rosters && rosters.opponents.length > 0) {
    rosters.opponents.forEach((opp) => {
      const m = buildFootballerGroup(
        oppPrimary,
        oppSecondary,
        shadowTex,
        false,
        opp.archetype,
        {
          playerName: opp.nameAr,
          jerseyNumber: opp.jerseyNumber,
          maxAnisotropy,
          skinHex: opp.skinHex,
          bootHex: opp.bootHex,
          disposables,
          overheadBadge: {
            name: opp.nameAr,
            ovr: opp.ovr,
            tier: opp.power.tier,
            subtitle: opp.position,
            isOpponent: true,
          },
        },
      );
      m.group.position.set(opp.homeX, 0, opp.homeZ);
      root.add(m.group);
      defenderMeshes.push(m);
    });
  } else {
    const archetypes: DefenderArchetype[] = [];
    for (let i = 0; i < stage.defenders.chaserCount; i++) archetypes.push('chaser');
    for (let i = 0; i < stage.defenders.interceptorCount; i++) archetypes.push('interceptor');
    for (let i = 0; i < stage.defenders.tacklerCount; i++) archetypes.push('tackler');

    archetypes.forEach((arch, idx) => {
      const m = buildFootballerGroup(
        oppPrimary,
        oppSecondary,
        shadowTex,
        false,
        arch,
        {
          playerName: arch === 'chaser' ? 'STRIKER' : arch === 'tackler' ? 'STOPPER' : 'RIVAL',
          jerseyNumber: 4 + idx,
          maxAnisotropy,
          skinHex: skinPalette[idx % skinPalette.length],
          bootHex: arch === 'tackler' ? 0xef4444 : 0xf97316,
          disposables,
        },
      );
      root.add(m.group);
      defenderMeshes.push(m);
    });
  }

  let rainPoints: THREE.Points | null = null;
  if (env.hasRain) {
    const count = 450;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 32;
      positions[i * 3 + 1] = Math.random() * 14;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 46;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const rainMat = new THREE.PointsMaterial({
      color: 0xcbd5e1,
      size: 0.09,
      transparent: true,
      opacity: 0.55,
    });
    rainPoints = new THREE.Points(rainGeo, rainMat);
    root.add(rainPoints);
  }

  scene.add(root);

  const dispose = () => {
    scene.remove(root);
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh || (obj as THREE.Points).isPoints) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material?.dispose();
        }
      } else if ((obj as THREE.Sprite).isSprite) {
        const sprite = obj as THREE.Sprite;
        sprite.material.map?.dispose();
        sprite.material.dispose();
      }
    });
    disposables.forEach((d) => d.dispose());
  };

  return {
    root,
    ballGroup,
    ballMesh,
    ballShadow,
    carrierIndicator,
    playerAvatarMeshes,
    gkMeshes,
    ourGkMeshes,
    teammateMeshes,
    teammateMeshesList,
    defenderMeshes,
    rainPoints,
    cloudGroups,
    tunnelGroup,
    beachWaterMesh,
    crowdMesh,
    crowdBasePositions,
    dispose,
  };
}

export function buildOpenWorldCampus(
  scene: THREE.Scene,
  stage: StageConfig,
  maxAnisotropy: number,
  playerJerseyNumber = 10,
  playerName = 'STRIKER',
  overheadBadge?: OverheadNameplateConfig,
): OpenWorldHandles {
  const root = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const carActors: OpenWorldCarActor[] = [];

  scene.background = new THREE.Color('#7dd3fc');
  scene.fog = new THREE.Fog('#bae6fd', 155, 360);

  const hemi = new THREE.HemisphereLight('#e0f2fe', '#4d7c0f', 1.4);
  root.add(hemi);
  const sun = new THREE.DirectionalLight('#fffbeb', 1.95);
  sun.position.set(64, 92, 54);
  root.add(sun);

  // 1. Expanded 460x460 Base Park Grass & Horizon Ground
  const groundPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(460, 460),
    new THREE.MeshStandardMaterial({ color: '#4d7c0f', roughness: 0.92 }),
  );
  groundPlane.rotation.x = -Math.PI / 2;
  root.add(groundPlane);

  // West Ocean & Harbor Bay matching EA FC 27 Overview Map
  const oceanMat = new THREE.MeshStandardMaterial({
    color: '#0284c7',
    roughness: 0.2,
    metalness: 0.16,
  });
  const oceanMesh = new THREE.Mesh(new THREE.PlaneGeometry(190, 420), oceanMat);
  oceanMesh.rotation.x = -Math.PI / 2;
  oceanMesh.position.set(-168, -0.34, 10);
  root.add(oceanMesh);

  const harborInlet = new THREE.Mesh(new THREE.PlaneGeometry(58, 76), oceanMat);
  harborInlet.rotation.x = -Math.PI / 2;
  harborInlet.position.set(-74, -0.3, -10);
  root.add(harborInlet);

  // 2. Main Road Network & Plaza Pavements
  const asphaltMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.85 });
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.82 });
  const roadLineMat = new THREE.MeshBasicMaterial({ color: '#f8fafc' });

  const addRoadStrip = (x: number, z: number, w: number, l: number) => {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(w + 2.6, 0.04, l + 2.6), sidewalkMat);
    curb.position.set(x, 0.02, z);
    const road = new THREE.Mesh(new THREE.BoxGeometry(w, 0.055, l), asphaltMat);
    road.position.set(x, 0.03, z);
    root.add(curb, road);
  };

  addRoadStrip(18, 6, 238, 6.4); // Central & East-West grand boulevard
  addRoadStrip(0, 12, 6.4, 260); // North-South main avenue
  addRoadStrip(34, -4, 5.6, 150); // East Academy + Gym avenue
  addRoadStrip(-38, 12, 5.6, 150); // West Street-Beach boulevard
  addRoadStrip(26, 42, 165, 5.4); // South Grassroots connector
  addRoadStrip(18, 82, 136, 5.4); // Grand Park & Biagi Pitch boulevard

  const dashGeo = new THREE.BoxGeometry(1.8, 0.02, 0.24);
  const dashMesh = new THREE.InstancedMesh(dashGeo, roadLineMat, 72);
  for (let i = 0; i < 36; i++) {
    _mat4.makeTranslation(-36 + i * 4.8, 0.065, 6);
    dashMesh.setMatrixAt(i, _mat4);
  }
  for (let i = 0; i < 36; i++) {
    _quat.setFromAxisAngle(_v3.set(0, 1, 0), Math.PI / 2);
    _v3.set(0, 0.065, -112 + i * 6.8);
    _scale.set(1, 1, 1);
    _mat4.compose(_v3, _quat, _scale);
    dashMesh.setMatrixAt(36 + i, _mat4);
  }
  dashMesh.instanceMatrix.needsUpdate = true;
  root.add(dashMesh);

  // Central Plaza Concourse Disk
  const plazaConcourse = new THREE.Mesh(
    new THREE.CylinderGeometry(30, 31, 0.06, 40),
    new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.78 }),
  );
  plazaConcourse.position.set(0, 0.03, -12);
  root.add(plazaConcourse);

  const centerCrestRing = new THREE.Mesh(
    new THREE.RingGeometry(4.5, 5.8, 32),
    new THREE.MeshStandardMaterial({
      color: stage.kitPrimary,
      emissive: stage.kitPrimary,
      emissiveIntensity: 0.25,
      side: THREE.DoubleSide,
    }),
  );
  centerCrestRing.rotation.x = -Math.PI / 2;
  centerCrestRing.position.set(0, 0.075, -1);
  root.add(centerCrestRing);

  // 3. CENTRAL STADIUM HUB (Center [0, -24]) — Multi-tier metallic FC 27 arena
  const stadiumGroup = new THREE.Group();
  stadiumGroup.position.set(0, 0, -24);
  const stadiumOuterMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    roughness: 0.3,
    metalness: 0.5,
    side: THREE.DoubleSide,
  });
  const stadiumInnerMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    roughness: 0.7,
    side: THREE.DoubleSide,
  });
  const stadiumShell = new THREE.Mesh(
    new THREE.CylinderGeometry(13.2, 12.0, 7.6, 32, 1, true),
    stadiumOuterMat,
  );
  stadiumShell.scale.set(1.38, 1, 1.0);
  stadiumShell.position.y = 3.8;

  const stadiumRoof = new THREE.Mesh(
    new THREE.TorusGeometry(12.2, 1.45, 10, 32),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.25, metalness: 0.55 }),
  );
  stadiumRoof.rotation.x = Math.PI / 2;
  stadiumRoof.scale.set(1.38, 1.0, 1);
  stadiumRoof.position.y = 7.7;

  const neonRimCyan = new THREE.Mesh(
    new THREE.TorusGeometry(13.1, 0.24, 8, 32),
    new THREE.MeshBasicMaterial({ color: '#38bdf8' }),
  );
  neonRimCyan.rotation.x = Math.PI / 2;
  neonRimCyan.scale.set(1.38, 1.0, 1);
  neonRimCyan.position.y = 5.7;

  const neonRimPink = new THREE.Mesh(
    new THREE.TorusGeometry(12.6, 0.18, 8, 32),
    new THREE.MeshBasicMaterial({ color: '#ec4899' }),
  );
  neonRimPink.rotation.x = Math.PI / 2;
  neonRimPink.scale.set(1.38, 1.0, 1);
  neonRimPink.position.y = 4.2;

  const stadiumTurfInside = new THREE.Mesh(
    new THREE.CylinderGeometry(11.0, 11.0, 0.12, 24),
    new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.8 }),
  );
  stadiumTurfInside.scale.set(1.3, 1, 0.92);
  stadiumTurfInside.position.y = 0.08;

  const stadiumCoreRing = new THREE.Mesh(
    new THREE.CylinderGeometry(11.7, 11.7, 7.0, 28, 1, true),
    stadiumInnerMat,
  );
  stadiumCoreRing.scale.set(1.32, 1, 0.95);
  stadiumCoreRing.position.y = 3.5;

  const stadiumSignTex = createStationSignTexture(
    'FC 27 STADIUM',
    stage.clubNameAr,
    stage.kitPrimary,
    maxAnisotropy,
  );
  disposables.push(stadiumSignTex);
  const stadiumSign = new THREE.Mesh(
    new THREE.BoxGeometry(9.2, 2.1, 0.35),
    new THREE.MeshStandardMaterial({ map: stadiumSignTex, roughness: 0.35 }),
  );
  stadiumSign.position.set(0, 5.4, 13.4);
  stadiumGroup.add(
    stadiumShell,
    stadiumRoof,
    neonRimCyan,
    neonRimPink,
    stadiumTurfInside,
    stadiumCoreRing,
    stadiumSign,
  );
  root.add(stadiumGroup);

  // 4. CLUB PLAZA & SOCIAL CAFÉ ([22, 14])
  const cafeGroup = new THREE.Group();
  cafeGroup.position.set(22, 0, 14);
  const cafeCart = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 1.25, 2.0),
    new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.65 }),
  );
  cafeCart.position.y = 0.68;
  const cafeAwning = new THREE.Mesh(
    new THREE.BoxGeometry(4.6, 0.25, 2.4),
    new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.5 }),
  );
  cafeAwning.position.y = 2.75;
  const cafeSignTex = createStationSignTexture('مقهى النادي', 'عصائر وطاقة', '#f59e0b', maxAnisotropy);
  disposables.push(cafeSignTex);
  const cafeSign = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.85, 0.16),
    new THREE.MeshStandardMaterial({ map: cafeSignTex }),
  );
  cafeSign.position.set(0, 3.2, 0.9);
  cafeGroup.add(cafeCart, cafeAwning, cafeSign);

  const poleMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.6 });
  const tableMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.5 });
  const umbrellaMat = new THREE.MeshStandardMaterial({ color: '#0d9488', roughness: 0.6 });
  for (const [tx, tz] of [
    [-4.8, -3.8],
    [3.8, -4.6],
    [5.2, -0.5],
  ]) {
    const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.08, 12), tableMat);
    tableTop.position.set(tx, 0.85, tz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.55, 8), poleMat);
    pole.position.set(tx, 1.28, tz);
    const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.65, 0.52, 10), umbrellaMat);
    canopy.position.set(tx, 2.65, tz);
    cafeGroup.add(tableTop, pole, canopy);
  }
  root.add(cafeGroup);

  // 5. FAN MARKET & COMMERCIAL HUB ([-22, 18])
  const marketGroup = new THREE.Group();
  marketGroup.position.set(-22, 0, 18);
  const stallConfigs = [
    { x: -3.5, z: 0, color: '#ec4899', title: 'متجر المشجعين', sub: 'تيشيرتات FC 27' },
    { x: 3.5, z: 0.8, color: '#0284c7', title: 'مستلزمات الكرة', sub: 'أحذية وكور' },
  ];
  for (const stCfg of stallConfigs) {
    const booth = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 1.15, 2.2),
      new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.6 }),
    );
    booth.position.set(stCfg.x, 0.6, stCfg.z);
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(4.8, 0.25, 2.6),
      new THREE.MeshStandardMaterial({ color: stCfg.color, roughness: 0.45 }),
    );
    roof.position.set(stCfg.x, 2.85, stCfg.z);
    const mTex = createStationSignTexture(stCfg.title, stCfg.sub, stCfg.color, maxAnisotropy);
    disposables.push(mTex);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 0.95, 0.16),
      new THREE.MeshStandardMaterial({ map: mTex }),
    );
    board.position.set(stCfg.x, 3.3, stCfg.z + 1.0);
    marketGroup.add(booth, roof, board);
  }
  root.add(marketGroup);

  // 6. STREET FOOTBALL DISTRICT — Rooftop Orange Court + Ground Street Cage
  const facadeWarm = createBuildingFacadeTexture('#b45309', '#fef08a', maxAnisotropy);
  const facadeUrban = createBuildingFacadeTexture('#334155', '#38bdf8', maxAnisotropy);
  const facadeBrick = createBuildingFacadeTexture('#9a3412', '#fde68a', maxAnisotropy);
  disposables.push(facadeWarm, facadeUrban, facadeBrick);

  // Commercial Building topped by Rooftop Orange Street Court (matching Overview Map!)
  const rooftopBld = new THREE.Mesh(
    new THREE.BoxGeometry(22, 6.0, 14),
    new THREE.MeshStandardMaterial({ map: facadeBrick, roughness: 0.68 }),
  );
  rooftopBld.position.set(-48, 3.0, -25);
  const rooftopPitch = new THREE.Mesh(
    new THREE.BoxGeometry(19, 0.16, 11.5),
    new THREE.MeshStandardMaterial({ color: '#ea580c', roughness: 0.78 }),
  );
  rooftopPitch.position.set(-48, 6.08, -25);
  const rooftopFence = new THREE.Mesh(
    new THREE.BoxGeometry(19.2, 2.1, 11.7),
    new THREE.MeshBasicMaterial({ color: '#f8fafc', wireframe: true, transparent: true, opacity: 0.42 }),
  );
  rooftopFence.position.set(-48, 7.15, -25);
  const roofGoalL = buildGoalGroup(0, -1, 1.8, 1.45);
  roofGoalL.rotation.y = Math.PI / 2;
  roofGoalL.position.set(-56.8, 6.16, -25);
  const roofGoalR = buildGoalGroup(0, -1, 1.8, 1.45);
  roofGoalR.rotation.y = -Math.PI / 2;
  roofGoalR.position.set(-39.2, 6.16, -25);
  root.add(rooftopBld, rooftopPitch, rooftopFence, roofGoalL, roofGoalR);

  // Ground Street Cage Court adjacent to NW plaza
  const streetCourtPad = new THREE.Mesh(
    new THREE.BoxGeometry(18, 0.08, 12),
    new THREE.MeshStandardMaterial({ color: '#ea580c', roughness: 0.78 }),
  );
  streetCourtPad.position.set(-48, 0.04, -40);
  const streetFence = new THREE.Mesh(
    new THREE.BoxGeometry(18.2, 2.4, 12.2),
    new THREE.MeshBasicMaterial({ color: '#64748b', wireframe: true, transparent: true, opacity: 0.48 }),
  );
  streetFence.position.set(-48, 1.24, -40);
  root.add(streetCourtPad, streetFence);

  const buildings: [number, number, number, number, number, THREE.CanvasTexture][] = [
    [-28, -24, 10, 14, 10, facadeWarm],
    [-28, 30, 11, 13, 9, facadeBrick],
    [-46, 20, 9, 12, 9, facadeWarm],
    [16, -64, 14, 16, 12, facadeUrban],
    [-26, -54, 12, 22, 12, facadeUrban],
    [-58, -58, 14, 19, 11, facadeUrban],
    [-82, -56, 14, 16, 11, facadeWarm],
    [16, -44, 12, 18, 11, facadeUrban],
    [-22, 104, 13, 15, 11, facadeWarm],
    [48, 106, 14, 17, 11, facadeUrban],
  ];
  for (const [bx, bz, bw, bh, bd, tex] of buildings) {
    const bMesh = new THREE.Mesh(
      new THREE.BoxGeometry(bw, bh, bd),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.65 }),
    );
    bMesh.position.set(bx, bh / 2, bz);
    root.add(bMesh);
  }

  // 7. ELEVATED COASTAL HIGHWAY BRIDGE (y = 3.2) + Ramp + Concrete Piers + Animated Cars!
  const bridgeMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.72 });
  const railMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.5 });

  // Elevated span over harbor (x: -135 .. -44, y = 3.2)
  const bridgeSpan = new THREE.Mesh(new THREE.BoxGeometry(92, 0.7, 9.2), bridgeMat);
  bridgeSpan.position.set(-90, 2.85, -9);
  const railN = new THREE.Mesh(new THREE.BoxGeometry(92, 0.85, 0.24), railMat);
  railN.position.set(-90, 3.65, -13.4);
  const railS = railN.clone();
  railS.position.z = -4.6;
  root.add(bridgeSpan, railN, railS);

  // Sloped Ramp connecting ground (x = -30, y = 0) up to bridge deck (x = -44, y = 3.2)
  const rampLen = Math.hypot(14, 3.2);
  const rampAngle = Math.atan2(3.2, 14);
  const bridgeRamp = new THREE.Mesh(new THREE.BoxGeometry(rampLen, 0.7, 9.2), bridgeMat);
  bridgeRamp.position.set(-37, 1.35, -9);
  bridgeRamp.rotation.z = -rampAngle;
  root.add(bridgeRamp);

  // Concrete piers anchored into the harbor beneath the bridge
  const pierMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.85 });
  for (const px of [-54, -74, -94, -114]) {
    const pierL = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, 3.5, 10), pierMat);
    pierL.position.set(px, 1.15, -12.0);
    const pierR = pierL.clone();
    pierR.position.z = -6.0;
    root.add(pierL, pierR);
  }

  // Animated Cars driving across the Elevated Coastal Bridge & Main Boulevard
  const carColors = ['#ef4444', '#38bdf8', '#facc15', '#f8fafc'];
  for (let c = 0; c < 4; c++) {
    const carGroup = new THREE.Group();
    const carBody = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.85, 1.65),
      new THREE.MeshStandardMaterial({ color: carColors[c], roughness: 0.35, metalness: 0.4 }),
    );
    carBody.position.y = 0.55;
    const carCabin = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.65, 1.45),
      new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.2 }),
    );
    carCabin.position.set(-0.1, 1.2, 0);
    carGroup.add(carBody, carCabin);

    const onBridgeLane = c < 2;
    const cz = onBridgeLane ? (c === 0 ? -11.0 : -7.0) : c === 2 ? 4.4 : 7.6;
    const dir = c % 2 === 0 ? 1 : -1;
    const startX = onBridgeLane ? -120 + c * 42 : -25 + c * 35;
    carGroup.position.set(startX, getOpenWorldGroundHeight(startX, cz), cz);
    if (dir < 0) carGroup.rotation.y = Math.PI;
    root.add(carGroup);
    carActors.push({
      mesh: carGroup,
      z: cz,
      y: 0,
      speed: dir * (7.5 + c * 1.4),
      minX: onBridgeLane ? -130 : -34,
      maxX: onBridgeLane ? -32 : 112,
    });
  }

  // 7b. BEACH DISTRICT ([-72, 34]) — Golden Sand + 3 Beach Pitches + Boardwalk + Surf Shack
  const beachSand = new THREE.Mesh(
    new THREE.BoxGeometry(50, 0.16, 94),
    new THREE.MeshStandardMaterial({ color: '#fde68a', roughness: 0.95 }),
  );
  beachSand.position.set(-70, 0.02, 48);
  const boardwalk = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.2, 74),
    new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.85 }),
  );
  boardwalk.position.set(-54, 0.12, 46);
  root.add(beachSand, boardwalk);

  // 3 distinct Beach Football Pitches matching the overview map!
  const beachPitchCenters: [number, number][] = [
    [-70, 26],
    [-70, 48],
    [-70, 72],
  ];
  for (const [bx, bz] of beachPitchCenters) {
    const bTape = new THREE.Mesh(
      new THREE.RingGeometry(2.2, 2.38, 20),
      new THREE.MeshBasicMaterial({ color: '#0284c7', side: THREE.DoubleSide }),
    );
    bTape.rotation.x = -Math.PI / 2;
    bTape.position.set(bx, 0.11, bz);
    const bGoalA = buildGoalGroup(0, -1, 1.85, 1.45);
    bGoalA.position.set(bx, 0.09, bz - 8.5);
    const bGoalB = buildGoalGroup(0, 1, 1.85, 1.45);
    bGoalB.position.set(bx, 0.09, bz + 8.5);
    root.add(bTape, bGoalA, bGoalB);
  }

  const shack = new THREE.Mesh(
    new THREE.BoxGeometry(4.6, 2.6, 3.2),
    new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.82 }),
  );
  shack.position.set(-60, 1.35, 15);
  const shackRoof = new THREE.Mesh(
    new THREE.ConeGeometry(3.8, 1.3, 4),
    new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.85 }),
  );
  shackRoof.rotation.y = Math.PI / 4;
  shackRoof.position.set(-60, 3.25, 15);
  root.add(shack, shackRoof);

  // 8. COMMUNITY & GRASSROOTS ZONE ([46, 34]) — Cluster of Turf & Clay Courts + Suburban Homes
  const grassrootsTurf = new THREE.Mesh(
    new THREE.BoxGeometry(24, 0.08, 18),
    new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.84 }),
  );
  grassrootsTurf.position.set(52, 0.04, 32);
  const dirtPitch = new THREE.Mesh(
    new THREE.BoxGeometry(18, 0.07, 14),
    new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.92 }),
  );
  dirtPitch.position.set(52, 0.035, 56);
  const extraTurfEast = new THREE.Mesh(
    new THREE.BoxGeometry(20, 0.08, 16),
    new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.84 }),
  );
  extraTurfEast.position.set(82, 0.04, 52);
  const gGoal1 = buildGoalGroup(0, -1, 2.2, 1.65);
  gGoal1.position.set(52, 0.08, 24);
  const gGoal2 = buildGoalGroup(0, 1, 2.2, 1.65);
  gGoal2.position.set(52, 0.08, 40);
  root.add(grassrootsTurf, dirtPitch, extraTurfEast, gGoal1, gGoal2);

  const houseBodyMat = new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.75 });
  const houseRoofMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.65 });
  for (const [hx, hz] of [
    [76, 26],
    [104, 36],
    [104, 54],
    [34, 58],
  ]) {
    const hBox = new THREE.Mesh(new THREE.BoxGeometry(6.5, 4.2, 5.5), houseBodyMat);
    hBox.position.set(hx, 2.1, hz);
    const hRoof = new THREE.Mesh(new THREE.ConeGeometry(4.8, 2.4, 4), houseRoofMat);
    hRoof.rotation.y = Math.PI / 4;
    hRoof.position.set(hx, 5.4, hz);
    root.add(hBox, hRoof);
  }

  // 9. ACADEMY CAMPUS — Oval Red Running Track Stadium + Training Pitch + Enterable Glass Gym ([34, -56])
  const academyPitch = new THREE.Mesh(
    new THREE.BoxGeometry(20, 0.08, 26),
    new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.8 }),
  );
  academyPitch.position.set(56, 0.04, -22);
  const academyGoal = buildGoalGroup(0, -1, 2.4, 1.8);
  academyGoal.position.set(56, 0.08, -34);
  root.add(academyPitch, academyGoal);

  // Red Athletics Track Stadium East of Academy ([82, -20])
  const trackOuter = new THREE.Mesh(
    new THREE.CylinderGeometry(14, 14, 0.08, 28),
    new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.82 }),
  );
  trackOuter.scale.set(0.85, 1, 1.35);
  trackOuter.position.set(82, 0.04, -20);
  const trackInnerPitch = new THREE.Mesh(
    new THREE.BoxGeometry(16, 0.1, 26),
    new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.8 }),
  );
  trackInnerPitch.position.set(82, 0.055, -20);
  const trackStand = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 4.2, 26),
    new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.72 }),
  );
  trackStand.position.set(96, 2.1, -20);
  const trackRoof = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 0.35, 27),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35 }),
  );
  trackRoof.position.set(95.4, 4.5, -20);
  root.add(trackOuter, trackInnerPitch, trackStand, trackRoof);

  // Enterable Glass & Steel Fitness Gym Pavilion at (34, 0, -56)
  const gymBase = new THREE.Mesh(
    new THREE.BoxGeometry(16, 0.14, 12),
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.38 }),
  );
  gymBase.position.set(34, 0.07, -56);
  const gymMatPad = new THREE.Mesh(
    new THREE.BoxGeometry(14.4, 0.05, 10.4),
    new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.72 }),
  );
  gymMatPad.position.set(34, 0.15, -56);
  const gymRoof = new THREE.Mesh(
    new THREE.BoxGeometry(16.6, 0.35, 12.6),
    new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.35 }),
  );
  gymRoof.position.set(34, 4.6, -56);
  const gymGlassMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.25,
    roughness: 0.12,
    side: THREE.DoubleSide,
  });
  const gymBackGlass = new THREE.Mesh(new THREE.BoxGeometry(15.6, 4.3, 0.14), gymGlassMat);
  gymBackGlass.position.set(34, 2.3, -61.8);
  const gymLeftGlass = new THREE.Mesh(new THREE.BoxGeometry(0.14, 4.3, 11.6), gymGlassMat);
  gymLeftGlass.position.set(26.2, 2.3, -56);
  const gymRightGlass = gymLeftGlass.clone();
  gymRightGlass.position.x = 41.8;

  const colMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.55, roughness: 0.3 });
  for (const cx of [26.2, 30.2, 37.8, 41.8]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.32, 4.4, 0.32), colMat);
    col.position.set(cx, 2.25, -50.1);
    root.add(col);
  }

  const gymSignTex = createStationSignTexture('صالة اللياقة والجيم', 'FC 27 PRO GYM', '#38bdf8', maxAnisotropy);
  disposables.push(gymSignTex);
  const gymSign = new THREE.Mesh(
    new THREE.BoxGeometry(8.4, 1.2, 0.24),
    new THREE.MeshStandardMaterial({ map: gymSignTex }),
  );
  gymSign.position.set(34, 4.5, -49.8);
  const gymInteriorLight = new THREE.PointLight('#38bdf8', 8, 22);
  gymInteriorLight.position.set(34, 3.8, -56);

  const steelMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.72, roughness: 0.3 });
  const darkPadMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.6 });
  const gymBench = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.52, 0.75), darkPadMat);
  gymBench.position.set(29.0, 0.42, -57.2);
  const dbRack = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.95, 0.65), steelMat);
  dbRack.position.set(30.2, 0.52, -57.8);

  const squatPostL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.5, 0.16), steelMat);
  squatPostL.position.set(33.1, 1.35, -57.8);
  const squatPostR = squatPostL.clone();
  squatPostR.position.x = 34.9;
  const barbell = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.4, 10), steelMat);
  barbell.rotation.z = Math.PI / 2;
  barbell.position.set(34.0, 1.65, -57.8);
  const plateGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.08, 12);
  const plateMat = new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.45 });
  const plateL = new THREE.Mesh(plateGeo, plateMat);
  plateL.rotation.z = Math.PI / 2;
  plateL.position.set(32.9, 1.65, -57.8);
  const plateR = plateL.clone();
  plateR.position.x = 35.1;

  const treadmillDeck = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.28, 2.45), darkPadMat);
  treadmillDeck.position.set(38.0, 0.28, -55.8);
  const treadmillConsole = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.25, 0.32), steelMat);
  treadmillConsole.position.set(38.0, 0.85, -56.95);

  root.add(
    gymBase,
    gymMatPad,
    gymRoof,
    gymBackGlass,
    gymLeftGlass,
    gymRightGlass,
    gymSign,
    gymInteriorLight,
    gymBench,
    dbRack,
    squatPostL,
    squatPostR,
    barbell,
    plateL,
    plateR,
    treadmillDeck,
    treadmillConsole,
  );

  // 9b. GRAND PARK PLAZA, ANIMATED FOUNTAIN & BIAGI 5v5 ARENA (South [16, 96])
  const parkPlaza = new THREE.Mesh(
    new THREE.CylinderGeometry(14, 14.5, 0.08, 32),
    sidewalkMat,
  );
  parkPlaza.position.set(-2, 0.04, 96);
  const fountainRim = new THREE.Mesh(
    new THREE.TorusGeometry(3.4, 0.35, 10, 28),
    new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.4 }),
  );
  fountainRim.rotation.x = Math.PI / 2;
  fountainRim.position.set(-2, 0.4, 96);
  const fountainWater = new THREE.Mesh(
    new THREE.CylinderGeometry(3.2, 3.2, 0.42, 24),
    new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.18, transparent: true, opacity: 0.85 }),
  );
  fountainWater.position.set(-2, 0.25, 96);
  const fountainSpout = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.7, 1.5, 12),
    new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.4 }),
  );
  fountainSpout.position.set(-2, 0.85, 96);

  const bookingTurf = new THREE.Mesh(
    new THREE.BoxGeometry(24, 0.09, 16),
    new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.8 }),
  );
  bookingTurf.position.set(22, 0.045, 96);
  const bookingLine = new THREE.Mesh(
    new THREE.RingGeometry(2.6, 2.8, 24),
    new THREE.MeshBasicMaterial({ color: '#f8fafc', side: THREE.DoubleSide }),
  );
  bookingLine.rotation.x = -Math.PI / 2;
  bookingLine.position.set(22, 0.1, 96);
  const bookingFence = new THREE.Mesh(
    new THREE.BoxGeometry(24.3, 2.2, 16.3),
    new THREE.MeshBasicMaterial({ color: '#10b981', wireframe: true, transparent: true, opacity: 0.35 }),
  );
  bookingFence.position.set(22, 1.15, 96);
  const bGoalL = buildGoalGroup(0, -1, 1.9, 1.6);
  bGoalL.rotation.y = Math.PI / 2;
  bGoalL.position.set(10.5, 0.09, 96);
  const bGoalR = buildGoalGroup(0, -1, 1.9, 1.6);
  bGoalR.rotation.y = -Math.PI / 2;
  bGoalR.position.set(33.5, 0.09, 96);

  root.add(parkPlaza, fountainRim, fountainWater, fountainSpout, bookingTurf, bookingLine, bookingFence, bGoalL, bGoalR);

  // 9c. NE MOUNTAINOUS & ACADEMY PLATEAU (y = 6.2) w/ Switchback Ramp & 2 Upper Pitches!
  const cliffRockMat = new THREE.MeshStandardMaterial({ color: '#78716c', roughness: 0.92 });
  const plateauGrassMat = new THREE.MeshStandardMaterial({ color: '#65a30d', roughness: 0.86 });
  const plateauBase = new THREE.Mesh(new THREE.BoxGeometry(72, 6.2, 62), cliffRockMat);
  plateauBase.position.set(108, 3.1, -85);
  const plateauTop = new THREE.Mesh(new THREE.BoxGeometry(72.4, 0.24, 62.4), plateauGrassMat);
  plateauTop.position.set(108, 6.2, -85);
  root.add(plateauBase, plateauTop);

  // Drivable/walkable mountain access ramp rising from x=58..74 up to y=6.2
  const mtnRampLen = Math.hypot(16, 6.2);
  const mtnRampAngle = Math.atan2(6.2, 16);
  const mtnRamp = new THREE.Mesh(new THREE.BoxGeometry(mtnRampLen, 0.65, 6.2), asphaltMat);
  mtnRamp.position.set(66, 3.1, -54);
  mtnRamp.rotation.z = mtnRampAngle;
  root.add(mtnRamp);

  // 2 High-Altitude Mountain Academy Pitches on the plateau
  for (const [mx, mz] of [
    [90, -78],
    [114, -78],
  ]) {
    const mPitch = new THREE.Mesh(
      new THREE.BoxGeometry(18, 0.1, 24),
      new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.8 }),
    );
    mPitch.position.set(mx, 6.32, mz);
    const mGoalN = buildGoalGroup(0, -1, 2.0, 1.55);
    mGoalN.position.set(mx, 6.37, mz - 10.5);
    const mGoalS = buildGoalGroup(0, 1, 2.0, 1.55);
    mGoalS.position.set(mx, 6.37, mz + 10.5);
    root.add(mPitch, mGoalN, mGoalS);
  }
  const alpineVilla = new THREE.Mesh(
    new THREE.BoxGeometry(22, 6.4, 10),
    new THREE.MeshStandardMaterial({ map: facadeWarm, roughness: 0.68 }),
  );
  alpineVilla.position.set(104, 9.5, -104);
  root.add(alpineVilla);

  // Mountain Horizon Backdrop
  const mountainMat = new THREE.MeshStandardMaterial({ color: '#3f6212', roughness: 0.92 });
  const peakCapMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.7 });
  for (const [mx, mz, mr, mh] of [
    [40, -158, 34, 42],
    [94, -152, 42, 54],
    [144, -98, 36, 44],
    [-12, -160, 30, 34],
    [-82, -156, 32, 30],
    [148, 48, 30, 30],
  ]) {
    const mtn = new THREE.Mesh(new THREE.ConeGeometry(mr, mh, 7), mountainMat);
    mtn.position.set(mx, mh / 2 - 1, mz);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(mr * 0.34, mh * 0.34, 7), peakCapMat);
    cap.position.set(mx, mh * 0.82 - 1, mz);
    root.add(mtn, cap);
  }

  // 10. Instanced Palm Trees & Park Trees
  const palmPositions: [number, number][] = [
    [-76, 18],
    [-62, 16],
    [-50, 26],
    [-50, 44],
    [-50, 62],
    [-82, 56],
    [-34, 4],
    [-16, 2],
    [16, 2],
    [32, 4],
    [-12, -4],
    [12, -4],
    [42, -14],
    [72, -16],
    [-16, 84],
    [-16, 108],
    [10, 114],
    [34, 114],
    [76, -42],
    [86, 10],
    [-22, -68],
    [14, -74],
  ];
  const trunkMesh = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.18, 0.32, 5.2, 7),
    new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.9 }),
    palmPositions.length,
  );
  const frondMat = new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.78 });
  const frondGeo = new THREE.BoxGeometry(3.6, 0.14, 0.52);
  const crownMesh = new THREE.InstancedMesh(frondGeo, frondMat, palmPositions.length * 4);
  palmPositions.forEach(([px, pz], i) => {
    const py = getOpenWorldGroundHeight(px, pz);
    _mat4.makeTranslation(px, py + 2.6, pz);
    trunkMesh.setMatrixAt(i, _mat4);
    for (let f = 0; f < 4; f++) {
      _quat.setFromAxisAngle(_v3.set(0, 1, 0), (f * Math.PI) / 4 + (i % 3) * 0.25);
      _v3.set(px, py + 5.2 + (f % 2) * 0.12, pz);
      _scale.set(1, 1, 1);
      _mat4.compose(_v3, _quat, _scale);
      crownMesh.setMatrixAt(i * 4 + f, _mat4);
    }
  });
  trunkMesh.instanceMatrix.needsUpdate = true;
  crownMesh.instanceMatrix.needsUpdate = true;
  root.add(trunkMesh, crownMesh);

  // 11. Interactive Open-World Facility Stations (all 8 stations, including Beach Stadium!)
  const stationDefs: {
    id: OpenWorldZoneId;
    titleAr: string;
    subtitleAr: string;
    x: number;
    z: number;
    color: string;
  }[] = [
    {
      id: 'match_tunnel',
      titleAr: 'نفق الاستاد المركزي',
      subtitleAr: 'ابدأ المباراة الرسمية',
      x: 0,
      z: -10,
      color: '#f59e0b',
    },
    {
      id: 'locker_booth',
      titleAr: 'أوضة الملابس والتشكيل',
      subtitleAr: 'المهارات والتطوير',
      x: 28,
      z: -22,
      color: '#10b981',
    },
    {
      id: 'world_scout',
      titleAr: 'مركز الكشافة وسوق المشجعين',
      subtitleAr: 'الأندية العالمية · الـ AI',
      x: -16,
      z: 4,
      color: '#38bdf8',
    },
    {
      id: 'sky_lift',
      titleAr: 'منصة الكرة الهوائية',
      subtitleAr: 'ملعب الزجاج فوق السحاب',
      x: 24,
      z: -4,
      color: '#a855f7',
    },
    {
      id: 'training_pitch',
      titleAr: 'ساحة التدريب الحر',
      subtitleAr: 'درّب مهاراتك مع الحارس صلاح',
      x: 52,
      z: -16,
      color: '#22c55e',
    },
    {
      id: 'gym_hall',
      titleAr: 'بوابة صالة الجيم',
      subtitleAr: 'تمرينات حديد ولياقة (منظور 3rd)',
      x: 34,
      z: -48,
      color: '#38bdf8',
    },
    {
      id: 'booking_pitch',
      titleAr: 'حجز ملعب بياجي 5×5',
      subtitleAr: 'اكسب نقطة مهارة وانتقل للنادي التالي',
      x: 16,
      z: 82,
      color: '#10b981',
    },
    {
      id: 'beach_match',
      titleAr: 'بطولة شاطئ FC 27',
      subtitleAr: 'ملعب الشاطئ والبحر المفتوح',
      x: -58,
      z: 34,
      color: '#0ea5e9',
    },
  ];

  const stations: OpenWorldStation[] = [];
  for (const s of stationDefs) {
    const sy = getOpenWorldGroundHeight(s.x, s.z);
    const pavilion = new THREE.Group();
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(2.4, 2.7, 0.14, 22),
      new THREE.MeshStandardMaterial({
        color: s.color,
        emissive: s.color,
        emissiveIntensity: 0.35,
        roughness: 0.3,
      }),
    );
    pad.position.y = 0.08;

    const pillarL = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 3.2, 0.28),
      new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.5 }),
    );
    pillarL.position.set(-1.8, 1.6, -1.1);
    const pillarR = pillarL.clone();
    pillarR.position.x = 1.8;

    const signTex = createStationSignTexture(s.titleAr, s.subtitleAr, s.color, maxAnisotropy);
    disposables.push(signTex);
    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(4.0, 1.4, 0.18),
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.38 }),
    );
    signBoard.position.set(0, 3.1, -1.1);

    const beaconMesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42, 0),
      new THREE.MeshStandardMaterial({
        color: s.color,
        emissive: s.color,
        emissiveIntensity: 1.15,
      }),
    );
    beaconMesh.position.set(0, 1.85, 0);

    pavilion.add(pad, pillarL, pillarR, signBoard, beaconMesh);
    pavilion.position.set(s.x, sy, s.z);
    pavilion.lookAt(0, sy, 6);
    root.add(pavilion);

    stations.push({
      id: s.id,
      titleAr: s.titleAr,
      subtitleAr: s.subtitleAr,
      x: s.x,
      z: s.z,
      radius: 3.6,
      beaconMesh,
    });
  }

  // 12. Player Avatar + Floating Target Marker (kitOpts applies front/back jersey cleanly!)
  const shadowTex = createContactShadowTexture();
  disposables.push(shadowTex);
  const playerAvatar = buildFootballerGroup(
    stage.kitPrimary,
    stage.kitSecondary,
    shadowTex,
    false,
    undefined,
    {
      playerName,
      jerseyNumber: playerJerseyNumber,
      maxAnisotropy,
      skinHex: 0xd3956b,
      bootHex: 0x0ea5e9,
      disposables,
      overheadBadge,
    },
  );
  root.add(playerAvatar.group);

  const playerMarker = new THREE.Mesh(
    new THREE.ConeGeometry(0.22, 0.34, 4),
    new THREE.MeshBasicMaterial({ color: '#38bdf8' }),
  );
  playerMarker.rotation.x = Math.PI;
  playerMarker.position.set(0, 2.25, 0);
  playerAvatar.group.add(playerMarker);

  // 13. Companion Teammate (#27) for 2nd-Person Perspective!
  const companionAvatar = buildFootballerGroup(
    stage.kitPrimary,
    stage.kitSecondary,
    shadowTex,
    false,
    undefined,
    {
      playerName: 'TEAMMATE',
      jerseyNumber: 27,
      maxAnisotropy,
      skinHex: 0xc6865c,
      bootHex: 0x38bdf8,
      disposables,
    },
  );
  companionAvatar.group.position.set(-1.35, 0, 8.65);
  root.add(companionAvatar.group);

  // 14. District Story & Match-Aware Autonomous Patrolling NPCs
  const npcSkins = [0xd3956b, 0x9b6441, 0xe0ac69, 0xc6865c, 0x8d5524];
  const npcActors: OpenWorldNpcActor[] = OPEN_WORLD_NPCS.map((n, idx) => {
    const avatar = buildFootballerGroup(
      n.shirtHex,
      n.shortHex,
      shadowTex,
      n.character === 'salah',
      undefined,
      {
        playerName: n.id.split('_')[1]?.toUpperCase() ?? 'FRIEND',
        jerseyNumber: n.character === 'salah' ? 1 : 7 + idx * 2,
        maxAnisotropy,
        skinHex: npcSkins[idx % npcSkins.length],
        disposables,
      },
    );
    const ny = getOpenWorldGroundHeight(n.x, n.z);
    avatar.group.position.set(n.x, ny, n.z);
    avatar.group.rotation.y = n.yaw;
    const npcRingMat = avatar.telegraphRing.material as THREE.MeshBasicMaterial;
    npcRingMat.color.set(n.shirtHex);
    npcRingMat.opacity = 0.55;
    root.add(avatar.group);
    const waypoints: [number, number][] =
      n.patrolWaypoints && n.patrolWaypoints.length > 1
        ? n.patrolWaypoints
        : [
            [n.x, n.z],
            [n.x + 5, n.z + 3],
            [n.x + 2, n.z - 5],
          ];
    return {
      id: n.id,
      nameAr: n.nameAr,
      roleAr: n.roleAr,
      x: n.x,
      z: n.z,
      homeX: n.x,
      homeZ: n.z,
      baseYaw: n.yaw,
      yaw: n.yaw,
      waypoints,
      waypointIdx: 1 % waypoints.length,
      paceSpeed: n.paceSpeed ?? 2.0,
      activity: n.activity ?? 'walk',
      walked: Math.random() * 6,
      pauseTimer: 0,
      avatar,
      greetTimer: 0,
    };
  });

  // 15. Kickable Practice Ball in the Open World
  const ballTex = createSoccerBallTexture(stage.kitPrimary, maxAnisotropy);
  disposables.push(ballTex);
  const practiceBallGroup = new THREE.Group();
  const practiceBallMesh = new THREE.Mesh(
    new THREE.SphereGeometry(BALL_RADIUS, 18, 18),
    new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.35 }),
  );
  practiceBallMesh.position.y = BALL_RADIUS;
  practiceBallGroup.add(practiceBallMesh);
  practiceBallGroup.position.set(1.2, 0, 5.2);
  root.add(practiceBallGroup);

  scene.add(root);

  const dispose = () => {
    scene.remove(root);
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material?.dispose();
        }
      } else if ((obj as THREE.Sprite).isSprite) {
        const sprite = obj as THREE.Sprite;
        sprite.material.map?.dispose();
        sprite.material.dispose();
      }
    });
    disposables.forEach((d) => d.dispose());
  };

  return {
    root,
    playerAvatar,
    playerMarker,
    companionAvatar,
    npcActors,
    carActors,
    practiceBallGroup,
    practiceBallMesh,
    oceanMesh,
    fountainWater,
    stations,
    dispose,
  };
}

export function buildLockerRoomWorld(
  scene: THREE.Scene,
  stage: StageConfig,
  jerseyNumber: number,
  bootColor: string,
  playerName: string,
  trophyCount: number,
  maxAnisotropy: number,
): LockerRoomHandles {
  const root = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];

  scene.background = new THREE.Color('#090d16');
  scene.fog = new THREE.FogExp2('#0c1220', 0.032);

  const hemi = new THREE.HemisphereLight('#f1f5f9', '#334155', 1.45);
  root.add(hemi);

  const frontFill = new THREE.DirectionalLight(0xfffbeb, 1.35);
  frontFill.position.set(-2, 4.5, 6);
  root.add(frontFill);

  const keyLight = new THREE.SpotLight(0xffffff, 55, 28, Math.PI / 2.6, 0.35, 1.1);
  keyLight.position.set(0.2, 4.9, 2.8);
  keyLight.target.position.set(0, 1.4, -3.5);
  root.add(keyLight, keyLight.target);

  const clubAccentLight = new THREE.PointLight(stage.kitPrimary, 10, 16);
  clubAccentLight.position.set(0, 3.6, -2.2);
  root.add(clubAccentLight);

  const tunnelGlow = new THREE.PointLight('#22c55e', 9, 14);
  tunnelGlow.position.set(-5.2, 2.2, -3.3);
  root.add(tunnelGlow);

  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x151c2c,
    roughness: 0.35,
    metalness: 0.25,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 16), floorMat);
  floor.rotation.x = -Math.PI / 2;
  root.add(floor);

  const rugMat = new THREE.MeshStandardMaterial({
    color: stage.kitPrimary,
    roughness: 0.85,
  });
  const centerRug = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.02, 4.2), rugMat);
  centerRug.position.set(0, 0.01, -0.5);
  root.add(centerRug);

  const rugTrim = new THREE.Mesh(
    new THREE.BoxGeometry(4.6, 0.025, 3.6),
    new THREE.MeshStandardMaterial({ color: stage.kitSecondary, roughness: 0.7 }),
  );
  rugTrim.position.set(0, 0.015, -0.5);
  root.add(rugTrim);

  const wallMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.8,
  });
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(16, 5.2, 0.3), wallMat);
  backWall.position.set(0, 2.6, -4.4);
  root.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 5.2, 14), wallMat);
  leftWall.position.set(-7.5, 2.6, 2.2);
  root.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 5.2, 14), wallMat);
  rightWall.position.set(7.5, 2.6, 2.2);
  root.add(rightWall);

  const bannerTex = createBannerTexture(
    stage.clubNameEn,
    stage.leagueNameAr,
    stage.kitPrimary,
    stage.kitSecondary,
    maxAnisotropy,
  );
  disposables.push(bannerTex);
  const topBanner = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 0.95, 0.14),
    new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.4 }),
  );
  topBanner.position.set(0, 3.9, -4.2);
  root.add(topBanner);

  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x262f42,
    roughness: 0.55,
    metalness: 0.2,
  });
  const benchMat = new THREE.MeshStandardMaterial({
    color: 0x78350f,
    roughness: 0.65,
  });
  const stripMat = new THREE.MeshStandardMaterial({
    color: stage.kitSecondary,
    emissive: stage.kitPrimary,
    emissiveIntensity: 0.85,
  });

  for (let i = -2; i <= 2; i++) {
    const lx = i * 1.85;
    const stall = new THREE.Group();

    const lockerBack = new THREE.Mesh(new THREE.BoxGeometry(1.65, 3.0, 0.12), woodMat);
    lockerBack.position.set(0, 1.5, -4.18);

    const dividerL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.0, 0.72), woodMat);
    dividerL.position.set(-0.82, 1.5, -3.86);

    const dividerR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.0, 0.72), woodMat);
    dividerR.position.set(0.82, 1.5, -3.86);

    const topShelf = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.1, 0.72), woodMat);
    topShelf.position.set(0, 2.95, -3.86);

    const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.06, 0.08), stripMat);
    ledStrip.position.set(0, 2.86, -3.6);

    const benchSeat = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.12, 0.68), benchMat);
    benchSeat.position.set(0, 0.48, -3.55);

    stall.add(lockerBack, dividerL, dividerR, topShelf, ledStrip, benchSeat);
    stall.position.x = lx;
    root.add(stall);
  }

  const jerseyGroup = new THREE.Group();
  const jerseyTex = createJerseyTexture(
    stage.kitPrimary,
    stage.kitSecondary,
    jerseyNumber,
    playerName,
    maxAnisotropy,
  );
  disposables.push(jerseyTex);
  const jerseyMat = new THREE.MeshStandardMaterial({
    map: jerseyTex,
    roughness: 0.65,
  });
  const sleeveMat = new THREE.MeshStandardMaterial({
    color: stage.kitPrimary,
    roughness: 0.7,
  });

  const shirtBody = new THREE.Mesh(new THREE.BoxGeometry(0.88, 1.08, 0.16), jerseyMat);
  shirtBody.position.set(0, 1.85, -3.82);

  const sleeveL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.14), sleeveMat);
  sleeveL.position.set(-0.55, 2.15, -3.82);
  sleeveL.rotation.z = 0.25;

  const sleeveR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.14), sleeveMat);
  sleeveR.position.set(0.55, 2.15, -3.82);
  sleeveR.rotation.z = -0.25;

  const hanger = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.04, 0.04),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.8 }),
  );
  hanger.position.set(0, 2.45, -3.82);

  const shorts = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.45, 0.16),
    new THREE.MeshStandardMaterial({ color: stage.kitSecondary, roughness: 0.7 }),
  );
  shorts.position.set(0, 1.05, -3.82);

  jerseyGroup.add(shirtBody, sleeveL, sleeveR, hanger, shorts);
  root.add(jerseyGroup);

  const bootMat = new THREE.MeshStandardMaterial({
    color: bootColor,
    roughness: 0.25,
    metalness: 0.35,
  });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
  for (const bx of [-0.22, 0.22]) {
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.15, 0.42), bootMat);
    boot.position.set(bx, 0.64, -3.45);
    boot.rotation.y = bx < 0 ? 0.14 : -0.14;
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.04, 0.44), soleMat);
    sole.position.set(bx, 0.56, -3.45);
    sole.rotation.y = boot.rotation.y;
    root.add(boot, sole);
  }

  const tunnelFrameMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.5,
  });
  const tunnelPortalMat = new THREE.MeshBasicMaterial({
    color: 0x16a34a,
  });
  const tunnelArch = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 3.3, 0.4),
    tunnelFrameMat,
  );
  tunnelArch.position.set(-5.3, 1.65, -4.1);
  const tunnelInner = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 2.9),
    tunnelPortalMat,
  );
  tunnelInner.position.set(-5.3, 1.5, -3.88);
  root.add(tunnelArch, tunnelInner);

  const tacTex = createTacticalBoardTexture(stage.kitPrimary, maxAnisotropy);
  disposables.push(tacTex);
  const tacBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 1.5, 2.1),
    new THREE.MeshStandardMaterial({ map: tacTex, roughness: 0.5 }),
  );
  tacBoard.position.set(-7.25, 2.0, -0.5);
  root.add(tacBoard);

  const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.1, 0.55), benchMat);
  shelf.position.set(4.9, 1.5, -3.95);
  root.add(shelf);

  const cupCount = Math.max(1, Math.min(4, trophyCount));
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    metalness: 0.85,
    roughness: 0.2,
  });
  for (let c = 0; c < cupCount; c++) {
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.08, 0.38, 12),
      trophyCount > 0 ? goldMat : woodMat,
    );
    cup.position.set(4.25 + c * 0.42, 1.75, -3.92);
    root.add(cup);
  }

  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.52, 0.55, 18),
    woodMat,
  );
  pedestal.position.set(0, 0.275, -1.2);
  root.add(pedestal);

  const ballTex = createSoccerBallTexture(stage.kitPrimary, maxAnisotropy);
  disposables.push(ballTex);
  const ballMesh = new THREE.Mesh(
    new THREE.SphereGeometry(BALL_RADIUS * 1.15, 24, 24),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: ballTex,
      roughness: 0.35,
      metalness: 0.1,
    }),
  );
  ballMesh.position.set(0, 0.82, -1.2);
  root.add(ballMesh);

  scene.add(root);

  const dispose = () => {
    scene.remove(root);
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material?.dispose();
        }
      }
    });
    disposables.forEach((d) => d.dispose());
  };

  return {
    root,
    ballMesh,
    jerseyGroup,
    dispose,
  };
}
