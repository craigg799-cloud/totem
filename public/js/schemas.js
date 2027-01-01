// What every saved record must look like. These are real JSON Schemas (draft 2020-12), one per record, checked by schema.js.
// "totem:" here is only the name of a schema. Nothing is ever saved on the phone under that name.
export const SCHEMAS = {};
const add = (schema) => { SCHEMAS[schema.$id] = schema; };

add({
  "$id": "totem:record",
  "type": "object",
  "required": ["id", "version", "source"],
  "properties": {
    "id": { "type": "string", "minLength": 1 },
    "version": { "type": "integer", "minimum": 1 },
    "source": {
      "type": "object",
      "required": ["kind"],
      "properties": {
        "kind": { "enum": ["user", "engine", "scan", "content", "import"] },
        "ref": { "type": "string", "description": "Dataset row, page or book" },
        "checkedOn": { "$ref": "#/$defs/day" },
        "checkedBy": { "type": "string" }
      }
    }
  },
  "$defs": {
    "day": { "type": "string", "pattern": "^\\d{4}-\\d{2}-\\d{2}$" },
    "time": { "type": "string", "pattern": "^([01]\\d|2[0-3]):[0-5]\\d$" },
    "stars": { "type": "integer", "minimum": 1, "maximum": 5 },
    "tap": { "type": "integer", "minimum": 1, "maximum": 5 },
    "tier": { "enum": ["free", "plus"] },
    "level": { "enum": ["Beginner", "Intermediate", "Advanced", "Elite"] },
    "goal": { "enum": ["big", "shape", "lean", "strong", "health"] },
    "amount": { "type": "number", "minimum": 0 },
    "ids": { "type": "array", "items": { "type": "string" }, "uniqueItems": true },
    "joint": { "enum": ["knee", "lower_back", "shoulder", "elbow", "wrist", "hip", "ankle", "neck"] },
    "muscle": { "enum": ["chest", "front_delts", "side_delts", "rear_delts", "biceps", "triceps", "forearms", "abs", "obliques", "traps", "upper_back", "lats", "lower_back", "glutes", "quads", "hamstrings", "adductors", "hip_flexors", "calves", "shins"] },
    "allergen": { "enum": ["celery", "gluten", "crustaceans", "eggs", "fish", "lupin", "milk", "molluscs", "mustard", "peanuts", "sesame", "soya", "sulphites", "nuts"] },
    "diet": { "enum": ["vegetarian", "vegan", "pescatarian", "halal", "kosher", "gluten_free", "dairy_free"] },
    "healthFlag": { "enum": ["heart", "bloodPressure", "diabetes", "kidney", "pregnant", "breastfeeding", "medicines", "foodHistory"] },
    "macros": {
      "type": "object",
      "required": ["kcal", "protein", "fat", "carbs"],
      "properties": {
        "kcal": { "$ref": "#/$defs/amount" }, "protein": { "$ref": "#/$defs/amount" },
        "fat": { "$ref": "#/$defs/amount" }, "carbs": { "$ref": "#/$defs/amount" },
        "fibre": { "$ref": "#/$defs/amount" }, "salt": { "$ref": "#/$defs/amount" }
      }
    }
  }
});

