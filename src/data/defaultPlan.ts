import {
  Exercise,
  ExerciseHistoryEntry,
  ExerciseLocation,
  ExerciseScience,
  HangboardConfig,
  MobilityStep,
  PillarReference,
  RoadmapPhase,
  RoadmapProgress,
  TrainingPlan,
} from '../types/training';

export const STORAGE_KEYS = {
  PLAN: 'alpineprep_plan_v1',
  LOGS: 'alpineprep_logs_v1',
  HISTORY: 'alpineprep_history_v1',
  ROADMAP: 'alpineprep_roadmap_v1',
  HANGBOARD: 'alpineprep_hangboard_v1',
  RUNS: 'alpineprep_runs_v1',
  PUSH_PREFS: 'alpineprep_push_prefs_v1',
} as const;

export const ATHLETE_PROFILE = {
  age: 20,
  sex: 'Male',
  heightCm: 183,
  weightKg: 68,
  climbingLevel: 'V5–V6 Moonboard',
  gym: 'Flow Climbing (Latvia) + Home Hangboard',
  location: 'Latvia (flat terrain)',
  hrZone2: '135–152 bpm',
  proteinTarget: '115–135 g/day',
  goal2028: 'Mont Blanc & Gran Paradiso',
} as const;

export const DEFAULT_HANGBOARD_CONFIG: HangboardConfig = {
  prepSec: 5,
  hangSec: 7,
  restSec: 3,
  reps: 6,
  sets: 2,
  setRestSec: 180,
};

export const HANGBOARD_PRESETS = {
  maxhangs: {
    id: 'maxhangs' as const,
    title: 'Home MaxHangs (85–90% MVC)',
    summary: '5s Prep → 10s Hang → 3:00 Rest × 5',
    config: {
      prepSec: 5,
      hangSec: 10,
      restSec: 0,
      reps: 1,
      sets: 5,
      setRestSec: 180,
    } satisfies HangboardConfig,
  },
  repeaters: {
    id: 'repeaters' as const,
    title: 'Home 7:3 Repeaters (Tendon + Capillarization)',
    summary: '5s Prep → 7s Hang / 3s Rest × 6 → 3:00 Rest × 2',
    config: {
      prepSec: 5,
      hangSec: 7,
      restSec: 3,
      reps: 6,
      sets: 2,
      setRestSec: 180,
    } satisfies HangboardConfig,
  },
};

export const MOBILITY_FLOW_STEPS: MobilityStep[] = [
  {
    id: 'mob-90-90',
    name: '90/90 Hip Switches',
    durationSeconds: 120,
    location: '🧘 Mobility',
    imagePath: '/exercises/mobility-90-90-hips.webp',
    cue: 'Sit tall with chest proud. Rotate both knees smoothly side-to-side without lifting heels; open tight internal/external rotation for high rock steps.',
    formCues: [
      'Stack spine tall over sit bones; keep hands off floor once control allows.',
      'Initiate rotation from deep hip capsule before sweeping opposite knee down.',
      'Pause 2 seconds in each end-range 90/90 frame without forcing lumbar twist.',
    ],
    science: {
      primaryFocus: 'Active Internal & External Hip Capsule Rotation',
      whyOptimal:
        'High-stepping on steep granite/Moonboard boulders and stepping out of crampon trails requires full hip external/internal rotation so torque does not shear the medial knee meniscus.',
      pubmedCitations: [
        {
          authorsYear: 'Muyor et al. (2020)',
          journal: 'Int J Environ Res Public Health',
          finding:
            'Restoring symmetric hip internal/external ROM reduces compensatory lumbar flexion and valgus knee loading during high-step tasks.',
        },
      ],
    },
  },
  {
    id: 'mob-cossack',
    name: 'Deep Cossack Squats (Alternating)',
    durationSeconds: 120,
    location: '🧘 Mobility',
    imagePath: '/exercises/mobility-cossack-squat.webp',
    cue: 'Sink slowly into one heel while pointing the opposite toes to the ceiling. Keep torso upright and pause 2s at end range each side.',
    formCues: [
      'Keep working heel completely planted flat; track knee directly over 2nd–3rd toe.',
      'Extend trail leg fully with toes vertical to load adductors and medial hamstrings.',
      'Use light doorframe/kettlebell counterbalance if torso pitches forward.',
    ],
    science: {
      primaryFocus: 'End-Range Adductor Strength, Lateral Hip & Ankle Integration',
      whyOptimal:
        'Loaded end-range lateral squatting maintains wide-stance stemming capacity for alpine rock dihedrals and stabilizes frontal-plane hip mechanics over uneven scree.',
      pubmedCitations: [
        {
          authorsYear: 'Behm et al. (2016)',
          journal: 'Appl Physiol Nutr Metab',
          finding:
            'Dynamic full-ROM end-range loading preserves force production across lengthened hip adductors while improving joint mobility.',
        },
      ],
    },
  },
  {
    id: 'mob-couch',
    name: 'Half-Kneeling Couch Stretch',
    durationSeconds: 120,
    sideNote: '1:00 per side — switch at halfway chime',
    location: '🧘 Mobility',
    imagePath: '/exercises/mobility-couch-stretch.webp',
    cue: 'Back shin up against wall or plyo box, squeeze glute on kneeling side, keep ribs down to unlock hip flexors after desk/uni hours.',
    formCues: [
      'Tuck pelvis into posterior tilt (squeeze trailing glute) BEFORE leaning torso upright.',
      'Keep lower ribs stacked over pelvis; never over-arch the lower back.',
      'Hold 60 seconds per side cleanly, breathing slowly through the nose.',
    ],
    science: {
      primaryFocus: 'Iliopsoas & Rectus Femoris Length / Anterior Pelvic Decompression',
      whyOptimal:
        'Long university desk hours shorten hip flexors, pulling the pelvis anterior and inhibiting glute extension power during uphill trail climbs and steep step-ups.',
      pubmedCitations: [
        {
          authorsYear: 'Wakefield et al. (2015)',
          journal: 'J Bodyw Mov Ther',
          finding:
            'Targeted hip-flexor lengthening paired with gluteal activation restores neutral stride hip extension and reduces lumbar shear.',
        },
      ],
    },
  },
  {
    id: 'mob-ankle',
    name: 'Wall Ankle Dorsiflexion Mobilization',
    durationSeconds: 180,
    sideNote: '90s per side — switch at halfway chime',
    location: '🧘 Mobility',
    imagePath: '/exercises/mobility-ankle-dorsiflexion.webp',
    cue: 'Drive knee directly over 2nd–3rd toe toward wall while keeping heel firmly planted. Essential for steep cramponing and slab footwork.',
    formCues: [
      'Anchor heel firmly into floor—stop forward knee glide the instant heel begins to lift.',
      'Aim kneecap straight past 2nd/3rd toe to avoid medial arch collapse.',
      'Pulse gently 2s forward, 1s relax for 90s per ankle.',
    ],
    science: {
      primaryFocus: 'Talocrural Posterior Glide & Soleus/Achilles Lengthening',
      whyOptimal:
        'Stiff B2/B3 mountaineering boots restrict ankle flex; maximizing physiological dorsiflexion ROM is essential for flat-footing steep snow/ice in crampons (French technique) and trusting smears on granite slabs.',
      pubmedCitations: [
        {
          authorsYear: 'Hoch et al. (2012)',
          journal: 'J Athl Train',
          finding:
            'Weight-bearing lunge ankle mobilization significantly improves dorsiflexion ROM and reduces knee-valgus compensation under load.',
        },
      ],
    },
  },
  {
    id: 'mob-thoracic',
    name: 'Thoracic Bench Extensions + Passive Bar Hang',
    durationSeconds: 60,
    location: '🧘 Mobility',
    imagePath: '/exercises/mobility-thoracic-hang.webp',
    cue: '30s upper-back extension over plyo box edge with elbows overhead, then 30s relaxed passive hang on pull-up bar to decompress shoulders.',
    formCues: [
      'First 30s: Rest elbows on box/couch, keep ribs tucked, exhale as upper chest sinks toward floor.',
      'Next 30s: Full shoulder-width passive hang on bar with relaxed lats and steady nasal exhales.',
      'Zero sharp anterior shoulder pinching—widen grip slightly if needed.',
    ],
    science: {
      primaryFocus: 'Thoracic Extension ROM & Subacromial Glenohumeral Space',
      whyOptimal:
        'Counters climbing-induced rounded kyphosis ("climber’s posture") and pack-strap compression, opening subacromial clearance for overhead ice-axe swings and Moonboard reaches.',
      pubmedCitations: [
        {
          authorsYear: 'Rose & Cole (2021)',
          journal: 'Sports Health',
          finding:
            'Thoracic extension mobility directly governs scapular upward rotation and lowers overhead impingement risk in climbers.',
        },
      ],
    },
  },
];

