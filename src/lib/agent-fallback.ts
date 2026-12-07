import type {
  MealCategory,
  MuscleGroup,
  NavTab,
  WeekdayKey,
  WeeklyPlanDay,
  WeeklyPlanExercise,
} from "@/types/tracker";
import type { AgentAction, GoalPatch } from "./agent-types";
import { estimateMealLocally } from "./nutrition-db";

const DAY_ALIASES: Array<{ key: WeekdayKey; re: RegExp }> = [
  { key: "mon", re: /\b(?:mon(?:day)?|day\s*1)\b/i },
  { key: "tue", re: /\b(?:tue(?:sday)?|day\s*2)\b/i },
  { key: "wed", re: /\b(?:wed(?:nesday)?|day\s*3)\b/i },
  { key: "thu", re: /\b(?:thu(?:rsday)?|day\s*4)\b/i },
  { key: "fri", re: /\b(?:fri(?:day)?|day\s*5)\b/i },
  { key: "sat", re: /\b(?:sat(?:urday)?|day\s*6)\b/i },
  { key: "sun", re: /\b(?:sun(?:day)?|day\s*7)\b/i },
];

function inferMuscleGroup(name: string): MuscleGroup {
  const n = name.toLowerCase();
  if (/bench|chest|fly|pec|push[\s-]*up|dip/.test(n)) return "Chest";
  if (/row|pull[\s-]*up|chin|pulldown|lat|deadlift|back/.test(n)) return "Back";
  if (/squat|leg|lunge|rdl|calf|calves|hamstring|quad|glute|hip\s*thrust/.test(n)) return "Legs";
  if (/shoulder|ohp|overhead|lateral|rear\s*delt|face\s*pull|arnold|shrug/.test(n)) return "Shoulders";
  if (/curl|bicep|tricep|skull|pushdown|hammer|arm/.test(n)) return "Arms";
  if (/plank|crunch|ab|core|leg\s*raise|twist/.test(n)) return "Core";
  if (/run|jog|cardio|treadmill|cycle|bike|walk|hiit|rowing/.test(n)) return "Cardio";
  return "Chest";
}

function parseWeeklyPlanFromText(text: string): WeeklyPlanDay[] | null {
  const matchedDays = DAY_ALIASES.filter((d) => d.re.test(text));
  if (matchedDays.length < 2) return null;

  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const dayMap = new Map<WeekdayKey, WeeklyPlanDay>();
  let currentDay: WeekdayKey | null = null;

  const parseExToken = (raw: string): WeeklyPlanExercise | null => {
    const cleaned = raw.replace(/^[-*•\d.)\s]+/, "").trim();
    if (!cleaned || cleaned.length < 2) return null;
    if (/^(rest|off|recovery|active\s*recovery)$/i.test(cleaned)) return null;

    const setsReps = cleaned.match(/(\d+)\s*[x×]\s*(\d+(?:-\d+)?)/i);
    const sets = setsReps ? Math.min(10, Math.max(1, Number(setsReps[1]))) : 3;
    const targetReps = setsReps ? setsReps[2] : undefined;
    const name = cleaned
      .replace(/\s*\(?\d+\s*[x×]\s*\d+(?:-\d+)?(?:\s*reps?)?\)?/gi, "")
      .replace(/[:–-]+$/, "")
      .trim()
      .slice(0, 60);
    if (!name || name.length < 2) return null;
    return { name, muscleGroup: inferMuscleGroup(name), sets, targetReps };
  };

  for (const line of lines) {
    const found = DAY_ALIASES.find((d) => d.re.test(line));
    if (found) {
      currentDay = found.key;
      const afterLabel = line
        .replace(/^(?:monday|mon|tuesday|tue|wednesday|wed|thursday|thu|friday|fri|saturday|sat|sunday|sun|day\s*[1-7])\s*[:–-]?\s*/i, "")
        .trim();
      const isRest = /\b(?:rest|off|recovery)\b/i.test(afterLabel) && !afterLabel.includes(",");
      const parts = afterLabel.split(/[,;|]+/).map((p) => p.trim()).filter(Boolean);
      const firstPart = parts[0] ?? "";
      const hasExercisesInline = parts.length > 1 || /\d+\s*[x×]\s*\d+/i.test(firstPart);
      const title = !afterLabel
        ? "Workout"
        : isRest
        ? "Rest & Recovery"
        : hasExercisesInline && /\d+\s*[x×]\s*\d+/i.test(firstPart)
        ? "Workout"
        : firstPart.replace(/\s*\(.*?\)\s*$/, "").slice(0, 60) || "Workout";

      const inlineExercises: WeeklyPlanExercise[] = [];
      const exParts = hasExercisesInline
        ? (/\d+\s*[x×]\s*\d+/i.test(firstPart) ? parts : parts.slice(1))
        : [];
      for (const p of exParts) {
        const ex = parseExToken(p);
        if (ex) inlineExercises.push(ex);
      }

      dayMap.set(currentDay, {
        day: currentDay,
        title,
        isRest,
        exercises: inlineExercises,
      });
      continue;
    }

    if (currentDay) {
      const existing = dayMap.get(currentDay);
      if (existing) {
        const ex = parseExToken(line);
        if (ex) {
          existing.exercises.push(ex);
          existing.isRest = false;
        }
      }
    }
  }

  const ordered: WeeklyPlanDay[] = DAY_ALIASES.map((d) => {
    const found = dayMap.get(d.key);
    if (found) {
      return {
        ...found,
        isRest: found.isRest || found.exercises.length === 0,
      };
    }
    return {
      day: d.key,
      title: "Rest & Recovery",
      isRest: true,
      exercises: [],
    };
  });

  const trainingDays = ordered.filter((d) => !d.isRest).length;
  return trainingDays >= 1 ? ordered : null;
}

