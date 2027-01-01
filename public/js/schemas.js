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
    "summedAtKg": { "$ref": "totem:record#/$defs/amount" }
  }
});
