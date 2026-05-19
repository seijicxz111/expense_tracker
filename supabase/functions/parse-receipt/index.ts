import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { GoogleGenerativeAI, SchemaType } from "npm:@google/generative-ai";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type"
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const { imageBase64, ocrText = "" } = await req.json();
  const apiKey = Deno.env.get("GEMINI_API_KEY");
  if (!apiKey) {
    return Response.json({ error: "Missing GEMINI_API_KEY" }, { status: 500, headers: corsHeaders });
  }

  const ai = new GoogleGenerativeAI(apiKey);
  const model = ai.getGenerativeModel({
    model: "gemini-1.5-flash",
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: {
        type: SchemaType.OBJECT,
        properties: {
          merchant: { type: SchemaType.STRING },
          date: { type: SchemaType.STRING },
          total: { type: SchemaType.NUMBER },
          items: {
            type: SchemaType.ARRAY,
            items: {
              type: SchemaType.OBJECT,
              properties: {
                name: { type: SchemaType.STRING },
                quantity: { type: SchemaType.NUMBER },
                price: { type: SchemaType.NUMBER }
              },
              required: ["name", "quantity", "price"]
            }
          }
        },
        required: ["merchant", "date", "total", "items"]
      }
    }
  });

  const result = await model.generateContent([
    { text: `Extract structured receipt data. Prefer OCR text when useful:\n${ocrText}` },
    { inlineData: { mimeType: "image/jpeg", data: imageBase64 } }
  ]);

  return new Response(result.response.text(), {
    headers: { ...corsHeaders, "Content-Type": "application/json" }
  });
});