export const DEFAULT_TRAINING_PLAN: TrainingPlan = {
  id: 'phase-1-aerobic-tendon-foundation',
  planName: 'Phase 1: Aerobic, Tendon & Home Hangboard Foundation',
  phase: 'Phase 1 (Months 1–4)',
  updatedAt: '2026-12-08-v3',
  notes:
    'Calibrated for M/20yo/183cm/68kg (V5–V6 Moonboard) splitting finger loading cleanly onto Home Hangboard (Tue MaxHangs + Fri 7:3 Repeaters, ≥48h from Mon Moonboard) so 100% of Flow Climbing time drives climbing skill, 4×4s, ARCing, and lower/pull strength.',
  days: {
    mon: {
      dayKey: 'mon',
      dayLabel: 'Mon',
      title: 'Moonboard Power + Flow Gym Strength',
      category: 'Bouldering + Strength',
      durationMinutes: 75,
      hrTarget: 'Max quality • Full 3–4 min Moonboard rests',
      coachingCues: [
        'Zero hangboarding at Flow today—preserve 100% finger freshness for 35 min of crisp V5–V6 Moonboard power.',
        'Keep strict 3–4 min rests between limit Moonboard burns; terminate power block before form drops.',
        'Weighted box step-ups build Latvia flat-land vertical ascent torque—drive exclusively through top heel.',
      ],
      exercises: [
        {
          id: 'mon-moonboard',
          name: 'Moonboard / Limit Bouldering (35 min)',
          sets: 4,
          reps: '3–4 hard burns @ V5–V6',
          restSeconds: 180,
          metricMode: 'bodyweight',
          location: '🧗 Flow Climbing',
          imagePath: '/exercises/moonboard-limit.webp',
          cue: 'Full 3–4 min rest between hard attempts. Prioritize crisp tension and high-foot lock-offs.',
          formCues: [
            'Engage scapulae and drive toes actively into footholds before initiating deadpoints.',
            'Keep hips close to the 40° board through oblique/anterior-chain bracing.',
            'Stop the 35-min limit block while contact strength still feels explosive.',
          ],
          science: {
            primaryFocus: 'Neural Recruitment, Rate of Force Development & High-Tension Lock-Offs',
            whyOptimal:
              'With finger max-strength moved to Tuesday’s Home Hangboard session, Mon Flow Climbing maximizes neurological climbing power without overlapping tendon fatigue.',
            pubmedCitations: [
              {
                authorsYear: 'Levernier & Laffaye (2019)',
                journal: 'J Strength Cond Res',
                pmid: '29016473',
                finding:
                  'Elite bouldering performance separates from lower grades via explosive rate of force development (RFD) and maximal finger flexor peak force rather than endurance alone.',
              },
            ],
          },
        },
        {
          id: 'mon-stepups',
          name: 'Weighted Box Step-Ups (40–50 cm box)',
          sets: 3,
          reps: '10 / leg',
          restSeconds: 90,
          metricMode: 'weight',
          defaultWeightKg: 16,
          location: '🧗 Flow Climbing',
          imagePath: '/exercises/weighted-box-step-up.webp',
          cue: 'Hold DBs/KBs at sides. Drive strictly through the top heel; lower under 2s control with zero trailing bounce.',
          formCues: [
            'Keep knee aligned over 2nd–3rd toe; avoid inward knee collapse.',
            'Flex ankle of trailing foot ("toes up") at the bottom so calf cannot bounce you upward.',
            'Control a smooth 2-second lowering phase to train eccentric stair-descent stability.',
          ],
          science: {
            primaryFocus: 'Unilateral Concentric Ascent Power & Eccentric Step-Down Control',
            whyOptimal:
              'Latvia lacks alpine vertical relief; knee-high weighted box step-ups replicate the exact hip/knee joint torques of multi-hour Mont Blanc/Gran Paradiso hut ascents and pack carries.',
            pubmedCitations: [
              {
                authorsYear: 'Pocecco et al. / Univ. Innsbruck (2023)',
                journal: 'Int J Environ Res Public Health',
                pmid: '37048038',
                finding:
                  'Prolonged downhill/steep unilateral quad loading impairs sensorimotor foot-ground control independently of aerobic fatigue—making specific unilateral quad strength vital for alpine safety.',
              },
            ],
          },
        },
        {
          id: 'mon-pullups',
          name: 'Weighted Pull-Ups',
          sets: 4,
          reps: '4–5 reps',
          restSeconds: 120,
          metricMode: 'weight',
          defaultWeightKg: 15,
          location: '🧗 Flow Climbing',
          imagePath: '/exercises/weighted-pull-up.webp',
          cue: 'Dead-hang start, depress scapulae, pull chest to bar, 2s controlled lowering (2 min rest).',
          formCues: [
            'Initiate each rep with scapular depression before bending elbows.',
            'Keep ribcage stacked over pelvis (subtle hollow body) without kipping knees.',
            'Pause briefly at top with collarbones near bar, lower under full 2s control.',
          ],
          science: {
            primaryFocus: 'Maximal Relative Upper-Body Pulling Force (68 kg Frame)',
            whyOptimal:
              'Low-rep heavy weighted pull-ups (4–5 reps) build maximal latissimus & brachioradialis force without adding unnecessary sarcoplasmic mass on a lean 68 kg mountaineering frame.',
            pubmedCitations: [
              {
                authorsYear: 'Vigouroux et al. / Levernier & Laffaye (2019)',
                journal: 'J Strength Cond Res',
                pmid: '29016473',
                finding:
                  'Relative upper-body pulling strength-to-mass ratio and explosive pull power directly support steep bouldering lock-offs and steep alpine mixed moves.',
              },
            ],
          },
        },
        {
          id: 'mon-ring-pushups',
          name: 'Gymnastic Ring Push-Ups',
          sets: 3,
          reps: '10–12 reps',
          restSeconds: 60,
          metricMode: 'bodyweight',
          location: '🧗 Flow Climbing',
          imagePath: '/exercises/ring-push-up.webp',
          cue: 'Neutral plank spine, turn rings slightly outward at lockout (60s rest).',
          formCues: [
            'Keep elbows ~45° from ribs during descent; avoid flaring shoulders to 90°.',
            'Press away to full serratus protraction and subtle ring turn-out at top.',
            'Maintain rigid glute/core brace—zero lumbar sag.',
          ],
          science: {
            primaryFocus: 'Antagonist Pressing Balance & Scapular Serratus Stabilization',
            whyOptimal:
              'Heavy bouldering overdevelops internal rotators (lats/pecs). Unstable ring push-ups strengthen the serratus anterior and rotator cuff stabilizers to prevent climber impingement and brace ice-axe/pole thrusts.',
            pubmedCitations: [
              {
                authorsYear: 'Rose & Cole / Climbing Shoulder Antagonist Review (2021)',
                journal: 'Sports Health',
                finding:
                  'Balanced antagonist pushing and scapular protraction training offsets anterior humeral glide from high-volume bouldering and overhead reaching.',
              },
            ],
          },
        },
      ],
    },
    tue: {
      dayKey: 'tue',
      dayLabel: 'Tue',
      title: 'Home Hangboard MaxHangs + Zone 2 Trail Run',
      category: 'Zone 2 Trail Run',
      durationMinutes: 55,
      hrTarget: 'Home 12m MaxHangs → 135–152 bpm Nasal Trail',
      coachingCues: [
        'Complete 12-min Home Hangboard MaxHangs fresh before heading out for your forest run.',
        'At least 48h sits before Thu 4×4 climbing and 24h after Mon Moonboard—finger loading stays crisp and injury-free.',
        'Zone 2 trail run stays strictly 135–152 bpm nasal breathing; walk briskly if HR drifts past 152.',
      ],
      exercises: [
        {
          id: 'tue-home-maxhangs',
          name: 'Home Hangboard MaxHangs (85–90% MVC)',
          sets: 5,
          reps: '10s half-crimp @ 18–20 mm (3m rest)',
          restSeconds: 180,
          metricMode: 'weight',
          defaultWeightKg: 10,
          location: '🏠 Home Hangboard',
          hangboardPreset: 'maxhangs',
          imagePath: '/exercises/half-crimp-hangboard.webp',
          cue: '12-min home micro-session: 3 min progressive sub-max warm-up hangs, then 4–5 × 10s half-crimp at 85–90% MVC with full 3:00 rest.',
          formCues: [
            '90° flexion at middle PIP joints, flat/open thumb beside index finger (never full-crimp thumb wrap).',
            'Pack shoulders down and slightly back—avoid hanging passively on shoulder ligaments.',
            'Leave 1–2 seconds in the tank on every 10s rep; stop immediately if form opens.',
          ],
          science: {
            primaryFocus: 'Flexor Digitorum Profundus (FDP) Peak Force & Tendon Collagen Cross-Linking',
            whyOptimal:
              'Brief 10s high-intensity isometric hangs with 3-minute full recovery maximize motor-unit recruitment and collagen synthesis signaling while creating virtually zero peripheral lactate fatigue before your Zone 2 run.',
            pubmedCitations: [
              {
                authorsYear: 'Levernier & Laffaye (2019)',
                journal: 'J Strength Cond Res',
                pmid: '29016473',
                finding:
                  'Maximal isometric finger-flexor hangs sharply boost peak force and rate of force development (RFD) across half-crimp and slope grips.',
              },
              {
                authorsYear: 'López-Rivera & González-Badillo (2012)',
                journal: 'J Hum Kinet',
                pmid: '23096062',
                finding:
                  'Heavy 10-second maximal hangs on ~15–20 mm edges with 3-minute rests produce superior finger strength gains with lower total volume than high-fatigue protocols.',
              },
              {
                authorsYear: 'Baar (2017 / Tendon Mechanobiology)',
                journal: 'Sports Med (PMC9039162)',
                finding:
                  'Short ~10-minute heavy isometric tendon loading bouts maximize cellular mechanotransduction and collagen synthesis before tendon cells become refractory.',
              },
            ],
          },
        },
        {
          id: 'tue-z2-run',
          name: 'Zone 2 Forest Singletrack Trail Run',
          sets: 1,
          reps: '40–45 min continuous @ 135–152 bpm',
          restSeconds: 60,
          metricMode: 'distance_hr',
          location: '🌲 Trail',
          imagePath: '/exercises/zone2-trail-run.webp',
          cue: 'Strict nasal-breathing pace on soft pine needles/dirt trails. Log distance (km) and Avg HR.',
          formCues: [
            'Land softly on midfoot directly under hips; avoid over-striding downhill or flat.',
            'Compact ~170+ spm cadence with gentle forward lean from the ankles.',
            'Strict nasal inhale/exhale check—if forced to gasp through mouth, drop pace immediately.',
          ],
          science: {
            primaryFocus: 'Mitochondrial Biogenesis, Stroke Volume & Fat Oxidation',
            whyOptimal:
              'A polarized ~80/20 endurance distribution locks easy runs strictly below lactate threshold 1 (135–152 bpm), building all-day alpine aerobic capacity without impairing Tuesday/Thursday climbing recovery.',
            pubmedCitations: [
              {
                authorsYear: 'Seiler & Kjerland (2006)',
                journal: 'Scand J Med Sci Sports',
                pmid: '16430681',
                finding:
                  'Polarized training placing ~75–80% of endurance volume in low-intensity Zone 1–2 optimizes VO2max and autonomic recovery without overtraining.',
              },
              {
                authorsYear: 'Muñoz et al. (2014)',
                journal: 'Int J Sports Physiol Perform',
                pmid: '23752040',
                finding:
                  'Greater time accumulated strictly below ventilatory threshold 1 produces superior endurance performance gains in recreational/sub-elite runners.',
              },
            ],
          },
        },
      ],
    },
    wed: {
      dayKey: 'wed',
      dayLabel: 'Wed',
      title: 'Full Rest + Tendon & Fueling Reset',
      category: 'Rest + Mobility',
      durationMinutes: 10,
      hrTarget: 'Off-Feet Recovery • 115–135 g Protein',
      coachingCues: [
        'True finger pulley and CNS adaptation happens off the wall today—zero sneaky climbing.',
        'At 68 kg / 183 cm, maintain slight fueling surplus or steady maintenance with 115–135 g protein.',
        'Complete the 10-minute Guided Mobility Flow below to keep hips and ankles supple.',
      ],
      exercises: [
        {
          id: 'wed-recovery-walk',
          name: 'Active Recovery Walk + Fueling Check',
          sets: 1,
          reps: '20 min easy walk + 115–135g protein',
          restSeconds: 60,
          metricMode: 'duration',
          location: '🧘 Mobility',
          imagePath: '/exercises/mobility-thoracic-hang.webp',
          cue: 'Easy flat walk between uni/work plus 8h sleep and hydration.',
          formCues: [
            'Distribute 115–135 g protein across 3–4 meals (~30–35 g/meal).',
            'Keep steps completely conversational and zero impact.',
            'Finish the 10-min Guided Mobility Flow before sleep.',
          ],
          science: {
            primaryFocus: 'Tendon Remodeling Window & Autonomic Parasympathetic Rebound',
            whyOptimal:
              'Collagen turnover peaks 24–36h post-MaxHang. Full rest between Tue MaxHangs and Thu 4×4 Circuits ensures tendon stiffness improves without overuse tendinopathy.',
            pubmedCitations: [
              {
                authorsYear: 'Baar (2017 / Tendon Mechanobiology)',
                journal: 'Sports Med (PMC9039162)',
                finding:
                  'Spacing heavy tendon loading sessions by 24–48+ hours allows net positive collagen synthesis to exceed degradation.',
              },
            ],
          },
        },
      ],
    },
    thu: {
      dayKey: 'thu',
      dayLabel: 'Thu',
      title: '4×4 Boulder Circuits + Eccentric Legs & Core',
      category: 'Climbing Stamina',
      durationMinutes: 75,
      hrTarget: '4:00 strict rest between 4×4 rounds',
      coachingCues: [
        'Pick 4 boulders at ~70–80% flash grade (V3–V4) and climb all 4 back-to-back with zero rest between problems.',
        'Hit the 4:00 rest timer immediately after problem #4; breathe deeply and shake out actively.',
        'Follow with 3s-eccentric Bulgarian Split Squats & Single-Leg RDLs to armor knees for alpine descents.',
      ],
      exercises: [
        {
          id: 'thu-4x4',
          name: '4×4 Boulder Circuits (~70–80% Flash)',
          sets: 4,
          reps: '4 boulders back-to-back (4:00 rest)',
          restSeconds: 240,
          metricMode: 'bodyweight',
          location: '🧗 Flow Climbing',
          imagePath: '/exercises/boulder-4x4-arc.webp',
          cue: 'Climb 4 sub-max boulders smoothly without stopping, then take full 4:00 rest × 4 rounds.',
          formCues: [
            'Climb efficiently with straight arms and early hip twists rather than over-gripping.',
            'Step straight onto the next boulder after downclimbing/dropping off; only rest after boulder #4.',
            'Keep breathing rhythm steady even as forearm pump climbs to 7–8/10 in round 4.',
          ],
          science: {
            primaryFocus: 'Anaerobic Glycolytic Power-Endurance & Phosphocreatine Clearance',
            whyOptimal:
              'Addresses your primary limiter: intermittent high-intensity 4×4 circuits raise forearm lactate tolerance and speed phosphocreatine resynthesis between cruxes on long alpine pitches.',
            pubmedCitations: [
              {
                authorsYear: 'Rokowski et al. (2021)',
                journal: 'Biology (Basel)',
                pmid: '33938380',
                finding:
                  'Climbing intermittent endurance depends heavily on anaerobic power, glycolytic capacity, and rapid recovery kinetics across repeated steep sequences.',
              },
            ],
          },
        },
        {
          id: 'thu-bss',
          name: 'Bulgarian Split Squats (3s Slow Eccentric)',
          sets: 3,
          reps: '8 / leg (3-1-1 tempo)',
          restSeconds: 90,
          metricMode: 'weight',
          defaultWeightKg: 14,
          location: '🧗 Flow Climbing',
          imagePath: '/exercises/bulgarian-split-squat.webp',
          cue: 'Count "1001, 1002, 1003" lowering slowly into deep knee flexion; drive powerfully out of bottom.',
          formCues: [
            'Keep 85–90% of bodyweight through the front midfoot/heel; rear foot merely balances on bench.',
            'Allow front shin to angle slightly forward over toes with slight forward torso lean.',
            'Lower for a strict 3 seconds on every single rep—zero bouncing out of the hole.',
          ],
          science: {
            primaryFocus: 'Eccentric Quadriceps Braking Capacity & Knee Joint Sensorimotor Control',
            whyOptimal:
              'Slow 3-second eccentric unilateral loading builds the exact eccentric braking resilience needed during 1,500m+ alpine descents from Mont Blanc & Gran Paradiso.',
            pubmedCitations: [
              {
                authorsYear: 'Pocecco et al. / Univ. Innsbruck (2023)',
                journal: 'Int J Environ Res Public Health',
                pmid: '37048038',
                finding:
                  'Prolonged eccentric downhill hiking causes measurable sensorimotor deficits in knee/foot control independent of cardiovascular fatigue; slow-eccentric resistance builds specific protection.',
              },
            ],
          },
        },
        {
          id: 'thu-sl-rdl',
          name: 'Single-Leg Romanian Deadlifts',
          sets: 3,
          reps: '8 / leg',
          restSeconds: 90,
          metricMode: 'weight',
          defaultWeightKg: 16,
          location: '🧗 Flow Climbing',
          imagePath: '/exercises/single-leg-rdl.webp',
          cue: 'Hinge cleanly from hip keeping pelvis square; push rear heel back into horizontal T-line.',
          formCues: [
            'Keep big toe, little toe, and heel pinned to floor ("tripod foot") to train ankle proprioception.',
            'Prevent trailing hip from opening upward—keep belt line parallel to floor.',
            'Maintain micro-bend in stance knee and neutral lumbar spine.',
          ],
          science: {
            primaryFocus: 'Posterior Chain Symmetry, Gluteus Medius & Ankle Proprioception',
            whyOptimal:
              'Trains dynamic single-leg pelvic & ankle stabilization on uneven moraines, glacier snowbridges, and steep Latvian sand/root descents.',
            pubmedCitations: [
              {
                authorsYear: 'Pocecco et al. / Univ. Innsbruck (2023)',
                journal: 'Int J Environ Res Public Health',
                pmid: '37048038',
                finding:
                  'Maintained proprioceptive balance and hamstring/glute control counteract downhill sensorimotor fatigue and lower ankle-roll risk on technical terrain.',
              },
            ],
          },
        },
        {
          id: 'thu-core',
          name: 'Hanging Leg Raises + Plank Walkouts',
          sets: 3,
          reps: '10 raises + 30s walkout',
          restSeconds: 60,
          metricMode: 'bodyweight',
          location: '🧗 Flow Climbing',
          imagePath: '/exercises/hanging-leg-raise-plank.webp',
          cue: 'Posterior pelvic tilt at top of leg raises, followed immediately by 30s anti-extension plank walkouts.',
          formCues: [
            'Initiate leg raises by curling tailbone upward rather than swinging torso.',
            'Keep straight knees on raises (or tuck cleanly if hip flexors cramp) with 2s controlled descent.',
            'During plank walkouts, lock glutes and ribs down—zero lower back arch.',
          ],
          science: {
            primaryFocus: 'Anterior-Chain Climbing Tension & Thoracolumbar Pack Stiffness',
            whyOptimal:
              'Links feet to steep overhanging holds without cutting loose AND maintains spinal stiffness under a 12–18 kg mountaineering pack over 8–12h days.',
            pubmedCitations: [
              {
                authorsYear: 'Saeterbakken et al. (2019)',
                journal: 'Front Physiol',
                finding:
                  'High-tension core and isometric trunk stiffness transfer limb force efficiently during overhanging climbing and loaded alpine carriage.',
              },
            ],
          },
        },
      ],
    },
    fri: {
      dayKey: 'fri',
      dayLabel: 'Fri',
      title: 'Home Hangboard 7:3 Repeaters + 10m Mobility',
      category: 'Rest + Mobility',
      durationMinutes: 22,
      hrTarget: 'Home 12m Repeaters (Sub-Max) + 10m Mobility',
      coachingCues: [
        'Short 12-minute Home Hangboard 7:3 repeater micro-session at controlled sub-maximal load.',
        'Builds local forearm capillarization and tendon durability ≥48h away from Mon Moonboard.',
        'Follow immediately with the 10-minute Guided Mobility Flow so legs feel fresh for Saturday hills/dunes.',
      ],
      exercises: [
        {
          id: 'fri-home-repeaters',
          name: 'Home Hangboard 7:3 Repeaters',
          sets: 2,
          reps: '6 reps × 7s hang / 3s rest (3m set rest)',
          restSeconds: 180,
          metricMode: 'weight',
          defaultWeightKg: 0,
          location: '🏠 Home Hangboard',
          hangboardPreset: 'repeaters',
          imagePath: '/exercises/half-crimp-hangboard.webp',
          cue: 'Controlled sub-max load (~70–75% MVC / bodyweight or light pull-off). Focus on crisp half-crimp and tendon health.',
          formCues: [
            'Keep 90° PIP half-crimp consistent through rep 6—reduce load if grip unravels.',
            'Use the 3s rest strictly to chalk/reset fingers without shaking out violently.',
            'Leave 2–3 reps in reserve per set so Saturday/Sunday climbing stays fresh.',
          ],
          science: {
            primaryFocus: 'Forearm Microvascular Capillarization & Cyclic Tendon Endurance',
            whyOptimal:
              '7:3 intermittent repeaters create rhythmic occlusion-reperfusion cycles that stimulate forearm oxidative adaptation and cyclic tendon resilience in just 12 minutes at home.',
            pubmedCitations: [
              {
                authorsYear: 'Fryer et al. (2016)',
                journal: 'Eur J Appl Physiol',
                pmid: '27255506',
                finding:
                  'Intermittent forearm contractions train tissue oxygen extraction and faster microvascular re-oxygenation kinetics in rock climbers.',
              },
              {
                authorsYear: 'López-Rivera & González-Badillo (2012/2019)',
                journal: 'J Hum Kinet',
                pmid: '23096062',
                finding:
                  'Combining maximal hangs (Tue) with sub-maximal intermittent repeaters (Fri) develops both peak force and local forearm stamina.',
              },
            ],
          },
        },
        {
          id: 'fri-mobility-prep',
          name: 'Hydration + Carb Top-Up + 10m Mobility',
          sets: 1,
          reps: '10 min mobility + 115–135g protein',
          restSeconds: 60,
          metricMode: 'duration',
          location: '🧘 Mobility',
          imagePath: '/exercises/mobility-ankle-dorsiflexion.webp',
          cue: 'Top up carbs and electrolytes ahead of Saturday’s 60–90 min trail/hill/dune block.',
          formCues: [
            'Run the full 10-minute Guided Mobility Flow immediately after your repeaters.',
            'Give extra focus to wall ankle dorsiflexion (90s/side) before Saturday hills.',
            'Protect 8+ hours sleep tonight.',
          ],
          science: {
            primaryFocus: 'Glycogen Supercompensation & Ankle/Hip Preparation',
            whyOptimal:
              'Lowers lower-leg stiffness prior to Saturday’s hilly Zone 2 load while preserving daily protein synthesis on a lean 68 kg frame.',
            pubmedCitations: [
              {
                authorsYear: 'Hoch et al. (2012)',
                journal: 'J Athl Train',
                finding:
                  'Weight-bearing ankle dorsiflexion drills restore joint glide and lower strain before hill/trail running.',
              },
            ],
          },
        },
      ],
    },
    sat: {
      dayKey: 'sat',
      dayLabel: 'Sat',
      title: 'Long Zone 2 Trail / Flat-Land Hill & Dune Sim',
      category: 'Zone 2 Trail Run',
      durationMinutes: 75,
      hrTarget: '135–152 bpm • Hike hills/sand if HR > 152',
      coachingCues: [
        'Rotate weekly between Sigulda ravines, Ogre Blue Hills (Zilie kalni), or Jūrmala soft sand dunes.',
        'On steep climbs or deep sand, shift cleanly into brisk alpine hiking stride to cap HR inside 135–152 bpm.',
        'Practice quiet, controlled downhill strides to reinforce Thursday’s eccentric leg work.',
      ],
      exercises: [
        {
          id: 'sat-long-z2',
          name: 'Long Zone 2 Trail / Sigulda / Ogre / Jūrmala Dunes',
          sets: 1,
          reps: '60–90 min @ 135–152 bpm',
          restSeconds: 60,
          metricMode: 'distance_hr',
          location: '🌲 Trail',
          imagePath: '/exercises/zone2-trail-run.webp',
          cue: 'Log total distance (km) and Avg HR. Stay strictly aerobic; power-hike steep slopes.',
          formCues: [
            'Shorten stride on Sigulda climbs and Jūrmala sand—use strong glute push-off rather than bouncing.',
            'Keep nasal breathing unbroken across the entire 60–90 min duration.',
            'Descend with quick light cadence and soft knees to spare patellar tendons.',
          ],
          science: {
            primaryFocus: 'Extended Aerobic Base, Capillary Density & Specific Uphill Economy',
            whyOptimal:
              'Latvia’s sand dunes and short steep ravines create high muscular recruitment per step at low cardiovascular strain, bridging flat-land trails toward 1,000m+ alpine approaches.',
            pubmedCitations: [
              {
                authorsYear: 'Seiler & Kjerland (2006)',
                journal: 'Scand J Med Sci Sports',
                pmid: '16430681',
                finding:
                  'Extended low-intensity Zone 2 sessions drive maximal peripheral mitochondrial adaptations with minimal sympathetic stress.',
              },
              {
                authorsYear: 'Muñoz et al. (2014)',
                journal: 'Int J Sports Physiol Perform',
                pmid: '23752040',
                finding:
                  'Volume accumulated strictly inside Zone 2 correlates directly with endurance race and long-duration efficiency.',
              },
            ],
          },
        },
      ],
    },
    sun: {
      dayKey: 'sun',
      dayLabel: 'Sun',
      title: 'Technical Slab Drills + 20–25m ARC Traverse',
      category: 'Climbing Stamina',
      durationMinutes: 60,
      hrTarget: '3–4/10 Forearm Pump (Continuous Aerobic)',
      coachingCues: [
        'First 35 min: silent-feet technical bouldering & slab balance drills—zero cutting feet.',
        'Finish with 20–25 min continuous easy ARC traversing (3–4/10 pump) to build forearm microvascular capillarity.',
        'Keep intensity sub-threshold; step off briefly only if pump crosses 5/10.',
      ],
      exercises: [
        {
          id: 'sun-slab',
          name: 'Technical Slab & Footwork Drills (35 min)',
          sets: 3,
          reps: '10–12 min silent-feet blocks',
          restSeconds: 90,
          metricMode: 'bodyweight',
          location: '🧗 Flow Climbing',
          imagePath: '/exercises/boulder-4x4-arc.webp',
          cue: 'Silent feet, hover-hand drills, and high-step rock-overs. Zero power straining.',
          formCues: [
            'Place each toe silently once with zero readjustment ("sticky feet").',
            'Drop heels low on smears to maximize rubber contact friction.',
            'Keep torso centered over feet rather than pulling up with tired biceps.',
          ],
          science: {
            primaryFocus: 'Movement Economy, Foot-Precision & Low-Energy Technical Climbing',
            whyOptimal:
              'Reduces upper-body metabolic cost per vertical meter—critical when climbing exposed granite ridges in heavy boots or tired late in an alpine day.',
            pubmedCitations: [
              {
                authorsYear: 'Fryer et al. (2016)',
                journal: 'Eur J Appl Physiol',
                pmid: '27255506',
                finding:
                  'Technical economy plus superior forearm oxygen kinetics separates high-performing climbers under sustained load.',
              },
            ],
          },
        },
        {
          id: 'sun-arc',
          name: 'Continuous Low-Pump ARC Traverse',
          sets: 1,
          reps: '20–25 min continuous (3–4/10 pump)',
          restSeconds: 120,
          metricMode: 'duration',
          location: '🧗 Flow Climbing',
          imagePath: '/exercises/boulder-4x4-arc.webp',
          cue: 'Stay on jugs/easy edges continuously for 20–25 min; shake each hand every 3–4 moves.',
          formCues: [
            'Maintain straight arms between moves so skeleton carries bodyweight.',
            'Turn hips close to the wall on every reach and keep breathing calmly.',
            'Target mild 3–4/10 warm forearm flush—never push into redline pump.',
          ],
          science: {
            primaryFocus: 'Forearm Flexor Oxidative Capacity & Microvascular Capillarization',
            whyOptimal:
              'Sustained low-intensity ARC traversing induces VEGF-mediated capillary growth in forearm flexors, slashing oxygen resaturation time (O₂HTR) during mid-pitch stances.',
            pubmedCitations: [
              {
                authorsYear: 'Fryer et al. (2017)',
                journal: 'Int J Sports Physiol Perform',
                pmid: '28753391',
                finding:
                  'NIRS-measured forearm flexor oxidative capacity (tissue O₂ resaturation half-time, O₂HTR) strongly predicts climbing performance (R² = 0.53) via microvascular capillarization.',
              },
              {
                authorsYear: 'Fryer et al. (2016)',
                journal: 'Eur J Appl Physiol',
                pmid: '27255506',
                finding:
                  'Enhanced forearm microvascular filtration and muscle oxygenation enable rapid recovery between sustained climbing holds.',
              },
            ],
          },
        },
      ],
    },
  },
};

