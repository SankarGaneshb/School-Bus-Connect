import { GoogleGenAI } from "@google/genai";
import { GroundingInfo } from "../types";

// Initialize the client with the API key from the environment
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Uses Gemini with Google Maps Grounding to get information about a location.
 * This helps parents verify the bus stop environment or check for nearby landmarks.
 */
export const getLocationInsights = async (query: string): Promise<GroundingInfo> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: query,
      config: {
        tools: [{ googleMaps: {} }],
      },
    });

    const text = response.text || "No details available.";
    
    // Extract grounding chunks if available to provide links
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const sources = chunks
      .map((chunk: any) => {
        if (chunk.web) {
          return { title: chunk.web.title || "Web Source", uri: chunk.web.uri || "#" };
        }
        if (chunk.maps) {
          return { title: chunk.maps.title || "Google Maps", uri: chunk.maps.uri || "#" };
        }
        return null;
      })
      .filter((s): s is { title: string; uri: string } => s !== null);

    return { text, sources };
  } catch (error) {
    console.error("Gemini API Error:", error);
    return {
      text: "Unable to retrieve location insights at this time.",
      sources: []
    };
  }
};