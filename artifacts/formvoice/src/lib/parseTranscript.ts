export type FormState = {
  projectName: string;
  date: string;
  inspectorCrew: string;
  testPitNumber: string;
  addressLocation: string;
  gpsCoordinates: string;
  utilityType: string;
  utilitySize: string;
  utilityMaterial: string;
  depthToTop: string;
  surfaceConditions: string;
  excavationMethod: string;
  findingsObservations: string;
  safetyConcerns: string;
  photosTaken: string;
  additionalNotes: string;
};

const numberWords: Record<string, string> = {
  one: "1", two: "2", three: "3", four: "4", five: "5",
  six: "6", seven: "7", eight: "8", nine: "9", ten: "10",
  eleven: "11", twelve: "12"
};

function normalizeNumbers(text: string): string {
  let normalized = text;
  for (const [word, num] of Object.entries(numberWords)) {
    normalized = normalized.replace(new RegExp(`\\b${word}\\b`, 'gi'), num);
  }
  return normalized;
}

export function parseTranscript(text: string): Partial<FormState> {
  const result: Partial<FormState> = {};
  const lowerText = text.toLowerCase();
  const normalizedText = normalizeNumbers(lowerText);

  if (lowerText.includes("water main") || lowerText.includes(" water ")) result.utilityType = "Water";
  if (lowerText.includes(" gas ")) result.utilityType = "Gas";
  if (lowerText.includes(" electric") || lowerText.includes("electrical")) result.utilityType = "Electric";
  if (lowerText.includes(" sewer")) result.utilityType = "Sewer";
  if (lowerText.includes(" storm")) result.utilityType = "Storm";
  if (lowerText.includes(" telecom") || lowerText.includes("telecommunication") || lowerText.includes("fiber")) result.utilityType = "Telecom";

  if (lowerText.includes("ductile iron")) result.utilityMaterial = "Ductile Iron";
  if (lowerText.includes("cast iron")) result.utilityMaterial = "Cast Iron";
  if (lowerText.includes(" pvc")) result.utilityMaterial = "PVC";
  if (lowerText.includes(" hdpe")) result.utilityMaterial = "HDPE";
  if (lowerText.includes(" copper")) result.utilityMaterial = "Copper";
  if (lowerText.includes(" steel")) result.utilityMaterial = "Steel";
  if (lowerText.includes(" concrete")) result.utilityMaterial = "Concrete";

  if (lowerText.includes("vac truck")) result.excavationMethod = "Vac Truck";
  if (lowerText.includes("hydro excavation")) result.excavationMethod = "Hydro Excavation";
  if (lowerText.includes("hand dig") || lowerText.includes("hand dug")) result.excavationMethod = "Hand Dig";

  if (lowerText.includes("photos taken") || lowerText.includes("pictures taken")) result.photosTaken = "Yes";
  if (lowerText.includes("no photos") || lowerText.includes("no pictures")) result.photosTaken = "No";

  // Depth matching
  const depthMatch = normalizedText.match(/(\d+(?:\.\d+)?)\s*(?:feet|ft|')\s*(?:(\d+)\s*(?:inches|in|in\.|"|''))?/);
  if (depthMatch) {
    const feet = depthMatch[1];
    const inches = depthMatch[2] || "0";
    result.depthToTop = `${feet} feet ${inches} inches`;
  } else {
    // try just feet
    const feetOnlyMatch = normalizedText.match(/(\d+(?:\.\d+)?)\s*(?:feet|ft)/);
    if (feetOnlyMatch) {
      result.depthToTop = `${feetOnlyMatch[1]} feet 0 inches`;
    }
  }

  const testPitMatch = normalizedText.match(/test pit (?:number )?(\d+)/);
  if (testPitMatch) {
    result.testPitNumber = testPitMatch[1];
  }

  const projectMatch = lowerText.match(/project (?:name )?(?:is )?(.+?)(?:\.|,|$)/);
  if (projectMatch) {
    result.projectName = projectMatch[1].trim();
  }

  const inspectorMatch = lowerText.match(/(?:inspector|crew) (.+?)(?:\.|,|$)/);
  if (inspectorMatch) {
    result.inspectorCrew = inspectorMatch[1].trim();
  }

  const addressMatch = lowerText.match(/(?:address|location) (.+?)(?:\.|,|$)/);
  if (addressMatch) {
    result.addressLocation = addressMatch[1].trim();
  }

  return result;
}