const EXERCISE_METADATA_BY_ID: Record<string, Partial<Exercise>> = {};
for (const dayKey of Object.keys(DEFAULT_TRAINING_PLAN.days) as Array<
  keyof typeof DEFAULT_TRAINING_PLAN.days
>) {
  for (const ex of DEFAULT_TRAINING_PLAN.days[dayKey].exercises) {
    EXERCISE_METADATA_BY_ID[ex.id] = {
      location: ex.location,
      imagePath: ex.imagePath,
      formCues: ex.formCues,
      science: ex.science,
      hangboardPreset: ex.hangboardPreset,
    };
  }
}

function normalizeDiagramPath(path?: string): string | undefined {
  if (!path) return undefined;
  return path.replace(/\.png$/i, '.webp');
}

export function resolveExerciseMetadata(exercise: Exercise): Exercise {
  const normalizedInputPath = normalizeDiagramPath(exercise.imagePath);
  const byId = EXERCISE_METADATA_BY_ID[exercise.id];
  if (byId) {
    return {
      ...exercise,
      location: exercise.location ?? byId.location,
      imagePath: normalizedInputPath ?? byId.imagePath,
      formCues:
        exercise.formCues && exercise.formCues.length > 0 ? exercise.formCues : byId.formCues,
      science: exercise.science ?? byId.science,
      hangboardPreset: exercise.hangboardPreset ?? byId.hangboardPreset,
    };
  }

  // Name-based intelligent fallback for AI-imported custom plans
  const lower = exercise.name.toLowerCase();
  let location: ExerciseLocation = exercise.location ?? '🧗 Flow Climbing';
  let imagePath = normalizedInputPath ?? '/exercises/moonboard-limit.webp';
  let formCues = exercise.formCues;
  let science: ExerciseScience | undefined = exercise.science;
  let hangboardPreset = exercise.hangboardPreset;

  if (lower.includes('hangboard') || lower.includes('repeater') || lower.includes('maxhang')) {
    location = exercise.location ?? '🏠 Home Hangboard';
    imagePath = normalizedInputPath ?? '/exercises/half-crimp-hangboard.webp';
    hangboardPreset = hangboardPreset ?? (lower.includes('repeater') ? 'repeaters' : 'maxhangs');
    science = science ?? EXERCISE_METADATA_BY_ID['tue-home-maxhangs']?.science;
    formCues = formCues ?? EXERCISE_METADATA_BY_ID['tue-home-maxhangs']?.formCues;
  } else if (lower.includes('run') || lower.includes('zone 2') || lower.includes('dune') || lower.includes('hill') || lower.includes('hike') || lower.includes('pack')) {
    location = exercise.location ?? '🌲 Trail';
    imagePath = normalizedInputPath ?? '/exercises/zone2-trail-run.webp';
    science = science ?? EXERCISE_METADATA_BY_ID['tue-z2-run']?.science;
    formCues = formCues ?? EXERCISE_METADATA_BY_ID['tue-z2-run']?.formCues;
  } else if (lower.includes('step-up') || lower.includes('step up') || lower.includes('stair')) {
    imagePath = normalizedInputPath ?? '/exercises/weighted-box-step-up.webp';
    science = science ?? EXERCISE_METADATA_BY_ID['mon-stepups']?.science;
    formCues = formCues ?? EXERCISE_METADATA_BY_ID['mon-stepups']?.formCues;
  } else if (lower.includes('split squat') || lower.includes('bulgarian')) {
    imagePath = normalizedInputPath ?? '/exercises/bulgarian-split-squat.webp';
    science = science ?? EXERCISE_METADATA_BY_ID['thu-bss']?.science;
    formCues = formCues ?? EXERCISE_METADATA_BY_ID['thu-bss']?.formCues;
  } else if (lower.includes('rdl') || lower.includes('deadlift')) {
    imagePath = normalizedInputPath ?? '/exercises/single-leg-rdl.webp';
    science = science ?? EXERCISE_METADATA_BY_ID['thu-sl-rdl']?.science;
    formCues = formCues ?? EXERCISE_METADATA_BY_ID['thu-sl-rdl']?.formCues;
  } else if (lower.includes('pull-up') || lower.includes('pull up')) {
    imagePath = normalizedInputPath ?? '/exercises/weighted-pull-up.webp';
    science = science ?? EXERCISE_METADATA_BY_ID['mon-pullups']?.science;
    formCues = formCues ?? EXERCISE_METADATA_BY_ID['mon-pullups']?.formCues;
  } else if (lower.includes('push-up') || lower.includes('ring')) {
    imagePath = normalizedInputPath ?? '/exercises/ring-push-up.webp';
    science = science ?? EXERCISE_METADATA_BY_ID['mon-ring-pushups']?.science;
    formCues = formCues ?? EXERCISE_METADATA_BY_ID['mon-ring-pushups']?.formCues;
  } else if (lower.includes('leg raise') || lower.includes('plank') || lower.includes('core')) {
    imagePath = normalizedInputPath ?? '/exercises/hanging-leg-raise-plank.webp';
    science = science ?? EXERCISE_METADATA_BY_ID['thu-core']?.science;
    formCues = formCues ?? EXERCISE_METADATA_BY_ID['thu-core']?.formCues;
  } else if (lower.includes('4x4') || lower.includes('4×4') || lower.includes('arc') || lower.includes('slab') || lower.includes('crampon')) {
    imagePath = normalizedInputPath ?? '/exercises/boulder-4x4-arc.webp';
    science = science ?? EXERCISE_METADATA_BY_ID['sun-arc']?.science;
    formCues = formCues ?? EXERCISE_METADATA_BY_ID['sun-arc']?.formCues;
  } else if (lower.includes('mobility') || lower.includes('walk') || lower.includes('rest')) {
    location = exercise.location ?? '🧘 Mobility';
    imagePath = normalizedInputPath ?? '/exercises/mobility-thoracic-hang.webp';
    science = science ?? EXERCISE_METADATA_BY_ID['wed-recovery-walk']?.science;
    formCues = formCues ?? EXERCISE_METADATA_BY_ID['wed-recovery-walk']?.formCues;
  } else {
    science = science ?? EXERCISE_METADATA_BY_ID['mon-moonboard']?.science;
    formCues = formCues ?? EXERCISE_METADATA_BY_ID['mon-moonboard']?.formCues;
  }

  return {
    ...exercise,
    location,
    imagePath,
    formCues,
    science,
    hangboardPreset,
  };
}

