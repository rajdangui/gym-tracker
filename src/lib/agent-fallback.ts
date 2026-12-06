import type { MealCategory, NavTab } from "@/types/tracker";
import type { AgentAction, GoalPatch } from "./agent-types";
import { estimateMealLocally } from "./nutrition-db";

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

  // 6. Start workout
  if (/\b(workout|train|session|gym|push|pull|legs|full\s*body)\b/.test(lower)) {
    if (/\bpush\b/.test(lower)) {
      actions.push({ type: "start_workout", templateId: "push" });
      actions.push({ type: "navigate", tab: "workout" });
      return {
        reply: "Let's hit Push Day! Confirm below to load your Push workout and open the tracker.",
        actions,
      };
    }
    if (/\bpull\b/.test(lower)) {
      actions.push({ type: "start_workout", templateId: "pull" });
      actions.push({ type: "navigate", tab: "workout" });
      return {
        reply: "Pull Day coming up! Confirm below to load your Pull workout.",
        actions,
      };
    }
    if (/\blegs?\b/.test(lower)) {
      actions.push({ type: "start_workout", templateId: "legs" });
      actions.push({ type: "navigate", tab: "workout" });
      return {
        reply: "Leg Day! Confirm below to load your Leg workout.",
        actions,
      };
    }
    if (/\bfull\s*body\b/.test(lower)) {
      actions.push({ type: "start_workout", templateId: "fullbody" });
      actions.push({ type: "navigate", tab: "workout" });
      return {
        reply: "Full Body Express ready! Confirm below to start.",
        actions,
      };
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

  // 11. Conversational greetings & general fitness Q&A
  if (/^(hi|hello|hey|yo|sup|good\s*(morning|afternoon|evening))\b/.test(lower)) {
    return {
      reply:
        "Hey! Great to see you. How's your day going? Ask me anything—from general questions, meal ideas, and training science to setting up your water reminders or logging a workout!",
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
      "I'm Pulse, your all-rounder AI assistant! You can chat with me about anything or ask me to control the app, like:\n• \"I drink 3L water every day, remind me on proper times\"\n• \"I ate 2 eggs and toast for breakfast\"\n• \"Log 8500 steps and 7.5 hours sleep\"\n• \"Switch units to lbs and inches\"\n• \"Start a push day workout\"",
    actions: [],
  };
}
