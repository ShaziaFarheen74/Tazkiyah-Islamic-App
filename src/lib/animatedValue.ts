import { useState } from 'react';
import { Animated } from 'react-native';

/**
 * One Animated.Value for the component's lifetime. React Native has `useAnimatedValue`, but
 * react-native-web doesn't export it; and `useRef(new Animated.Value()).current` reads a ref during
 * render, which the React Compiler rules flag.
 */
export function useAnimatedValue(initial: number): Animated.Value {
  const [value] = useState(() => new Animated.Value(initial));
  return value;
}