export const DEFAULT_EXERCISE_HISTORY: Record<string, ExerciseHistoryEntry> = {
  'mon-moonboard': {
    exerciseId: 'mon-moonboard',
    lastLoadLabel: 'V5 benchmarks (4×3) • 35m crisp',
    lastNote: 'Sent 3× V5, 1× V6 project move; zero prior finger fatigue.',
    lastUpdatedAt: '2026-12-01',
  },
  'mon-stepups': {
    exerciseId: 'mon-stepups',
    lastLoadLabel: '16 kg (2×8 kg DBs) • 3×10/leg',
    lastNote: 'Clean 2s lowering, no trail-leg push-off.',
    lastUpdatedAt: '2026-12-01',
    weightKg: '16',
  },
  'mon-pullups': {
    exerciseId: 'mon-pullups',
    lastLoadLabel: '+15 kg • 4×5 reps',
    lastNote: 'Solid chest-to-bar lockout; ready for +17.5 kg next week.',
    lastUpdatedAt: '2026-12-01',
    weightKg: '15',
  },
  'mon-ring-pushups': {
    exerciseId: 'mon-ring-pushups',
    lastLoadLabel: 'BW • 3×11 reps',
    lastNote: 'Rings turned out at top, zero shoulder pinch.',
    lastUpdatedAt: '2026-12-01',
  },
  'tue-home-maxhangs': {
    exerciseId: 'tue-home-maxhangs',
    lastLoadLabel: '+10 kg • 5×10s (20mm half-crimp)',
    lastNote: '85–90% MVC, crisp 90° PIP flexion; 3:00 full rests.',
    lastUpdatedAt: '2026-12-02',
    weightKg: '10',
  },
  'tue-z2-run': {
    exerciseId: 'tue-z2-run',
    lastLoadLabel: '6.8 km • Avg 144 bpm',
    lastNote: '100% nasal breathing on soft forest loop after MaxHangs.',
    lastUpdatedAt: '2026-12-02',
    distanceKm: '6.8',
    avgHr: '144',
  },
  'thu-4x4': {
    exerciseId: 'thu-4x4',
    lastLoadLabel: '4×V3-V4 circuits • 4:00 rest',
    lastNote: 'Round 4 pump 7/10, completed all 16 boulders clean.',
    lastUpdatedAt: '2026-12-04',
  },
  'thu-bss': {
    exerciseId: 'thu-bss',
    lastLoadLabel: '14 kg KB • 3×8/leg (3s ecc)',
    lastNote: 'Deep knee tracking over toes, great quad burn.',
    lastUpdatedAt: '2026-12-04',
    weightKg: '14',
  },
  'thu-sl-rdl': {
    exerciseId: 'thu-sl-rdl',
    lastLoadLabel: '16 kg KB • 3×8/leg',
    lastNote: 'Left ankle stability much steadier than week 1.',
    lastUpdatedAt: '2026-12-04',
    weightKg: '16',
  },
  'thu-core': {
    exerciseId: 'thu-core',
    lastLoadLabel: 'BW • 3×10 raises + 30s',
    lastNote: 'Slow controlled eccentric on hanging leg raises.',
    lastUpdatedAt: '2026-12-04',
  },
  'fri-home-repeaters': {
    exerciseId: 'fri-home-repeaters',
    lastLoadLabel: 'BW (20mm) • 2×6 reps (7s/3s)',
    lastNote: 'Sub-max 7:3 repeaters felt snappy; 10m mobility right after.',
    lastUpdatedAt: '2026-12-05',
    weightKg: '0',
  },
  'sat-long-z2': {
    exerciseId: 'sat-long-z2',
    lastLoadLabel: '11.4 km • Avg 146 bpm (Ogre)',
    lastNote: 'Power-hiked steepest Zilie kalni climbs to cap HR at 150.',
    lastUpdatedAt: '2026-12-06',
    distanceKm: '11.4',
    avgHr: '146',
  },
  'sun-slab': {
    exerciseId: 'sun-slab',
    lastLoadLabel: '3×10 min silent-feet slabs',
    lastNote: 'Zero foot pops; practiced high-step mantels.',
    lastUpdatedAt: '2026-12-07',
  },
  'sun-arc': {
    exerciseId: 'sun-arc',
    lastLoadLabel: '22 min continuous traverse',
    lastNote: 'Sustained mild 3/10 forearm flush; smooth breathing.',
    lastUpdatedAt: '2026-12-07',
  },
};