function parseBlockPlanWithoutDayLabels(text: string): WeeklyPlanDay[] | null {
  const blocks = text
    .split(/\r?\n\s*\r?\n+/)
    .map((b) =>
      b
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean)
    )
    .filter((lines) => lines.length >= 2);

  if (blocks.length < 2) return null;

  const days: WeeklyPlanDay[] = [];
  for (let i = 0; i < Math.min(blocks.length, 7); i++) {
    const lines = blocks[i];
    const header = lines[0].replace(/[:–-]+$/, "").trim().slice(0, 60);
    const isRest = /\b(?:rest|off|recovery)\b/i.test(header);
    const exercises: WeeklyPlanExercise[] = [];
    for (const raw of lines.slice(1)) {
      const cleaned = raw.replace(/^[-*•\d.)\s]+/, "").trim();
      if (!cleaned || cleaned.length < 2) continue;
      const setsReps = cleaned.match(/(\d+)\s*[x×]\s*(\d+(?:-\d+)?)/i);
      const sets = setsReps ? Math.min(10, Math.max(1, Number(setsReps[1]))) : 3;
      const targetReps = setsReps ? setsReps[2] : undefined;
      const name = cleaned
        .replace(/\s*\(?\d+\s*[x×]\s*\d+(?:-\d+)?(?:\s*reps?)?\)?/gi, "")
        .replace(/[:–-]+$/, "")
        .trim()
        .slice(0, 60);
      if (name.length >= 2) {
        exercises.push({
          name,
          muscleGroup: inferMuscleGroup(name),
          sets,
          targetReps,
        });
      }
    }
    days.push({
      day: DAY_ALIASES[i].key,
      title: header || `Day ${i + 1}`,
      isRest: isRest || exercises.length === 0,
      exercises,
    });
  }

  // Pad remaining days of the week as Rest
  for (let i = days.length; i < 7; i++) {
    days.push({
      day: DAY_ALIASES[i].key,
      title: "Rest & Recovery",
      isRest: true,
      exercises: [],
    });
  }

  return days.some((d) => !d.isRest && d.exercises.length > 0) ? days : null;
}