add({
  "$id": "totem:profile",
  "allOf": [{ "$ref": "totem:record" }],
  "required": ["training", "week", "food", "health", "privacy"],
  "properties": {
    "name": { "type": "string", "maxLength": 40 },
    "born": { "type": ["string", "null"], "pattern": "^\\d{4}-\\d{2}$" },
    "sex": { "enum": ["female", "male", null] },
    "heightCm": { "type": ["number", "null"], "minimum": 120, "maximum": 230 },
    "units": { "enum": ["metric", "imperial"] },
    "bodyFat": {
      "type": ["object", "null"],
      "properties": { "pct": { "type": "number", "minimum": 3, "maximum": 65 }, "method": { "enum": ["dexa", "bodpod", "calipers", "scales", "guess"] } }
    },
    "training": {
      "type": "object",
      "required": ["days", "minutes", "kit"],
      "properties": {
        "experience": { "enum": ["new", "under1", "1to3", "3plus"] },
        "days": { "type": "integer", "minimum": 2, "maximum": 6 },
        "minutes": { "enum": [20, 40, 60, 90] },
        "kit": { "enum": ["gym", "home", "bar", "none"] },
        "equipment": { "$ref": "totem:record#/$defs/ids" },
        "lifts": {
          "type": "object", "description": "What they say they can lift now. Checked in the first two weeks", "additionalProperties": false,
          "properties": { "squat": { "$ref": "#/$defs/lift" }, "bench": { "$ref": "#/$defs/lift" }, "deadlift": { "$ref": "#/$defs/lift" } }
        }
      }
    },
    "week": {
      "type": "object",
      "properties": {
        "pattern": { "enum": ["regular", "shifts", "changes"] },
        "job": { "enum": ["sitting", "feet", "physical"] },
        "nights": { "type": "boolean" },
        "checkInDay": { "type": "integer", "minimum": 0, "maximum": 6, "description": "0 is Sunday" },
        "rota": {
          "type": ["object", "null"],
          "required": ["on", "off", "start"],
          "properties": {
            "on": { "type": "integer", "minimum": 1, "maximum": 28 }, "off": { "type": "integer", "minimum": 1, "maximum": 28 },
            "start": { "$ref": "totem:record#/$defs/day", "description": "A first working day" }
          }
        }
      }
    },
    "food": {
      "type": "object",
      "properties": {
        "diets": { "type": "array", "items": { "$ref": "totem:record#/$defs/diet" } },
        "allergens": { "type": "array", "items": { "$ref": "totem:record#/$defs/allergen" } },
        "otherAllergy": { "type": "string", "maxLength": 80 },
        "never": { "$ref": "totem:record#/$defs/ids" },
        "favourites": { "$ref": "totem:record#/$defs/ids" },
        "cuisines": { "$ref": "totem:record#/$defs/ids" },
        "cookMinutes": { "enum": [10, 30, 90] },
        "budget": { "enum": ["tight", "middle", "easy"] },
        "shop": { "type": "string", "maxLength": 40 },
        "cupboard": { "$ref": "totem:record#/$defs/ids" }
      }
    },
    "health": {
      "type": "object",
      "properties": {
        "flags": { "type": "array", "items": { "$ref": "totem:record#/$defs/healthFlag" } },
        "sore": { "type": "array", "items": { "$ref": "totem:record#/$defs/joint" } },
        "cleared": { "type": "boolean", "description": "My care team says it's fine" },
        "gpNote": { "type": "boolean", "description": "My GP knows about a lower calorie floor" }
      }
    },
    "privacy": { "type": "object", "properties": { "hideNumbers": { "type": "boolean" }, "cycle": { "type": "boolean" } } }
  },
  "$defs": {
    "lift": { "type": "object", "required": ["kg", "reps"], "properties": { "kg": { "type": "number", "minimum": 1, "maximum": 500 }, "reps": { "type": "integer", "minimum": 1, "maximum": 20 } } }
  }
});

add({
  "$id": "totem:goal",
  "allOf": [{ "$ref": "totem:record" }],
  "required": ["goal", "category", "mode", "startedOn"],
  "properties": {
    "goal": { "$ref": "totem:record#/$defs/goal" },
    "category": { "type": "string" },
    "mode": { "enum": ["surplus", "recomp", "hold", "deficit", "noNumbers"] },
    "suggested": { "type": "string" },
    "ratePctPerWeek": { "type": "number", "minimum": 0, "maximum": 1 },
    "startedOn": { "$ref": "totem:record#/$defs/day" },
    "targets": { "$ref": "totem:record#/$defs/macros" },
    "floorKcal": { "$ref": "totem:record#/$defs/amount" },
    "learnedKcal": { "type": "number", "description": "What the weekly checks have added or taken off" },
    "expectPctPerWeek": { "type": "number", "minimum": 0, "maximum": 5, "description": "How fast weight should really move on these calories" },
    "summedAtKg": { "$ref": "totem:record#/$defs/amount" },
    "pause": { "type": ["object", "null"], "description": "A break from a deficit", "required": ["on", "rate"], "properties": { "on": { "$ref": "totem:record#/$defs/day" }, "rate": { "type": "number" } } }
  }
});