export const FOUR_PILLARS_DATA: PillarReference[] = [
  {
    id: 'pillar-stamina',
    title: '1. Stamina & Aerobic Engine',
    badge: 'Primary Limiter',
    summary:
      'Build an all-day cardiovascular engine and forearm capillarity without torching Moonboard power.',
    bullets: [
      'Zone 2 Trail Runs locked strictly to 135–152 bpm (nasal breathing test). Walk steep grades if HR drifts higher.',
      'Home Hangboard 7:3 Repeaters (Fri) + 20–25 min ARC Traverses (Sun) expand forearm microvascular oxygen kinetics (O₂HTR).',
      '4×4 Boulder Circuits at 70–80% flash grade (4 min rest) build anaerobic glycolytic capacity.',
    ],
  },
  {
    id: 'pillar-strength',
    title: '2. Strength, Home Fingers & Flat-Land Prep',
    badge: '68 kg S2W Ratio',
    summary:
      'Separate finger strength onto the Home Hangboard (≥48h from Moonboard) so gym time builds movement & mountain legs.',
    bullets: [
      'Home Hangboard MaxHangs (Tue: 5×10s @ 85–90% MVC, 3m rest) boost FDP peak force & RFD in 12 min with zero gym wasted.',
      'Weighted Pull-Ups (4×4–5) & Ring Push-Ups build pulling/pressing reserve and shoulder balance.',
      'Weighted Box Step-Ups, 3s-eccentric Bulgarian Split Squats & Single-Leg RDLs protect knees on steep descents; rotate Sigulda, Ogre Blue Hills, and Jūrmala sand dunes.',
    ],
  },
  {
    id: 'pillar-mobility',
    title: '3. 10-Min Daily Mobility Script',
    badge: 'Every Day',
    summary:
      'Undo university/desk stiffness and unlock deep hip + ankle range for high-stepping in mountaineering boots.',
    bullets: [
      '90/90 Hip Switches (2:00) & Deep Cossack Squats (2:00) for open-hip rock & mixed climbing.',
      'Half-Kneeling Couch Stretch (1:00/side) to lengthen tight hip flexors.',
      'Wall Ankle Dorsiflexion (90s/side) + Thoracic Extensions/Passive Hang (1:00) for crampon flat-footing and overhead reach.',
    ],
  },
  {
    id: 'pillar-fueling',
    title: '4. Lean Fueling & Tendon Recovery',
    badge: '115–135 g/day',
    summary:
      'At 183 cm / 68 kg, you are already lean—never run a weight-loss deficit. Fuel performance and collagen repair.',
    bullets: [
      'Hit 115–135 g protein daily (1.7–2.0 g/kg) evenly across 3–4 meals to support tendon & muscle remodeling.',
      'Add carbs around Mon/Thu 75-min gym sessions and before Sat long trail runs.',
      'Protect Wed off-feet recovery and ≥48h finger spacing between Mon Moonboard, Tue MaxHangs, and Thu 4×4s.',
    ],
  },
];

