import React from "react";
import { Pressable, type PressableProps, type ViewProps } from "react-native";
import { MotiView, AnimatePresence } from "moti";

/**
 * FadeIn — Fade + slide up on mount. Use for screen content.
 * <FadeIn><Text>Hello</Text></FadeIn>
 * <FadeIn delay={100}>...</FadeIn>
 */
export function FadeIn({
  children,
  delay = 0,
  duration = 300,
  ...props
}: ViewProps & { delay?: number; duration?: number; children: React.ReactNode }) {
  return (
    <MotiView
      from={{ opacity: 0, translateY: 10 }}
      animate={{ opacity: 1, translateY: 0 }}
      transition={{ type: "timing", duration, delay }}
      {...props}
    >
      {children}
    </MotiView>
  );
}

/**
 * StaggerItem — Use inside a list. Each item fades in with increasing delay.
 * {items.map((item, i) => <StaggerItem index={i} key={item.id}>...</StaggerItem>)}
 */
export function StaggerItem({
  children,
  index,
  staggerMs = 50,
  ...props
}: ViewProps & { index: number; staggerMs?: number; children: React.ReactNode }) {
  return (
    <MotiView
      from={{ opacity: 0, translateY: 12 }}
      animate={{ opacity: 1, translateY: 0 }}
      transition={{ type: "timing", duration: 300, delay: index * staggerMs }}
      {...props}
    >
      {children}
    </MotiView>
  );
}

/**
 * ScalePress — Tappable element that shrinks slightly on press.
 * Use for cards, buttons, list items — anything tappable.
 * <ScalePress onPress={() => {}}><Card>...</Card></ScalePress>
 */
export function ScalePress({
  children,
  onPress,
  scaleTo = 0.97,
  ...props
}: PressableProps & { scaleTo?: number; children: React.ReactNode }) {
  return (
    <Pressable onPress={onPress} {...props}>
      {({ pressed }) => (
        <MotiView
          animate={{ scale: pressed ? scaleTo : 1 }}
          transition={{ type: "timing", duration: 100 }}
        >
          {children}
        </MotiView>
      )}
    </Pressable>
  );
}

/**
 * Celebrate — Pop-in animation for achievements, completions, checkmarks.
 * <Celebrate><Check size={32} color="green" /></Celebrate>
 */
export function Celebrate({
  children,
  delay = 0,
  ...props
}: ViewProps & { delay?: number; children: React.ReactNode }) {
  return (
    <MotiView
      from={{ opacity: 0, scale: 0 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{
        type: "spring",
        damping: 12,
        stiffness: 200,
        delay,
      }}
      {...props}
    >
      {children}
    </MotiView>
  );
}

/**
 * SlideIn — Slide in from the side. Good for new content.
 * <SlideIn from="left">...</SlideIn>
 */
export function SlideIn({
  children,
  from = "left",
  delay = 0,
  ...props
}: ViewProps & { from?: "left" | "right"; delay?: number; children: React.ReactNode }) {
  const x = from === "left" ? -20 : 20;
  return (
    <MotiView
      from={{ opacity: 0, translateX: x }}
      animate={{ opacity: 1, translateX: 0 }}
      transition={{ type: "timing", duration: 250, delay }}
      {...props}
    >
      {children}
    </MotiView>
  );
}

/**
 * Shake — Wiggle animation for validation errors.
 * Pass `trigger` — changes to it trigger the shake.
 * const [err, setErr] = useState(0);
 * <Shake trigger={err}><Input /></Shake>
 * setErr(e => e + 1); // triggers shake
 */
export function Shake({
  children,
  trigger,
  ...props
}: ViewProps & { trigger: number; children: React.ReactNode }) {
  return (
    <MotiView
      key={trigger}
      from={{ translateX: -5 }}
      animate={{ translateX: 0 }}
      transition={{ type: "spring", damping: 3, stiffness: 600 }}
      {...props}
    >
      {children}
    </MotiView>
  );
}

export { AnimatePresence };