add({
  "$id": "totem:measurement",
  "allOf": [{ "$ref": "totem:record" }],
  "required": ["on"],
  "properties": {
    "on": { "$ref": "totem:record#/$defs/day" },
    "weightKg": { "type": "number", "minimum": 30, "maximum": 300 },
    "tapeCm": {
      "type": "object",
      "additionalProperties": false,
      "properties": {
        "waist": { "type": "number", "minimum": 40, "maximum": 220 }, "neck": { "type": "number", "minimum": 20, "maximum": 70 }, "hips": { "type": "number", "minimum": 50, "maximum": 220 },
        "chest": { "type": "number", "minimum": 50, "maximum": 220 }, "shoulders": { "type": "number", "minimum": 70, "maximum": 220 },
        "armL": { "type": "number", "minimum": 15, "maximum": 70 }, "armR": { "type": "number", "minimum": 15, "maximum": 70 }, "thighL": { "type": "number", "minimum": 25, "maximum": 110 }, "thighR": { "type": "number", "minimum": 25, "maximum": 110 }
      }
    }
  }
});

add({
  "$id": "totem:session",
  "allOf": [{ "$ref": "totem:record" }],
  "required": ["on", "programmeId", "sessionKey", "sets"],
  "properties": {
    "on": { "$ref": "totem:record#/$defs/day" },
    "programmeId": { "type": "string" },
    "sessionKey": { "type": "string" },
    "title": { "type": "string", "maxLength": 60, "description": "The name it had that day, so old sessions still read right" },
    "minutes": { "type": "integer", "minimum": 0 },
    "express": { "type": "boolean", "description": "A 10 to 20 minute version. Counts the same" },
    "deload": { "type": "boolean" },
    "startedAt": { "type": "integer" },
    "readiness": { "type": ["integer", "null"], "minimum": 0, "maximum": 100 },
    "roughDay": { "type": "boolean" },
    "sets": {
      "type": "array",
      "items": {
        "type": "object", "required": ["exerciseId", "kind"],
        "properties": {
          "exerciseId": { "type": "string" }, "kind": { "enum": ["warmup", "top", "backoff", "work", "skill"] },
          "kg": { "type": "number" }, "reps": { "type": "integer" }, "seconds": { "type": "integer" },
          "rir": { "type": "integer", "minimum": 0, "maximum": 5 }, "feel": { "enum": ["light", "spot", "heavy"] },
          "fullRange": { "type": "boolean" }, "clean": { "type": "boolean" }, "at": { "type": "integer" }
        }
      }
    }
  }
});

add({
  "$id": "totem:readiness",
  "allOf": [{ "$ref": "totem:record" }],
  "required": ["on", "sleep", "energy", "soreness", "stress"],
  "properties": {
    "on": { "$ref": "totem:record#/$defs/day" },
    "sleep": { "$ref": "totem:record#/$defs/tap" }, "energy": { "$ref": "totem:record#/$defs/tap" },
    "soreness": { "$ref": "totem:record#/$defs/tap" }, "stress": { "$ref": "totem:record#/$defs/tap" },
    "pain": { "type": "array", "items": { "$ref": "totem:record#/$defs/joint" } },
    "asPlanned": { "type": "boolean", "description": "They asked for the full session anyway" },
    "chest": { "type": "boolean", "description": "Chest pain or feeling faint was ticked today" }
  }
});

