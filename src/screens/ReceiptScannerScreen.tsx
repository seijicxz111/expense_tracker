import { useState } from "react";
import { Image, View } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import { Button, ActivityIndicator, Text } from "react-native-paper";
import { Screen } from "@/components/Screen";
import { ExpenseForm } from "@/components/ExpenseForm";
import { recognizeReceiptText } from "@/lib/ocr";
import { parseReceiptImage } from "@/lib/receiptParser";
import { ParsedReceipt } from "@/types/expense";

export function ReceiptScannerScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [camera, setCamera] = useState<CameraView | null>(null);
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [parsed, setParsed] = useState<ParsedReceipt | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleImage(uri: string) {
    setImageUri(uri);
    setLoading(true);
    try {
      const ocrText = await recognizeReceiptText(uri);
      setParsed(await parseReceiptImage(uri, ocrText));
    } finally {
      setLoading(false);
    }
  }

  async function takePhoto() {
    if (!camera) return;
    const photo = await camera.takePictureAsync({ quality: 0.85 });
    if (photo?.uri) await handleImage(photo.uri);
  }

  async function pickImage() {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.85 });
    if (!result.canceled) await handleImage(result.assets[0].uri);
  }

  if (!permission?.granted) {
    return (
      <Screen title="Scan Receipt" subtitle="Camera permission is needed to capture receipts.">
        <View className="gap-3 rounded-lg bg-mist p-4">
          <Text variant="titleMedium" className="font-bold">
            Receipt capture
          </Text>
          <Text className="text-muted">Use a flat surface, keep all totals visible, and crop out clutter when possible.</Text>
        </View>
        <Button mode="contained" icon="camera-outline" onPress={requestPermission}>
          Enable camera
        </Button>
        <Button mode="outlined" icon="image-outline" onPress={pickImage}>
          Choose from gallery
        </Button>
      </Screen>
    );
  }

  return (
    <Screen title="Scan Receipt" subtitle="Capture a receipt, review the AI result, then save it locally.">
      {!parsed ? (
        <View className="gap-4">
          <View className="flex-row gap-3">
            <View className="flex-1 rounded-lg bg-mist p-3">
              <Text className="text-muted">step 1</Text>
              <Text className="font-bold text-ink">Capture</Text>
            </View>
            <View className="flex-1 rounded-lg bg-mist p-3">
              <Text className="text-muted">step 2</Text>
              <Text className="font-bold text-ink">Review</Text>
            </View>
            <View className="flex-1 rounded-lg bg-mist p-3">
              <Text className="text-muted">step 3</Text>
              <Text className="font-bold text-ink">Save</Text>
            </View>
          </View>
          <View className="h-96 overflow-hidden rounded-lg border border-line bg-black">
            <CameraView ref={setCamera} style={{ flex: 1 }} facing="back" />
          </View>
          <View className="flex-row gap-3">
            <Button className="flex-1" mode="contained" icon="camera" onPress={takePhoto}>
              Capture
            </Button>
            <Button className="flex-1" mode="outlined" icon="image-outline" onPress={pickImage}>
              Gallery
            </Button>
          </View>
          {loading ? <ActivityIndicator /> : null}
          <View className="gap-2 rounded-lg bg-mist p-4">
            <Text variant="titleSmall" className="font-bold">
              Best results
            </Text>
            <Text className="text-muted">Place the receipt inside the frame, avoid glare, and retake blurry photos before parsing.</Text>
          </View>
        </View>
      ) : (
        <View className="gap-4">
          {imageUri ? <Image source={{ uri: imageUri }} className="h-44 rounded-lg bg-mist" resizeMode="cover" /> : null}
          {loading ? (
            <ActivityIndicator />
          ) : (
            <View className="gap-1 rounded-lg bg-mist p-4">
              <Text variant="titleSmall" className="font-bold">
                Extracted draft
              </Text>
              <Text className="text-muted">Review merchant, total, category, and line items before saving.</Text>
            </View>
          )}
          <ExpenseForm initial={{ ...parsed, receiptImageUri: imageUri }} submitLabel="Save scanned expense" onSaved={() => setParsed(null)} />
        </View>
      )}
    </Screen>
  );
}
