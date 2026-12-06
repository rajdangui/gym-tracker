export interface QuickFormGuide {
  title: string;
  cues: string[];
  avoid: string;
  searchQuery: string;
}

const EXERCISE_CUES: Array<{ match: string[]; cues: string[]; avoid: string }> = [
  {
    match: ["incline", "incline press", "incline bench", "incline dumbbell"],
    cues: [
      "Set bench to 30°–45° (not too steep so front delts don't take over).",
      "Pull shoulder blades back & down into the bench; plant feet flat.",
      "Lower weight slowly to upper chest with elbows at ~45°.",
      "Press up smoothly and squeeze upper chest without slamming weights.",
    ],
    avoid: "Flaring elbows out to 90° or bouncing off the chest.",
  },
  {
    match: ["bench press", "dumbbell bench", "chest press"],
    cues: [
      "Retract shoulder blades, slight natural arch in lower back, feet planted.",
      "Grip slightly wider than shoulder-width; wrists stacked over elbows.",
      "Lower bar/dumbbells under control to mid-lower chest.",
      "Drive feet into the floor and press up in a slight arc toward shoulders.",
    ],
    avoid: "Lifting hips off the bench or flaring elbows straight out.",
  },
  {
    match: ["squat", "back squat", "front squat", "goblet", "hack squat"],
    cues: [
      "Set feet shoulder-width apart, toes slightly turned out (15°–30°).",
      "Brace your core deeply (360° breath) before unlocking hips and knees.",
      "Track knees in line with toes; descend until thighs are at least parallel.",
      "Drive evenly through mid-foot and heel to stand tall.",
    ],
    avoid: "Letting knees cave inward or rounding the lower back at the bottom.",
  },
  {
    match: ["romanian deadlift", "rdl", "deadlift"],
    cues: [
      "Keep a soft bend in your knees and lock your lats down ('armpits tight').",
      "Push hips straight back like closing a car door with your glutes.",
      "Keep bar/dumbbells sliding close to thighs & shins until mid-shin.",
      "Drive hips forward to stand without hyperextending your lower back.",
    ],
    avoid: "Rounding your spine or squatting the weight instead of hinging.",
  },
  {
    match: ["pulldown", "pull-up", "pull up", "chin-up"],
    cues: [
      "Grip just outside shoulder width; depress shoulders away from ears.",
      "Initiate by driving elbows down toward your back pockets.",
      "Pull bar to upper chest/collarbone with a slight chest-up lean.",
      "Control the stretch all the way back up for full lat engagement.",
    ],
    avoid: "Swinging your torso with momentum or shrugging shoulders up.",
  },
  {
    match: ["row", "cable row", "bent-over row", "t-bar"],
    cues: [
      "Keep chest proud and spine neutral throughout every rep.",
      "Lead with your elbows, pulling toward your lower ribs/hip.",
      "Pause for 1 second squeezing shoulder blades together.",
      "Extend arms smoothly for a full lat stretch.",
    ],
    avoid: "Jerking with your lower back or curling with your biceps.",
  },
  {
    match: ["overhead", "shoulder press", "ohp", "arnold press"],
    cues: [
      "Brace abs and squeeze glutes so your lower back stays neutral.",
      "Start with elbows slightly in front of your torso (scapular plane).",
      "Press straight overhead until biceps align next to your ears.",
      "Lower smoothly back to collarbone/chin height.",
    ],
    avoid: "Arching your lower back excessively to push the weight up.",
  },
  {
    match: ["lateral raise", "side raise"],
    cues: [
      "Slight forward lean (10°–15°), soft bend in elbows.",
      "Raise arms out to the sides (slightly forward) up to shoulder height.",
      "Lead with your elbows/pinkies rather than shrugging traps.",
      "Lower slowly over 2 seconds to keep tension on side delts.",
    ],
    avoid: "Swinging your body or shrugging your traps up to your ears.",
  },
  {
    match: ["face pull"],
    cues: [
      "Set cable at upper-chest to eye height with a rope attachment.",
      "Pull rope toward your forehead while externally rotating hands.",
      "Finish with thumbs pointing behind you, elbows high.",
      "Hold the rear-delt squeeze for 1 second before returning.",
    ],
    avoid: "Using too much weight and leaning backward.",
  },
  {
    match: ["curl", "bicep", "hammer"],
    cues: [
      "Pin elbows gently at your sides—only your forearms should move.",
      "Curl up smoothly and squeeze biceps at the top.",
      "Lower under full control (2–3 seconds) to a complete stretch.",
    ],
    avoid: "Swinging elbows forward or rocking your torso.",
  },
  {
    match: ["tricep", "pushdown", "skull crusher", "extension", "dip"],
    cues: [
      "Keep upper arms locked in place at your sides or overhead.",
      "Extend elbows fully to lock out and squeeze triceps.",
      "Control the return slowly without letting elbows flare wide.",
    ],
    avoid: "Pushing down with your shoulders and body weight.",
  },
  {
    match: ["lunge", "split squat", "bulgarian"],
    cues: [
      "Take a balanced stride; keep torso upright or slight forward lean for glutes.",
      "Lower back knee toward the floor while front knee tracks over mid-foot.",
      "Drive through your front heel/mid-foot to return up.",
    ],
    avoid: "Walking on a tightrope (keep feet hip-width apart laterally).",
  },
  {
    match: ["calf"],
    cues: [
      "Pause 1–2 seconds at the bottom for a deep calf stretch.",
      "Drive all the way up onto the balls of your feet and squeeze at the top.",
      "Avoid bouncing through the Achilles tendon.",
    ],
    avoid: "Doing fast, bouncy half-reps.",
  },
];

export function getQuickFormGuide(topic: string): QuickFormGuide {
  const lower = topic.toLowerCase();
  for (const entry of EXERCISE_CUES) {
    if (entry.match.some((m) => lower.includes(m))) {
      return {
        title: topic,
        cues: entry.cues,
        avoid: entry.avoid,
        searchQuery: `${topic} proper form quick guide shorts`,
      };
    }
  }

  return {
    title: topic,
    cues: [
      "Set a stable base: brace your core and keep your spine neutral.",
      "Use a controlled 2-second lowering (eccentric) phase.",
      "Move through a full, pain-free range of motion.",
      "Exhale on the effort/push and maintain steady tempo.",
    ],
    avoid: "Using momentum or sacrificing range of motion for heavier weight.",
    searchQuery: `${topic} proper form tutorial shorts`,
  };
}