export const DEFAULT_ROADMAP_PHASES: RoadmapPhase[] = [
  {
    id: 'phase-1',
    phaseNumber: 1,
    timeframe: 'Months 1–4',
    title: 'Aerobic & Tendon Foundation',
    subtitle: 'Home Hangboard spacing, Zone 2 base, and unilateral leg mechanics',
    focus: [
      'Run 2× 12-min Home Hangboard micro-sessions (Tue MaxHangs + Fri 7:3 Repeaters) ≥48h apart from Moonboard.',
      'Run 2× weekly Zone 2 trails (135–152 bpm) + 1× Sun ARC traverse for mitochondrial & capillary base.',
      'Establish clean 3s-eccentric split squats and 16–20 kg box step-ups without knee irritation.',
    ],
    milestones: [
      { id: 'p1-m1', label: 'Complete 4 consecutive weeks at 135–152 bpm nasal-breathing runs' },
      { id: 'p1-m2', label: '25-min continuous ARC traverse at ≤ 4/10 forearm pump' },
      { id: 'p1-m3', label: 'Weighted pull-up 4×5 with +17.5 kg & clean 5×10s home MaxHangs' },
      { id: 'p1-m4', label: '90% adherence to daily 10-min mobility script across a full month' },
    ],
  },
  {
    id: 'phase-2',
    phaseNumber: 2,
    timeframe: 'Months 5–8',
    title: 'Unilateral Strength & 4×4 Capacity',
    subtitle: 'Higher work density, weighted hill repeats, and V6–V7 power-endurance',
    focus: [
      'Extend Saturday runs to 90–120 min on Sigulda ravines / Ogre Blue Hills / Jūrmala sand.',
      'Progress 4×4 boulder circuits to higher density or short route-style circuits (6×4 or 30-move links).',
      'Progress Home Hangboard MaxHangs and 7:3 repeaters systematically while keeping 1–2 reps in reserve.',
    ],
    milestones: [
      { id: 'p2-m1', label: '90-min continuous Zone 2 trail/dune session with <5% cardiac drift' },
      { id: 'p2-m2', label: 'Clean 4×4 boulder circuit at ~80% flash grade with 3:30 rest' },
      { id: 'p2-m3', label: '3×8/leg Bulgarian split squats @ 20+ kg total load with 3s eccentric' },
      { id: 'p2-m4', label: 'First 15 km trail run or 600 m cumulative vertical in Sigulda' },
    ],
  },
  {
    id: 'phase-3',
    phaseNumber: 3,
    timeframe: 'Months 9–12',
    title: 'Alpine Muscular Endurance',
    subtitle: 'Heavy pack tolerance, stair/hill repeats, and 30–45 min loaded step-ups',
    focus: [
      'Transition gym leg strength into 30–45 min continuous weighted box step-ups (10–14 kg pack).',
      'Weekend loaded hill/stair/dune repeats in Sigulda & Jūrmala with trekking poles.',
      'Outdoor lead/multipitch mileage or gym route endurance circuits wearing approach footwear.',
    ],
    milestones: [
      { id: 'p3-m1', label: '45 min continuous box step-ups wearing 12 kg backpack at steady nasal HR' },
      { id: 'p3-m2', label: '1,000 m cumulative vertical gain in Sigulda carrying 10–12 kg pack' },
      { id: 'p3-m3', label: 'Maintain V5–V6 Moonboard baseline while aerobic capacity climbs' },
      { id: 'p3-m4', label: 'Complete multi-day endurance simulation weekend (Sat + Sun back-to-back)' },
    ],
  },
  {
    id: 'phase-4',
    phaseNumber: 4,
    timeframe: '2028 Pre-Season (8–12 Weeks Out)',
    title: 'Mountain Specificity: Mont Blanc & Gran Paradiso',
    subtitle: '2.5–4h loaded pack hikes (12–16 kg), crampon & glacier skills',
    focus: [
      'Weekly 2.5–4h long loaded hikes/rucks (12–16 kg) simulating alpine approach + hut-to-summit pacing.',
      'Break in B2/B3 mountaineering boots, practice crampon French-technique & self-arrest drills.',
      'Taper volume 10–14 days before flight to Chamonix / Valsavarenche while keeping neuromuscular snap.',
    ],
    milestones: [
      { id: 'p4-m1', label: '3.5-hour continuous hike/dune circuit with 14–16 kg alpine pack' },
      { id: 'p4-m2', label: 'Complete glacier travel, crevasse rescue, and crampon/ice-axe refresher' },
      { id: 'p4-m3', label: 'Dialed cold-weather layering, nutrition (60g carbs/hr), and summit kit weight' },
      { id: 'p4-m4', label: 'Arrive in Alps injury-free, rested, and aerobically bulletproof for Gran Paradiso & Mont Blanc' },
    ],
  },
];