function identifySplitType(days: WeeklyPlanDay[]): {
  splitName: string;
  balanceNote: string;
} {
  const active = days.filter((d) => !d.isRest);
  const titlesJoined = active.map((d) => d.title.toLowerCase()).join(" | ");
  const allMuscles = new Set<MuscleGroup>();
  for (const d of active) {
    for (const ex of d.exercises) allMuscles.add(ex.muscleGroup);
  }

  let splitName = "Custom Hybrid Split";
  if (/\bupper\b/.test(titlesJoined) && /\blower\b/.test(titlesJoined)) {
    splitName = `Upper / Lower ${active.length}-Day Split`;
  } else if (
    /\bpush\b/.test(titlesJoined) &&
    /\bpull\b/.test(titlesJoined) &&
    /\blegs?\b/.test(titlesJoined)
  ) {
    splitName = `Push / Pull / Legs (${active.length}-Day PPL)`;
  } else if (
    /\bchest\b.*\bback\b|\bback\b.*\bchest\b/.test(titlesJoined) &&
    /\bshoulder/.test(titlesJoined)
  ) {
    splitName = `Arnold Split (${active.length}-Day)`;
  } else if (
    active.length >= 4 &&
    /\bchest\b/.test(titlesJoined) &&
    /\bback\b/.test(titlesJoined) &&
    (/\barm|\bbicep|\btricep/.test(titlesJoined) || /\bshoulder/.test(titlesJoined))
  ) {
    splitName = `Body-Part (Bro) ${active.length}-Day Split`;
  } else if (/\b5x5\b|\bsquat\b|\bdeadlift\b|\bbench\b|\bpowerlift|\bstrength\b/.test(titlesJoined)) {
    splitName = `Strength / Powerlifting ${active.length}-Day Split`;
  } else if (/\bhiit\b|\bconditioning\b|\bcardio\b|\bcircuit\b/.test(titlesJoined)) {
    splitName = `HIIT & Conditioning ${active.length}-Day Split`;
  } else if (
    /\bfull\s*body\b/.test(titlesJoined) ||
    active.every((d) => new Set(d.exercises.map((e) => e.muscleGroup)).size >= 3)
  ) {
    splitName = `Full Body ${active.length}-Day Split`;
  }

  const missing: string[] = [];
  if (!allMuscles.has("Legs")) missing.push("Legs");
  if (!allMuscles.has("Back")) missing.push("Back (pulling)");
  if (!allMuscles.has("Chest") && !allMuscles.has("Shoulders")) {
    missing.push("Chest/Shoulders (pushing)");
  }

  const balanceNote =
    missing.length > 0
      ? `Heads-up: I noticed low/no direct volume for ${missing.join(
          " & "
        )} — consider adding a few sets so your physique & joints stay balanced.`
      : "Muscle-group balance looks solid across push, pull, and lower-body work.";

  return { splitName, balanceNote };
}

function parseSingleSessionFromLines(text: string): {
  title: string;
  exercises: Array<{ name: string; muscleGroup: MuscleGroup }>;
} | null {
  const lines = text
    .split(/\r?\n|[,;]+/)
    .map((l) => l.replace(/^[-*•\d.)\s]+/, "").trim())
    .filter((l) => l.length >= 3);

  const hasSetsNotation = /\d+\s*[x×]\s*\d+/i.test(text);
  if (lines.length < 2 || (!hasSetsNotation && lines.length < 3)) return null;

  const exercises: Array<{ name: string; muscleGroup: MuscleGroup }> = [];
  for (const line of lines.slice(0, 12)) {
    if (/\b(?:ate|eat|calories|kcal|water|ml|sleep|steps)\b/i.test(line)) {
      return null;
    }
    const name = line
      .replace(/\s*\(?\d+\s*[x×]\s*\d+(?:-\d+)?(?:\s*reps?)?\)?/gi, "")
      .replace(/[:–-]+$/, "")
      .trim()
      .slice(0, 60);
    if (name.length >= 3) {
      exercises.push({ name, muscleGroup: inferMuscleGroup(name) });
    }
  }

  if (exercises.length < 2) return null;

  const groups = new Set(exercises.map((e) => e.muscleGroup));
  let title = "Custom Session";
  if (groups.size >= 3 && groups.has("Legs")) title = "Full Body Session";
  else if (groups.has("Legs") && groups.size <= 2) title = "Lower Body / Leg Day";
  else if (groups.has("Chest") && groups.has("Back")) title = "Chest & Back (Arnold)";
  else if (groups.has("Chest") && groups.has("Shoulders")) title = "Push Day";
  else if (groups.has("Chest") && groups.has("Arms")) title = "Chest & Triceps";
  else if (groups.has("Back") && groups.has("Arms")) title = "Back & Biceps";
  else if (groups.has("Shoulders") && groups.has("Arms")) title = "Shoulders & Arms";
  else if (groups.size === 1) title = `${Array.from(groups)[0]} Day`;

  return { title, exercises };
}

function parseLitersOrMl(text: string): number | null {
  const literMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:l|liter|liters|litre|litres)\b/i);
  if (literMatch) {
    return Math.round(Number(literMatch[1]) * 1000);
  }
  const mlMatch = text.match(/(\d+(?:\.\d+)?)\s*ml\b/i);
  if (mlMatch) {
    return Math.round(Number(mlMatch[1]));
  }
  return null;
}