add({
  "$id": "totem:dayLog",
  "allOf": [{ "$ref": "totem:record" }],
  "required": ["on"],
  "properties": {
    "on": { "$ref": "totem:record#/$defs/day" },
    "eaten": { "$ref": "totem:record#/$defs/macros" },
    "food": {
      "type": "array", "maxItems": 60, "description": "What was eaten, in order. eaten is always the total of these",
      "items": {
        "type": "object", "required": ["name", "kcal", "protein", "fat", "carbs"],
        "properties": {
          "name": { "type": "string", "minLength": 1, "maxLength": 90 }, "foodId": { "type": "string" }, "recipeId": { "type": "string" }, "grams": { "$ref": "totem:record#/$defs/amount" },
          "slot": { "type": "string" }, "kcal": { "$ref": "totem:record#/$defs/amount" }, "protein": { "$ref": "totem:record#/$defs/amount" }, "fat": { "$ref": "totem:record#/$defs/amount" },
          "carbs": { "$ref": "totem:record#/$defs/amount" }, "fibre": { "$ref": "totem:record#/$defs/amount" }, "salt": { "$ref": "totem:record#/$defs/amount" }
        }
      }
    },
    "complete": { "type": "boolean", "description": "The user said the food log is finished for the day" },
    "steps": { "type": "integer", "minimum": 0 },
    "habits": { "type": "object", "additionalProperties": { "type": "boolean" } },
    "taken": { "type": "object", "additionalProperties": { "type": "boolean" }, "description": "Supplements ticked off" },
    "away": { "enum": ["ill", "holiday", "offgrid"] },
    "free": { "type": "integer", "minimum": 0, "maximum": 180, "description": "Minutes they said they had for training" },
    "night": { "type": "boolean", "description": "Working a night shift that started this day" }
  }
});

add({
  "$id": "totem:scan",
  "description": "Numbers only. Nothing else is allowed in here.",
  "type": "object",
  "additionalProperties": false,
  "required": ["id", "version", "source", "on", "engine", "takes", "measures"],
  "properties": {
    "id": { "type": "string", "maxLength": 40 },
    "version": { "type": "integer" },
    "source": { "$ref": "totem:record#/properties/source" },
    "on": { "$ref": "totem:record#/$defs/day" },
    "engine": { "type": "string", "maxLength": 40 },
    "takes": { "type": "integer", "minimum": 1, "maximum": 6 },
    "measures": {
      "type": "object",
      "additionalProperties": false,
      "properties": {
        "shoulderTiltDeg": { "$ref": "#/$defs/reading" }, "hipTiltDeg": { "$ref": "#/$defs/reading" }, "headForwardDeg": { "$ref": "#/$defs/reading" },
        "shouldersForwardPct": { "$ref": "#/$defs/reading" }, "pelvicTiltDeg": { "$ref": "#/$defs/reading" }, "kneeGapRatio": { "$ref": "#/$defs/reading" },
        "handHeightGapPct": { "$ref": "#/$defs/reading" }, "shoulderWaistOutline": { "$ref": "#/$defs/reading" }
      }
    }
  },
  "$defs": {
    "reading": {
      "type": "object", "additionalProperties": false, "required": ["value", "spread", "trust"],
      "properties": { "value": { "type": "number" }, "spread": { "type": "number", "minimum": 0 }, "trust": { "enum": ["good", "fair", "low"] } }
    }
  }
});

add({
  "$id": "totem:postureTest",
  "allOf": [{ "$ref": "totem:record" }],
  "required": ["on", "test", "score"],
  "properties": {
    "on": { "$ref": "totem:record#/$defs/day" },
    "test": { "enum": ["wall_angel", "overhead_squat", "toe_touch", "rotation", "knee_to_wall", "balance"] },
    "left": { "type": "number" }, "right": { "type": "number" }, "value": { "type": "number" },
    "unit": { "enum": ["cm", "deg", "s", "none"] },
    "score": { "type": "integer", "minimum": 0, "maximum": 3 }
  }
});

add({
  "$id": "totem:healthDay",
  "allOf": [{ "$ref": "totem:record" }],
  "required": ["on"],
  "properties": {
    "on": { "$ref": "totem:record#/$defs/day" },
    "bpm": { "type": "integer", "minimum": 25, "maximum": 220, "description": "Resting heart rate" },
    "sleepHours": { "type": "number", "minimum": 0, "maximum": 20 },
    "bp": { "type": "array", "maxItems": 12, "items": { "type": "object", "required": ["sys", "dia"], "additionalProperties": false, "properties": { "sys": { "type": "integer", "minimum": 50, "maximum": 260 }, "dia": { "type": "integer", "minimum": 30, "maximum": 160 } } } }
  }
});