export const DEFAULT_ROADMAP_PROGRESS: RoadmapProgress = {
  activePhaseId: 'phase-1',
  completedMilestones: [],
};

const PHASE_2_TRAINING_PLAN: TrainingPlan = {
  id: 'phase-2-unilateral-strength-4x4',
  planName: 'Phase 2: Unilateral Strength Overload & 4×4 Capacity',
  phase: 'Phase 2 (Months 5–8)',
  updatedAt: '2026-12-08-v3',
  notes:
    'Months 5–8 overload progression: heavier unilateral strength (20 kg step-ups, 18 kg 3s-eccentric split squats), tighter 3:30 4×4 rest density, 18 mm Home MaxHangs, and 75–90 min Saturday Zone 2 trail/dune volume.',
  days: {
    ...DEFAULT_TRAINING_PLAN.days,
    mon: {
      ...DEFAULT_TRAINING_PLAN.days.mon,
      durationMinutes: 80,
      title: 'Moonboard V6 Power + Unilateral Strength Overload',
      exercises: [
        {
          ...DEFAULT_TRAINING_PLAN.days.mon.exercises[0],
          reps: '4–5 burns @ V6 benchmarks',
        },
        {
          ...DEFAULT_TRAINING_PLAN.days.mon.exercises[1],
          name: 'Heavy Weighted Box Step-Ups (45–50 cm box)',
          sets: 4,
          reps: '8–10 / leg',
          defaultWeightKg: 20,
        },
        {
          ...DEFAULT_TRAINING_PLAN.days.mon.exercises[2],
          reps: '4–5 reps @ +17.5 kg',
          defaultWeightKg: 17.5,
        },
        DEFAULT_TRAINING_PLAN.days.mon.exercises[3],
      ],
    },
    tue: {
      ...DEFAULT_TRAINING_PLAN.days.tue,
      durationMinutes: 60,
      title: 'Home MaxHangs (18mm) + 45m Zone 2 Trail Run',
      exercises: [
        {
          ...DEFAULT_TRAINING_PLAN.days.tue.exercises[0],
          name: 'Home Hangboard MaxHangs (18mm edge)',
          defaultWeightKg: 14,
          reps: '10s half-crimp @ 18 mm (3m rest)',
        },
        {
          ...DEFAULT_TRAINING_PLAN.days.tue.exercises[1],
          reps: '45–50 min continuous @ 135–152 bpm',
        },
      ],
    },
    thu: {
      ...DEFAULT_TRAINING_PLAN.days.thu,
      durationMinutes: 80,
      title: 'Dense 4×4 Circuits (3:30 Rest) + Heavy Eccentrics',
      hrTarget: '3:30 strict rest between 4×4 rounds',
      exercises: [
        {
          ...DEFAULT_TRAINING_PLAN.days.thu.exercises[0],
          name: 'Dense 4×4 Boulder Circuits (~80% Flash)',
          reps: '4 boulders back-to-back (3:30 rest)',
          restSeconds: 210,
        },
        {
          ...DEFAULT_TRAINING_PLAN.days.thu.exercises[1],
          defaultWeightKg: 18,
          reps: '8 / leg (3s slow eccentric)',
        },
        {
          ...DEFAULT_TRAINING_PLAN.days.thu.exercises[2],
          defaultWeightKg: 20,
        },
        DEFAULT_TRAINING_PLAN.days.thu.exercises[3],
      ],
    },
    fri: {
      ...DEFAULT_TRAINING_PLAN.days.fri,
      durationMinutes: 26,
      title: 'Home 7:3 Repeaters (3 Sets) + 10m Mobility',
      exercises: [
        {
          ...DEFAULT_TRAINING_PLAN.days.fri.exercises[0],
          sets: 3,
          reps: '6 reps × 7s/3s × 3 sets (3m rest)',
          defaultWeightKg: 5,
        },
        DEFAULT_TRAINING_PLAN.days.fri.exercises[1],
      ],
    },
    sat: {
      ...DEFAULT_TRAINING_PLAN.days.sat,
      durationMinutes: 85,
      title: 'Extended 85m Zone 2 Trail / Sigulda Hills',
      exercises: [
        {
          ...DEFAULT_TRAINING_PLAN.days.sat.exercises[0],
          reps: '75–90 min Sigulda / Ogre / Dunes @ 135–152 bpm',
        },
      ],
    },
  },
};

const PHASE_3_TRAINING_PLAN: TrainingPlan = {
  id: 'phase-3-alpine-muscular-endurance',
  planName: 'Phase 3: Alpine Muscular Endurance & Loaded Pack Vert',
  phase: 'Phase 3 (Months 9–12)',
  updatedAt: '2026-12-08-v3',
  notes:
    'Months 9–12 Alpine specificity: 35–45 min continuous loaded box step-ups / stair repeats carrying a 12 kg pack, 100 min Saturday loaded hill repeats in Sigulda/Jūrmala, and crisp climbing maintenance.',
  days: {
    ...DEFAULT_TRAINING_PLAN.days,
    mon: {
      ...DEFAULT_TRAINING_PLAN.days.mon,
      durationMinutes: 80,
      title: 'Moonboard Power + 35m Loaded Pack Box Step-Ups',
      hrTarget: 'Zone 2 nasal HR during 35–45 min continuous step-ups',
      coachingCues: [
        'Keep Moonboard crisp (25–30 min) then shift into sustained 12 kg pack muscular endurance.',
        'Replace short step-up sets with 35–45 min continuous step-ups / Sigulda stair cadence.',
      ],
      exercises: [
        {
          ...DEFAULT_TRAINING_PLAN.days.mon.exercises[0],
          sets: 3,
          reps: '3 hard V5–V6 problems (quality)',
        },
        {
          ...DEFAULT_TRAINING_PLAN.days.mon.exercises[1],
          name: 'Continuous Loaded Box Step-Ups (12 kg Pack)',
          sets: 1,
          reps: '35–45 min continuous alternating legs',
          restSeconds: 120,
          defaultWeightKg: 12,
          cue: 'Wear a 10–14 kg backpack and maintain rhythmic step-up cadence under 150 bpm.',
        },
        DEFAULT_TRAINING_PLAN.days.mon.exercises[2],
        DEFAULT_TRAINING_PLAN.days.mon.exercises[3],
      ],
    },
    tue: {
      ...DEFAULT_TRAINING_PLAN.days.tue,
      durationMinutes: 60,
      title: 'Home MaxHangs + Alternating Tempo/Zone 2 Trail',
      exercises: [
        {
          ...DEFAULT_TRAINING_PLAN.days.tue.exercises[0],
          defaultWeightKg: 15,
        },
        {
          ...DEFAULT_TRAINING_PLAN.days.tue.exercises[1],
          reps: '45 min trail (bi-weekly 12 kg pack stair/hill repeats)',
        },
      ],
    },
    thu: {
      ...DEFAULT_TRAINING_PLAN.days.thu,
      durationMinutes: 75,
      title: 'Route-Link Power-Endurance + 20 kg Eccentrics',
      exercises: [
        {
          ...DEFAULT_TRAINING_PLAN.days.thu.exercises[0],
          name: '30-Move Boulder Links / 4×4 Endurance',
          reps: '4 rounds × 25–30 moves (3:30 rest)',
          restSeconds: 210,
        },
        {
          ...DEFAULT_TRAINING_PLAN.days.thu.exercises[1],
          defaultWeightKg: 20,
        },
        {
          ...DEFAULT_TRAINING_PLAN.days.thu.exercises[2],
          defaultWeightKg: 22,
        },
        DEFAULT_TRAINING_PLAN.days.thu.exercises[3],
      ],
    },
    sat: {
      ...DEFAULT_TRAINING_PLAN.days.sat,
      durationMinutes: 105,
      title: 'Loaded Pack Hill Repeats (Sigulda / Dunes • 12 kg)',
      hrTarget: '135–152 bpm carrying 10–14 kg alpine pack',
      exercises: [
        {
          ...DEFAULT_TRAINING_PLAN.days.sat.exercises[0],
          name: 'Loaded Sigulda Hill Repeats / Jūrmala Pack Ruck',
          reps: '90–120 min carrying 12 kg pack + trekking poles',
          cue: 'Power-hike uphill with poles, jog/walk controlled descents to armor eccentric quads.',
        },
      ],
    },
  },
};

