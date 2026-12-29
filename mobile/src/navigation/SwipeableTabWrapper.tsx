import { StyleSheet } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated from "react-native-reanimated";

export interface SwipeableTabWrapperProps {
  children: React.ReactNode;
  enabled?: boolean;
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
}

const SWIPE_DISTANCE_THRESHOLD = 65;
const SWIPE_VELOCITY_THRESHOLD = 500;

/**
 * Wraps a tab root screen using the react-native-gesture-handler v3 hook API
 * so users can swipe left/right to move between tabs, while yielding to
 * vertical scrolling and disabling itself on pushed stack detail screens.
 */
export function SwipeableTabWrapper({
  children,
  enabled = true,
  onSwipeLeft,
  onSwipeRight,
}: SwipeableTabWrapperProps) {
  const panGesture = usePanGesture({
    enabled,
    activeOffsetX: [-28, 28],
    failOffsetY: [-16, 16],
    runOnJS: true,
    onDeactivate: (event) => {
      const isLeft =
        event.translationX < -SWIPE_DISTANCE_THRESHOLD ||
        event.velocityX < -SWIPE_VELOCITY_THRESHOLD;
      const isRight =
        event.translationX > SWIPE_DISTANCE_THRESHOLD ||
        event.velocityX > SWIPE_VELOCITY_THRESHOLD;

      if (isLeft && onSwipeLeft) {
        onSwipeLeft();
      } else if (isRight && onSwipeRight) {
        onSwipeRight();
      }
    },
  });

  return (
    <GestureDetector gesture={panGesture}>
      <Animated.View style={styles.container}>{children}</Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