add({
  "$id": "totem:checkIn",
  "allOf": [{ "$ref": "totem:record" }],
  "required": ["weekOf", "sessions", "energy"],
  "properties": {
    "weekOf": { "$ref": "totem:record#/$defs/day" },
    "averageKg": { "type": ["number", "null"] },
    "trendPctPerWeek": { "type": ["number", "null"] },
    "sessions": { "type": "object", "required": ["done", "planned"], "properties": { "done": { "type": "integer" }, "planned": { "type": "integer" } } },
    "readinessAverage": { "type": ["integer", "null"] },
    "liftsDown": { "type": "boolean" },
    "off": { "type": "array", "items": { "enum": ["dizzy", "period", "eating", "pain"] } },
    "energy": { "type": "object", "required": ["before", "after", "why"], "properties": { "before": { "type": ["number", "null"] }, "after": { "type": ["number", "null"] }, "why": { "type": "string" }, "flag": { "type": ["string", "null"] } } },
    "redFlags": { "$ref": "totem:record#/$defs/ids" }
  }
});

add({
  "$id": "totem:checklist",
  "allOf": [{ "$ref": "totem:record" }],
  "required": ["weekOf", "items"],
  "properties": {
    "weekOf": { "$ref": "totem:record#/$defs/day" },
    "items": {
      "type": "array",
      "items": {
        "type": "object", "required": ["id", "kind", "text", "done"],
        "properties": {
          "id": { "type": "string" },
          "kind": { "enum": ["session", "food", "supplement", "habit", "move", "stretch"] },
          "text": { "type": "string" },
          "why": { "type": "string" },
          "swaps": { "type": "array", "maxItems": 3, "items": { "type": "object", "properties": { "label": { "type": "string" }, "sessionKey": { "type": "string" } } } },
          "done": { "type": "boolean" }
        }
      }
    }
  }
});

add({
  "$id": "totem:mealPlan",
  "allOf": [{ "$ref": "totem:record" }],
  "required": ["weekOf", "days"],
  "properties": {
    "weekOf": { "$ref": "totem:record#/$defs/day" },
    "for": { "type": "object", "description": "The daily numbers it was planned for", "properties": { "kcal": { "type": "number" }, "protein": { "type": "number" } } },
    "short": { "type": "integer", "minimum": 0, "description": "Grams of protein a day the plan couldn't find" },
    "days": {
      "type": "array", "minItems": 7, "maxItems": 7,
      "items": {
        "type": "object", "required": ["on", "meals"],
        "properties": {
          "on": { "$ref": "totem:record#/$defs/day" },
          "meals": {
            "type": "array",
            "items": {
              "type": "object", "required": ["slot", "recipeId", "portioning", "scale"],
              "properties": { "slot": { "type": "string" }, "at": { "$ref": "totem:record#/$defs/time" }, "recipeId": { "type": "string" }, "portioning": { "enum": ["healthy", "build", "lean"] }, "scale": { "type": "number", "minimum": 0.8, "maximum": 1.3 }, "leftover": { "type": "boolean" }, "locked": { "type": "boolean" } }
            }
          },
          "total": { "$ref": "totem:record#/$defs/macros" }
        }
      }
    }
  }
});

add({
  "$id": "totem:shoppingList",
  "allOf": [{ "$ref": "totem:record" }],
  "required": ["weekOf", "items"],
  "properties": {
    "weekOf": { "$ref": "totem:record#/$defs/day" },
    "items": {
      "type": "array",
      "items": {
        "type": "object", "required": ["label", "aisle", "ticked"],
        "properties": {
          "foodId": { "type": "string" }, "label": { "type": "string" }, "aisle": { "type": "string" },
          "needGrams": { "type": "number" }, "packs": { "type": "array", "items": { "type": "object", "properties": { "label": { "type": "string" }, "count": { "type": "integer" } } } },
          "pounds": { "type": "number" }, "ticked": { "type": "boolean" }, "typedByHand": { "type": "boolean" }
        }
      }
    },
    "totalPounds": { "type": "number" },
    "pricesCheckedOn": { "$ref": "totem:record#/$defs/day" }
  }
});