const PHASE_4_TRAINING_PLAN: TrainingPlan = {
  id: 'phase-4-mountain-specificity-2028',
  planName: 'Phase 4: Mont Blanc & Gran Paradiso Pre-Season',
  phase: 'Phase 4 (2028 Pre-Season, 8–12 Weeks Out)',
  updatedAt: '2026-12-08-v3',
  notes:
    'Final 8–12 weeks out from Chamonix / Gran Paradiso: 2.5–4h loaded pack hikes (12–16 kg), B2/B3 boot & crampon French-technique drills, ice-axe/glacier rope prep, and low-fatigue climbing preservation.',
  days: {
    ...DEFAULT_TRAINING_PLAN.days,
    mon: {
      ...DEFAULT_TRAINING_PLAN.days.mon,
      durationMinutes: 65,
      title: 'Loaded Pack Step-Ups (14 kg) + Strength Maintenance',
      coachingCues: [
        'Zero skin-shredding Moonboard limits—keep crisp movement and preserve finger/joint health for alpine granite.',
        'Train in B2/B3 mountaineering boots during step-ups when possible to condition ankles.',
      ],
      exercises: [
        {
          ...DEFAULT_TRAINING_PLAN.days.mon.exercises[0],
          name: 'Crisp Sub-Max Bouldering (RPE 7 Movement)',
          sets: 3,
          reps: '25 min controlled movement @ V4–V5',
        },
        {
          ...DEFAULT_TRAINING_PLAN.days.mon.exercises[1],
          name: 'Boot-Loaded Box Step-Ups (14 kg Pack)',
          sets: 1,
          reps: '30 min steady cadence wearing 14 kg pack',
          defaultWeightKg: 14,
        },
        {
          ...DEFAULT_TRAINING_PLAN.days.mon.exercises[2],
          sets: 3,
          reps: '4 reps @ +15 kg (leave 2 in tank)',
        },
      ],
    },
    tue: {
      ...DEFAULT_TRAINING_PLAN.days.tue,
      durationMinutes: 50,
      title: 'Home Tendon Maintenance + Zone 2 Recovery Shakeout',
      exercises: [
        {
          ...DEFAULT_TRAINING_PLAN.days.tue.exercises[0],
          sets: 3,
          reps: '3 × 10s crisp maintenance hangs (3m rest)',
        },
        {
          ...DEFAULT_TRAINING_PLAN.days.tue.exercises[1],
          reps: '35–40 min easy nasal Zone 2 shakeout',
        },
      ],
    },
    thu: {
      ...DEFAULT_TRAINING_PLAN.days.thu,
      durationMinutes: 65,
      title: 'Crampon Footwork / Ice-Axe Prep + Eccentric Legs',
      exercises: [
        {
          ...DEFAULT_TRAINING_PLAN.days.sun.exercises[0],
          id: 'thu-crampon-footwork',
          name: 'B2/B3 Boot Slab Footwork & Rope-Team Drills',
          sets: 3,
          reps: '10 min silent precision + glacier knot/self-arrest drill',
        },
        {
          ...DEFAULT_TRAINING_PLAN.days.thu.exercises[1],
          sets: 3,
          reps: '6 / leg (3s eccentric, moderate load)',
          defaultWeightKg: 16,
        },
        DEFAULT_TRAINING_PLAN.days.thu.exercises[3],
      ],
    },
    sat: {
      ...DEFAULT_TRAINING_PLAN.days.sat,
      durationMinutes: 210,
      title: '2.5–4h Alpine Approach Sim (14–16 kg Pack)',
      hrTarget: '130–148 bpm • Fuel 60g carbs/hr + hydration',
      coachingCues: [
        'Simulate hut approach & summit-day layering, B2/B3 boot pacing, and 60g/hr carb fueling.',
        'Carry 14–16 kg alpine kit across Sigulda hills or Jūrmala sand dunes for 2.5–4 hours.',
      ],
      exercises: [
        {
          ...DEFAULT_TRAINING_PLAN.days.sat.exercises[0],
          name: '2.5–4h Loaded Alpine Approach Hike (14–16 kg Pack)',
          reps: '150–240 min steady uphill/downhill simulation',
          cue: 'Test full summit kit weight (14–16 kg), crampon-ready boots, poles, and fueling cadence.',
        },
      ],
    },
  },
};

export const PHASE_TRAINING_PLANS: Record<string, TrainingPlan> = {
  'phase-1': DEFAULT_TRAINING_PLAN,
  'phase-2': PHASE_2_TRAINING_PLAN,
  'phase-3': PHASE_3_TRAINING_PLAN,
  'phase-4': PHASE_4_TRAINING_PLAN,
};

export const AI_COACH_PROMPT_TEMPLATE = `Act as an elite Alpinism, Mountaineering, and Climbing Strength & Conditioning Coach.

ATHLETE PROFILE:
- Age / Sex: 20-year-old Male
- Height / Weight: 183 cm, 68 kg (already lean—NEVER program for weight loss; prioritize strength-to-weight ratio, tendon durability, muscular endurance, and Zone 2 aerobic base)
- Fueling Baseline: 115–135 g/day protein
- Current Climbing Level: V5–V6 Moonboard (primary limiter is cardiovascular & local forearm stamina/endurance)
- Equipment Split:
  1. Home Hangboard (18–20 mm edge): Ideal for 12-min micro-sessions (MaxHangs 5×10s @ 85–90% MVC; 7:3 Repeaters 2×6 reps) separated ≥48h from Moonboard power so zero gym time is wasted on fingerboarding.
  2. Flow Climbing Gym: Moonboard/boulder walls, pull-up bars, gymnastic rings, kettlebells, dumbbells, barbells/racks, plyo boxes, mats (NO commercial gym).
- Location & Flat-Land Constraints: Latvia (flat terrain—use weighted box step-ups, 3s slow-eccentric Bulgarian split squats, single-leg RDLs, Jūrmala sand dunes, and hill repeats in Sigulda or Ogre Blue Hills / Zilie kalni)
- Cardio Modality: Trail running ONLY (no bicycle). Zone 2 target = 135–152 bpm (strict nasal breathing), plus loaded rucking/hiking in later phases
- Long-Term Objective (2028): Mont Blanc, Gran Paradiso, and glaciated alpine peaks

TASK:
Design an updated 7-day weekly training plan calibrated to my current phase or weekly constraints (e.g., exam week, Phase 2 transition, or taper).

OUTPUT FORMAT STRICT REQUIREMENT:
Return ONLY valid JSON matching this exact TypeScript schema so I can paste it straight into AlpinePrep 2028:

{
  "id": "string-slug",
  "planName": "string (e.g. Phase 2: Unilateral Strength & 4x4)",
  "phase": "string (e.g. Phase 2 (Months 5–8))",
  "updatedAt": "YYYY-MM-DD",
  "notes": "string summary",
  "days": {
    "mon": DaySchedule,
    "tue": DaySchedule,
    "wed": DaySchedule,
    "thu": DaySchedule,
    "fri": DaySchedule,
    "sat": DaySchedule,
    "sun": DaySchedule
  }
}

Where each DaySchedule object MUST strictly contain:
{
  "dayKey": "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun",
  "dayLabel": "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat" | "Sun",
  "title": "string",
  "category": "Bouldering + Strength" | "Zone 2 Trail Run" | "Climbing Stamina" | "Rest + Mobility",
  "durationMinutes": number,
  "hrTarget": "string (optional)",
  "coachingCues": ["string", "..."],
  "exercises": [
    {
      "id": "unique-string-id",
      "name": "string",
      "sets": number (integer >= 1),
      "reps": "string",
      "restSeconds": number (integer >= 0),
      "metricMode": "weight" | "distance_hr" | "bodyweight" | "duration",
      "defaultWeightKg": number (optional),
      "location": "🏠 Home Hangboard" | "🧗 Flow Climbing" | "🌲 Trail" | "🧘 Mobility" (optional),
      "hangboardPreset": "maxhangs" | "repeaters" (optional),
      "imagePath": "/exercises/<diagram>.webp" (optional),
      "formCues": ["string", "..."] (optional),
      "cue": "string (optional)",
      "science": {
        "primaryFocus": "string",
        "whyOptimal": "string",
        "pubmedCitations": [
          {
            "authorsYear": "string",
            "journal": "string",
            "pmid": "string (optional)",
            "finding": "string"
          }
        ]
      } (optional)
    }
  ]
}`;
