import { PropsWithChildren, useRef } from "react";
import { Animated, Pressable, PressableProps, StyleProp, ViewStyle } from "react-native";

type AnimatedPressableProps = PropsWithChildren<
  PressableProps & {
    scaleTo?: number;
    style?: StyleProp<ViewStyle>;
  }
>;

export function AnimatedPressable({ children, onPressIn, onPressOut, scaleTo = 0.97, style, ...props }: AnimatedPressableProps) {
  const scale = useRef(new Animated.Value(1)).current;

  function animate(toValue: number) {
    Animated.spring(scale, {
      toValue,
      damping: 18,
      stiffness: 260,
      mass: 0.7,
      useNativeDriver: true
    }).start();
  }

  return (
    <Pressable
      {...props}
      onPressIn={(event) => {
        animate(scaleTo);
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        animate(1);
        onPressOut?.(event);
      }}
    >
      <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
}