add({
  "$id": "totem:exercise",
  "allOf": [{ "$ref": "totem:record" }],
  "required": ["name", "pattern", "muscles", "equipment", "stars", "type", "cues", "range", "flags", "swaps"],
  "properties": {
    "name": { "type": "string" },
    "pattern": { "enum": ["squat", "hinge", "push", "overhead", "pull", "carry", "single_leg", "isolation", "core", "mobility"] },
    "muscles": {
      "type": "object", "required": ["main", "helpers"],
      "properties": { "main": { "type": "array", "minItems": 1, "items": { "$ref": "totem:record#/$defs/muscle" } }, "helpers": { "type": "array", "items": { "$ref": "totem:record#/$defs/muscle" } } }
    },
    "equipment": { "$ref": "totem:record#/$defs/ids" },
    "stars": { "$ref": "totem:record#/$defs/stars" },
    "type": { "enum": ["load", "reps", "time"] },
    "perHand": { "type": "boolean" },
    "stepKg": { "type": "number" },
    "perSide": { "type": "boolean" },
    "bag": { "type": "boolean", "description": "A loaded backpack can stand in for the dumbbell" },
    "start": { "type": "object", "description": "rel: how its best usually compares with the main lift of its kind. The first weight comes from it", "required": ["line", "rel"], "properties": { "line": { "enum": ["squat", "hinge", "push", "overhead", "pull"] }, "rel": { "type": "number", "minimum": 0, "maximum": 2 }, "bodyweight": { "type": "boolean" } } },
    "dose": { "type": "array", "minItems": 2, "maxItems": 2, "items": { "type": "integer" }, "description": "Reps or seconds, for a move that isn't loaded" },
    "restClass": { "enum": ["heavy", "compound", "assist", "isolation", "pump", "skill"] },
    "still": { "type": "boolean", "description": "No moving figure yet, so it shows the muscles instead" },
    "cues": { "type": "array", "minItems": 3, "maxItems": 4, "items": { "type": "string", "maxLength": 110 } },
    "feel": { "type": "string" },
    "range": { "enum": ["builds", "holds", "neutral"] },
    "needsRange": { "type": "array", "items": { "enum": ["squat", "ankle", "shoulder", "hip_hinge", "rotation"] } },
    "flags": { "type": "array", "items": { "$ref": "totem:record#/$defs/joint" } },
    "swaps": {
      "type": "object",
      "properties": { "home": { "$ref": "totem:record#/$defs/ids" }, "easier": { "$ref": "totem:record#/$defs/ids" }, "harder": { "$ref": "totem:record#/$defs/ids" }, "kind": { "type": "object", "additionalProperties": { "$ref": "totem:record#/$defs/ids" } } }
    },
    "lift": { "type": "string", "description": "Key of its animation in LIFTS" }
  }
});

add({
  "$id": "totem:equipment",
  "allOf": [{ "$ref": "totem:record" }],
  "required": ["name", "group"],
  "properties": {
    "name": { "type": "string" },
    "group": { "enum": ["free_weights", "benches", "bodyweight", "machines", "bands_mobility", "household", "cardio", "measuring"] },
    "loads": { "type": ["object", "null"], "properties": { "minKg": { "type": "number" }, "maxKg": { "type": "number" }, "stepKg": { "type": "number" } } },
    "insteadOf": { "$ref": "totem:record#/$defs/ids" }
  }
});

