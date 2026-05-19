type TextRecognitionModule = {
  recognize: (imageUri: string) => Promise<{ text?: string }>;
};

declare const require: (name: string) => TextRecognitionModule;

export async function recognizeReceiptText(imageUri: string) {
  try {
    const TextRecognition = require("@react-native-ml-kit/text-recognition");
    const result = await TextRecognition.recognize(imageUri);
    return result.text ?? "";
  } catch {
    return "";
  }
}