function detectMeal(text: string): MealCategory {
  const lower = text.toLowerCase();
  if (/\bbreakfast\b|\bmorning\b/.test(lower)) return "Breakfast";
  if (/\blunch\b|\bafternoon\b/.test(lower)) return "Lunch";
  if (/\bdinner\b|\bnight\b/.test(lower)) return "Dinner";
  if (/\bsnack\b|\bshake\b/.test(lower)) return "Snacks";
  const hour = new Date().getHours();
  if (hour < 11) return "Breakfast";
  if (hour < 16) return "Lunch";
  if (hour < 21) return "Dinner";
  return "Snacks";
}

export function runLocalAgentFallback(
  userMessage: string,
  activeTab: NavTab
): { reply: string; actions: AgentAction[] } {
  const lower = userMessage.toLowerCase().trim();
  const actions: AgentAction[] = [];

  // 1. Water schedule / reminder setup
  if (
    (/\b(water|hydrate|hydration|drink)\b/.test(lower) &&
      /\b(every\s*day|everyday|daily|plan|schedule|remind|reminder|reminders|slot|slots|routine|goal|target)\b/.test(
        lower
      )) ||
    (activeTab === "water" && parseLitersOrMl(lower) !== null && /\b(remind|schedule|every|daily|slot)\b/.test(lower))
  ) {
    const amountMl = parseLitersOrMl(lower) ?? 3000;
    const isPlanRequest = /\b(remind|reminder|schedule|slot|slots|everyday|every day|daily|plan)\b/.test(
      lower
    );
    if (isPlanRequest) {
      actions.push({
        type: "setup_water_plan",
        dailyGoalMl: amountMl,
        startHour: 8,
        endHour: 21,
      });
      actions.push({ type: "navigate", tab: "water" });
      return {
        reply: `Got it! I can set up a ${(amountMl / 1000).toFixed(
          1
        )}L daily water schedule with evenly spaced slots from 8:00 AM to 9:00 PM and reminders enabled. Please confirm below to apply it!`,
        actions,
      };
    }
  }

  // 2. Clear water plan
  if (/\b(clear|remove|delete|stop)\b.*\b(water\s*plan|water\s*schedule|reminders?)\b/.test(lower)) {
    actions.push({ type: "clear_water_plan" });
    return {
      reply: "I can clear your water schedule and turn off reminders. Confirm below if you'd like me to proceed.",
      actions,
    };
  }

  // 3. Log water drank right now
  if (/\b(drank|drink|had|log|add)\b.*\b(water|ml|l|liter|litre|glass|bottle)\b/.test(lower)) {
    let ml = parseLitersOrMl(lower);
    if (ml === null) {
      if (/\bjug\b/.test(lower)) ml = 1000;
      else if (/\bshaker\b/.test(lower)) ml = 750;
      else if (/\bbottle\b/.test(lower)) ml = 500;
      else if (/\bglass\b|\bcup\b/.test(lower)) ml = 250;
    }
    if (ml && ml >= 50) {
      actions.push({ type: "log_water", amountMl: ml });
      return {
        reply: `Nice! Ready to log ${ml} ml of water for today. Tap Confirm to add it.`,
        actions,
      };
    }
  }

  // 4. Body weight logging
  const weightMatch = lower.match(
    /(?:weight\s*(?:is|to|at|:)?|weigh(?:ed)?)\s*(\d+(?:\.\d+)?)\s*(?:kg|kgs|lb|lbs)?/i
  );
  if (weightMatch && !/\btarget\b|\bgoal\b/.test(lower)) {
    const w = Number(weightMatch[1]);
    if (w >= 20 && w <= 400) {
      actions.push({ type: "log_body_weight", weight: w });
      return {
        reply: `Ready to log your body weight at ${w}. Confirm below to save it!`,
        actions,
      };
    }
  }

  // 5. Goals / targets update
  const goalPatch: GoalPatch = {};
  const calMatch = lower.match(/(\d{3,4})\s*(?:kcal|cal|calories)\b/i);
  const protMatch = lower.match(/(\d{2,3})\s*g?\s*protein\b/i);
  const carbMatch = lower.match(/(\d{2,3})\s*g?\s*carbs?\b/i);
  const fatMatch = lower.match(/(\d{2,3})\s*g?\s*fat\b/i);
  const targetWMatch = lower.match(/target\s*weight\s*(?:to|is|:)?\s*(\d+(?:\.\d+)?)/i);
  const weeklyMatch = lower.match(/(\d)\s*(?:workouts?|days?)\s*(?:per|a|\/)\s*week/i);

  if (/\b(goal|target|set|aim)\b/.test(lower)) {
    if (calMatch) goalPatch.calories = Number(calMatch[1]);
    if (protMatch) goalPatch.protein = Number(protMatch[1]);
    if (carbMatch) goalPatch.carbs = Number(carbMatch[1]);
    if (fatMatch) goalPatch.fat = Number(fatMatch[1]);
    if (targetWMatch) goalPatch.targetWeight = Number(targetWMatch[1]);
    if (weeklyMatch) goalPatch.weeklyWorkouts = Number(weeklyMatch[1]);
    const wMl = parseLitersOrMl(lower);
    if (wMl && /\bwater\b/.test(lower)) goalPatch.waterMl = wMl;
  }

  if (Object.keys(goalPatch).length > 0) {
    actions.push({ type: "set_goals", goals: goalPatch });
    return {
      reply: "I've prepared those daily target updates for you. Confirm below to save them!",
      actions,
    };
  }

  // 6. Full Weekly Workout Plan detection (MUST run before single-day check)
  const parsedWeekly =
    parseWeeklyPlanFromText(userMessage) ??
    parseBlockPlanWithoutDayLabels(userMessage);
  if (parsedWeekly) {
    const trainingDays = parsedWeekly.filter((d) => !d.isRest);
    const restDays = parsedWeekly.length - trainingDays.length;
    const totalExercises = trainingDays.reduce((s, d) => s + d.exercises.length, 0);
    const { splitName, balanceNote } = identifySplitType(parsedWeekly);
    const summaryLines = parsedWeekly
      .map((d) =>
        d.isRest
          ? `• ${d.day.toUpperCase()}: Rest & Recovery`
          : `• ${d.day.toUpperCase()}: ${d.title} (${d.exercises.length} exercises)`
      )
      .join("\n");

    actions.push({ type: "setup_weekly_plan", days: parsedWeekly });
    actions.push({ type: "navigate", tab: "workout" });

    return {
      reply: `I identified this as a **${splitName}** (${trainingDays.length} training days, ${restDays} rest days, ${totalExercises} exercises):\n\n${summaryLines}\n\n${balanceNote}\n\nCoaching tips:\n1. Start each session with your heaviest compound lift first while fresh, and use the 90–120s Rest Timer between sets.\n2. Aim to add +1 rep or +2.5 kg/5 lb when you hit the top of your rep range on all sets.\n\nTap Confirm below to save this 7-day plan into your Workout tab!`,
      actions,
    };
  }

  // 6b. Pasted single-session exercise list (auto-identify split name)
  const parsedSession = parseSingleSessionFromLines(userMessage);
  if (parsedSession) {
    actions.push({
      type: "start_workout",
      title: parsedSession.title,
      exercises: parsedSession.exercises,
    });
    actions.push({ type: "navigate", tab: "workout" });
    return {
      reply: `This looks like a **${parsedSession.title}** (${parsedSession.exercises.length} exercises)! Tap Confirm below to load these exact exercises into your Workout tab.`,
      actions,
    };
  }

  // 6c. Add a single exercise to the current workout or split day (NON-DESTRUCTIVE)
  const addExMatch = userMessage.match(
    /^\s*(?:please\s+)?(?:add|include|put|append)\s+(.+?)(?:\s+(?:to|in|into)\s+(?:my\s+|today'?s\s+)?(?:current\s+)?(?:workout|split|session|plan|routine|(\bmon|\btue|\bwed|\bthu|\bfri|\bsat|\bsun)\w*))?\s*$/i
  );
  if (
    addExMatch &&
    !/\b(water|ml|l|liter|litre|supplement|creatine|whey|omega|vitamin|food|meal|ate|calories)\b/i.test(
      lower
    )
  ) {
    const rawEx = addExMatch[1]
      .replace(/\s+(?:exercise|to\s+my\s+workout|to\s+workout|in\s+my\s+split|in\s+split)$/i, "")
      .trim();
    const setsMatch = rawEx.match(/(\d+)\s*(?:sets?|x)/i);
    const sets = setsMatch ? Math.min(10, Math.max(1, Number(setsMatch[1]))) : 3;
    const cleanName = rawEx
      .replace(/\s*\(?\d+\s*(?:sets?|x\s*\d+(?:-\d+)?)\)?/gi, "")
      .trim()
      .slice(0, 60);
    const dayPrefix = addExMatch[2]?.toLowerCase().slice(0, 3) as
      | WeekdayKey
      | undefined;

    if (cleanName.length >= 2) {
      const mg = inferMuscleGroup(cleanName);
      actions.push({
        type: "add_exercise",
        name: cleanName,
        muscleGroup: mg,
        sets,
        day: dayPrefix,
      });
      return {
        reply: `Got it! I'll add **${cleanName}** (${mg}, ${sets} sets) without touching any of your existing sets or workout data. Tap Confirm below!`,
        actions,
      };
    }
  }

  // 7. Start single-day workout (generic across all splits)
  if (
    /\b(workout|train|session|gym|split|push|pull|legs|full\s*body|upper|lower|chest|back|shoulder|arm|bicep|tricep|hiit|strength|5x5|arnold)\b/.test(
      lower
    )
  ) {
    const templateRules: Array<{ re: RegExp; id: string; label: string }> = [
      { re: /\bchest\s*(?:&|and)?\s*back\b|\barnold\b/, id: "chest_back", label: "Chest & Back (Arnold)" },
      { re: /\bchest\s*(?:&|and)?\s*tri/, id: "chest_triceps", label: "Chest & Triceps" },
      { re: /\bback\s*(?:&|and)?\s*bi/, id: "back_biceps", label: "Back & Biceps" },
      { re: /\bshoulder.*\barm|\barm.*\bshoulder/, id: "shoulders_arms", label: "Shoulders & Arms" },
      { re: /\bupper\b/, id: "upper", label: "Upper Body" },
      { re: /\blower\b/, id: "lower", label: "Lower Body" },
      { re: /\b5x5\b|\bstrength\b|\bpowerlift/, id: "strength_5x5", label: "Strength 5×5" },
      { re: /\bhiit\b|\bconditioning\b|\bfat\s*loss\b/, id: "hiit_fatloss", label: "HIIT & Conditioning" },
      { re: /\bfull\s*body\b/, id: "fullbody", label: "Full Body Express" },
      { re: /\bpush\b/, id: "push", label: "Push Day" },
      { re: /\bpull\b/, id: "pull", label: "Pull Day" },
      { re: /\blegs?\b/, id: "legs", label: "Leg Day" },
    ];

    for (const rule of templateRules) {
      if (rule.re.test(lower)) {
        actions.push({ type: "start_workout", templateId: rule.id });
        actions.push({ type: "navigate", tab: "workout" });
        return {
          reply: `Got it — ${rule.label} is ready! Confirm below to load it into your Workout tab.`,
          actions,
        };
      }
    }
  }

  // 7. Log food / meal
  if (/\b(ate|eat|had|log\s+food|log\s+meal|breakfast|lunch|dinner|snack)\b/.test(lower)) {
    const cleaned = userMessage
      .replace(/^(i\s+ate|i\s+had|log\s+meal|log\s+food|log|add)\s+/i, "")
      .trim();
    if (cleaned.length > 2) {
      const est = estimateMealLocally(cleaned);
      actions.push({
        type: "log_food",
        name: est.title,
        meal: detectMeal(lower),
        calories: est.calories,
        protein: est.protein,
        carbs: est.carbs,
        fat: est.fat,
      });
      return {
        reply: `I estimated "${est.title}" at ~${est.calories} kcal (P ${est.protein}g · C ${est.carbs}g · F ${est.fat}g). Confirm below to log it!`,
        actions,
      };
    }
  }

  // 8. Unit switching (kg/lb, cm/in)
  if (/\b(switch|change|use|convert|set)\b.*\b(kg|kgs|kilograms?|lb|lbs|pounds?|cm|cms|centimeters?|inch|inches|in)\b/.test(lower)) {
    const weightUnit = /\b(lb|lbs|pounds?)\b/.test(lower)
      ? "lb"
      : /\b(kg|kgs|kilograms?)\b/.test(lower)
      ? "kg"
      : undefined;
    const lengthUnit = /\b(inch|inches|in)\b/.test(lower)
      ? "in"
      : /\b(cm|cms|centimeters?)\b/.test(lower)
      ? "cm"
      : undefined;
    if (weightUnit || lengthUnit) {
      actions.push({ type: "set_units", weightUnit, lengthUnit });
      return {
        reply: "Ready to update your units (all existing numbers will convert automatically). Confirm below!",
        actions,
      };
    }
  }

  // 9. Wellness logging (steps, sleep, resting HR)
  const stepsMatch = lower.match(/(\d{3,6})\s*steps?\b/i);
  const sleepMatch = lower.match(/(?:slept|sleep)\s*(?:for)?\s*(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hours?)?/i);
  const rhrMatch = lower.match(/(?:resting\s*hr|heart\s*rate|rhr|bpm)\s*(?:is|at|:)?\s*(\d{2,3})/i);
  if (stepsMatch || sleepMatch || rhrMatch) {
    const steps = stepsMatch ? Number(stepsMatch[1]) : undefined;
    const sleepHours = sleepMatch ? Number(sleepMatch[1]) : undefined;
    const restingHr = rhrMatch ? Number(rhrMatch[1]) : undefined;
    actions.push({ type: "log_wellness", steps, sleepHours, restingHr });
    return {
      reply: "Got those wellness stats ready! Tap Confirm to save them for today.",
      actions,
    };
  }

  // 10. Navigation
  if (/\b(open|go\s+to|show|switch\s+to)\b/.test(lower)) {
    const tabMap: Array<[RegExp, NavTab]> = [
      [/\boverview|home|dashboard\b/, "overview"],
      [/\bworkout|gym|lift\b/, "workout"],
      [/\bcalor|food|meal|macro\b/, "calories"],
      [/\bwater|hydrat\b/, "water"],
      [/\bprogress|goal|weight|steps|sleep\b/, "progress"],
      [/\bprofile|calculator|bmi|body\s*fat|tdee|1rm\b/, "profile"],
      [/\bsetting|sync|account|backup\b/, "settings"],
    ];
    for (const [re, tab] of tabMap) {
      if (re.test(lower)) {
        actions.push({ type: "navigate", tab });
        return {
          reply: `Sure, tap Confirm to open ${tab}.`,
          actions,
        };
      }
    }
  }

  // 11. Conversational greetings, gym machine/exercise Q&A & general fitness Q&A
  if (
    /\b(lateral\s*raise|side\s*raise)\b/.test(lower) &&
    /\b(machine|stand|standing|head|pad|chest)\b/.test(lower)
  ) {
    return {
      reply:
        "That's the **Standing Lateral Raise Machine** (often a chest/forehead-supported lateral raise machine like Panatta, Prime, or Matrix)! Leaning your forehead/chest against the pad stops momentum and isolates your side delts (medial deltoids).\n\nForm tips:\n• Lead with your elbows, not your wrists, and raise to ~shoulder height.\n• Keep traps relaxed (don't shrug) and control the 2-second lowering phase.\n\nWant me to add **Standing Machine Lateral Raises** to your workout?",
      actions: [],
    };
  }
  if (/^(hi|hello|hey|yo|sup|good\s*(morning|afternoon|evening))\b/.test(lower)) {
    return {
      reply:
        "Hey! Great to see you. How's your day going? Ask me anything—from gym machines, exercise form, and meal ideas to setting up your weekly workout split or water reminders!",
      actions: [],
    };
  }
  if (/\b(thank|thanks|thx|awesome|cool|nice)\b/.test(lower) && lower.length < 40) {
    return {
      reply: "Anytime! Let me know whenever you want to chat or update anything in the app.",
      actions: [],
    };
  }
  if (/\b(protein|creatine|fat\s*loss|muscle|hypertrophy|progressive\s*overload|sleep|recovery)\b/.test(lower)) {
    return {
      reply:
        "Great question! For muscle growth & recovery, aim for ~1.6–2.2g of protein per kg of body weight, 7–9 hours of sleep, progressive overload (adding reps or weight over time), and steady hydration. Want me to calculate and apply your exact targets in Profile or set up a workout?",
      actions: [],
    };
  }

  return {
    reply:
      "I'm Pulse, your all-rounder AI assistant! You can ask me fitness/nutrition questions or tell me to control the app, like:\n• \"I drink 3L water every day, remind me on proper times\"\n• \"I ate 2 eggs and toast for breakfast\"\n• \"Log 8500 steps and 7.5 hours sleep\"\n• \"Start an upper body workout\" or paste your full weekly split!",
    actions: [],
  };
}