add({
  "$id": "totem:programme",
  "allOf": [{ "$ref": "totem:record" }],
  "required": ["name", "style", "stars", "days", "tier", "weeks", "sessions"],
  "properties": {
    "name": { "type": "string" },
    "style": { "enum": ["linear", "double", "top_set", "undulating", "volume", "skills", "express", "gentle"] },
    "inspiredBy": { "type": "string" },
    "principle": { "type": "string" },
    "stars": { "$ref": "totem:record#/$defs/stars" },
    "days": { "type": "array", "items": { "type": "integer", "minimum": 1, "maximum": 6 } },
    "goals": { "type": "array", "items": { "$ref": "totem:record#/$defs/goal" } },
    "tier": { "$ref": "totem:record#/$defs/tier" },
    "weeks": { "type": "integer", "minimum": 1, "maximum": 16 },
    "sessions": {
      "type": "array", "minItems": 1,
      "items": {
        "type": "object", "required": ["key", "name", "slots"],
        "properties": {
          "key": { "type": "string" }, "name": { "type": "string" },
          "slots": {
            "type": "array", "minItems": 1,
            "items": {
              "type": "object", "required": ["moves", "sets", "lo", "hi", "minRir"],
              "properties": {
                "moves": { "$ref": "totem:record#/$defs/ids", "description": "Best first. The first one the person can do is used" },
                "sets": { "type": "integer", "minimum": 1, "maximum": 6 }, "lo": { "type": "integer" }, "hi": { "type": "integer" }, "minRir": { "type": "integer", "minimum": 0, "maximum": 4 },
                "secs": { "type": "array", "minItems": 2, "maxItems": 2, "items": { "type": "integer" } },
                "more": { "type": "boolean", "description": "Only when there's time" },
                "back": { "type": "object", "required": ["sets", "lo", "hi", "share"], "properties": { "sets": { "type": "integer" }, "lo": { "type": "integer" }, "hi": { "type": "integer" }, "share": { "type": "number", "description": "Share of the top set's weight" } } },
                "then": { "type": "object", "required": ["moves", "sets", "lo", "hi"], "description": "What the slot becomes after stageAfter sessions" },
                "focus": { "type": "string" }
              }
            }
          }
        }
      }
    },
    "stageAfter": { "type": "integer" }, "climb": { "type": "boolean", "description": "Sets go up a little each week" }, "about": { "type": "string" }
  }
});

add({
  "$id": "totem:skill",
  "allOf": [{ "$ref": "totem:record" }],
  "required": ["tree", "step", "exerciseId", "stars", "standard", "tier"],
  "properties": {
    "tree": { "enum": ["push", "pull", "legs", "core", "mobility"] },
    "step": { "type": "integer", "minimum": 1 },
    "exerciseId": { "type": "string" },
    "variant": { "type": "string" },
    "stars": { "$ref": "totem:record#/$defs/stars" },
    "tier": { "$ref": "totem:record#/$defs/tier" },
    "standard": {
      "type": "object", "required": ["sets"],
      "properties": { "sets": { "type": "integer" }, "reps": { "type": "integer" }, "repsFemale": { "type": "integer" }, "seconds": { "type": "integer" }, "perSide": { "type": "boolean" } }
    },
    "pattern": { "enum": ["squat", "hinge", "push", "overhead", "pull"], "description": "Which strength pattern a step of three stars or more speaks for" }
  }
});

add({
  "$id": "totem:plan",
  "allOf": [{ "$ref": "totem:record" }],
  "required": ["programmeId", "startedOn", "perWeek"],
  "properties": {
    "programmeId": { "type": "string" },
    "best": { "type": "string", "description": "The best fit, if that one is a Plus programme" },
    "startedOn": { "$ref": "totem:record#/$defs/day" },
    "perWeek": { "type": "integer", "minimum": 1, "maximum": 6 },
    "focus": { "type": "array", "maxItems": 2, "items": { "type": "string" }, "description": "Weak points on the Bodybuilder track" },
    "focusOn": { "$ref": "totem:record#/$defs/day" },
    "phase": { "type": "object", "required": ["n", "on"], "properties": { "n": { "type": "integer", "minimum": 0, "maximum": 3 }, "on": { "$ref": "totem:record#/$defs/day" } } },
    "picked": { "type": "boolean", "description": "They chose it themselves, so the app won't change it without asking" }
  }
});
