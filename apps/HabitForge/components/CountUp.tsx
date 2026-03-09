import { useEffect, useState } from "react";
import { Text, type TextProps } from "react-native";

/**
 * CountUp — Animated number counter. Use for stats, scores, streaks.
 * <CountUp to={42} className="text-3xl font-bold" />
 * <CountUp to={99} suffix="%" duration={800} />
 */
export function CountUp({
  to,
  from = 0,
  duration = 600,
  prefix = "",
  suffix = "",
  ...props
}: TextProps & {
  to: number;
  from?: number;
  duration?: number;
  prefix?: string;
  suffix?: string;
}) {
  const [value, setValue] = useState(from);

  useEffect(() => {
    const start = from;
    const end = to;
    const startTime = Date.now();

    const tick = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(start + (end - start) * eased);
      setValue(current);
      if (progress < 1) requestAnimationFrame(tick);
    };

    requestAnimationFrame(tick);
  }, [to, from, duration]);

  return (
    <Text {...props}>
      {prefix}
      {value}
      {suffix}
    </Text>
  );
}
