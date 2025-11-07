
import { GoogleGenAI } from "@google/genai";
import { ProbeType } from '../types';

if (!process.env.API_KEY) {
  throw new Error("API_KEY environment variable is not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const getPrompt = (probeType: ProbeType, targetData: string): string => {
  const basePrompt = `
    You are 'Hack Master', an Ultimate OSINT Platform simulator. Your responses should be formatted as a JSON object.
    Generate a plausible but COMPLETELY FICTIONAL data profile based on the provided information.
    This is for a demonstration and should not contain any real data.
    The response should be detailed and structured, mimicking a real OSINT report.
  `;

  switch (probeType) {
    case ProbeType.MOBILE:
      return `${basePrompt} \n\nProbe Type: Mobile Number\nTarget: ${targetData}\n\nGenerate a fictional profile including: owner name, address, carrier, associated social media accounts, and recent known locations.`;
    case ProbeType.AADHAAR:
      return `${basePrompt} \n\nProbe Type: Aadhaar Number\nTarget: ${targetData}\n\nGenerate a fictional profile including: name, date of birth, address, linked mobile number, and recent KYC activity.`;
    case ProbeType.EMAIL:
      return `${basePrompt} \n\nProbe Type: Email Address\nTarget: ${targetData}\n\nGenerate a fictional profile including: associated name, registered services (e.g., social media, forums), potential data breaches it was part of, and associated domains.`;
    case ProbeType.VEHICLE:
      return `${basePrompt} \n\nProbe Type: Vehicle Number\nTarget: ${targetData}\n\nGenerate a fictional profile including: registered owner, vehicle model, color, registration date, insurance status, and any fictional traffic violations.`;
    case ProbeType.TEST:
      return `${basePrompt} \n\nProbe Type: Test Connection\nTarget: ${targetData}\n\nGenerate a generic system status report including fictional server uptime, latency, and system health checks.`;
    default:
      return `Please provide a valid probe type.`;
  }
};

export const runProbe = async (probeType: ProbeType, targetData: string): Promise<string> => {
  if (probeType === ProbeType.NONE || !targetData) {
    return Promise.resolve(JSON.stringify({ error: "Invalid probe type or target data." }, null, 2));
  }
  
  const model = "gemini-2.5-flash";
  const prompt = getPrompt(probeType, targetData);

  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: prompt,
    });
    
    // Clean up Gemini's response to be valid JSON
    let text = response.text.trim();
    if (text.startsWith('```json')) {
        text = text.substring(7);
    }
    if (text.endsWith('```')) {
        text = text.substring(0, text.length - 3);
    }

    // Try to parse to ensure it's valid JSON, then stringify back for display
    const parsed = JSON.parse(text);
    return JSON.stringify(parsed, null, 2);

  } catch (error) {
    console.error("Error running probe:", error);
    return JSON.stringify({
      error: "Failed to communicate with AI model.",
      details: error instanceof Error ? error.message : String(error),
    }, null, 2);
  }
};
