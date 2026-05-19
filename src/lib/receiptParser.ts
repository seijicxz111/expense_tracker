import Constants from "expo-constants";
import * as FileSystem from "expo-file-system/legacy";
import { GoogleGenerativeAI, SchemaType, type Schema } from "@google/generative-ai";
import { ParsedReceipt } from "@/types/expense";
import { createId } from "@/lib/id";
import { parsedReceiptSchema } from "@/lib/validation";

const extra = Constants.expoConfig?.extra ?? {};
const geminiApiKey = String(extra.geminiApiKey || process.env.EXPO_PUBLIC_GEMINI_API_KEY || "");

const receiptSchema: Schema = {
  type: SchemaType.OBJECT,
  properties: {
    merchant: { type: SchemaType.STRING },
    date: { type: SchemaType.STRING, description: "ISO date if possible" },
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
};

export async function parseReceiptImage(imageUri: string, ocrText = ""): Promise<ParsedReceipt> {
  if (!geminiApiKey) {
    return parsedReceiptSchema.parse({
      merchant: "Receipt scan",
      date: new Date().toISOString().slice(0, 10),
      total: 0,
      items: []
    });
  }

  const base64 = await FileSystem.readAsStringAsync(imageUri, { encoding: "base64" });
  const ai = new GoogleGenerativeAI(geminiApiKey);
  const model = ai.getGenerativeModel({
    model: "gemini-1.5-flash",
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: receiptSchema
    }
  });

  const result = await model.generateContent([
    {
      text: `Extract merchant, purchase date, total, and line items from this receipt. Use numbers only for prices. Prefer this OCR text when it is useful:\n${ocrText}`
    },
    {
      inlineData: {
        mimeType: "image/jpeg",
        data: base64
      }
    }
  ]);

  const parsed = parsedReceiptSchema.parse(JSON.parse(result.response.text()));
  return {
    ...parsed,
    items: parsed.items.map((item) => ({ ...item, id: item.id || createId("item") }))
  };
}
