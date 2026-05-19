import { PropsWithChildren } from "react";
import { ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Text } from "react-native-paper";

type ScreenProps = PropsWithChildren<{
  title: string;
  subtitle?: string;
  scroll?: boolean;
}>;

export function Screen({ title, subtitle, children, scroll = true }: ScreenProps) {
  const content = (
    <View className="gap-5 px-5 pb-8 pt-4">
      <View className="gap-1">
        <Text variant="headlineMedium" className="font-bold text-ink">
          {title}
        </Text>
        {subtitle ? <Text className="text-muted">{subtitle}</Text> : null}
      </View>
      {children}
    </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-paper" edges={["top"]}>
      {scroll ? <ScrollView keyboardShouldPersistTaps="handled">{content}</ScrollView> : content}
    </SafeAreaView>
  );
}
