import { useEffect } from "react";
import { View, type ViewProps } from "react-native";
import { MotiView, useAnimationState } from "moti";

/**
 * Skeleton — Shimmer loading placeholder. Use instead of spinners.
 * <Skeleton width={200} height={20} />
 * <Skeleton width="100%" height={120} borderRadius={12} />
 * <Skeleton circle size={48} />
 */
export function Skeleton({
  width,
  height,
  borderRadius = 6,
  circle,
  size,
  ...props
}: ViewProps & {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  circle?: boolean;
  size?: number;
}) {
  const w = circle ? size || 40 : width || "100%";
  const h = circle ? size || 40 : height || 16;
  const r = circle ? (size || 40) / 2 : borderRadius;

  return (
    <View style={{ width: w as any, height: h, borderRadius: r, overflow: "hidden" }} {...props}>
      <MotiView
        from={{ opacity: 0.3 }}
        animate={{ opacity: 0.7 }}
        transition={{
          type: "timing",
          duration: 800,
          loop: true,
        }}
        style={{
          width: "100%",
          height: "100%",
          backgroundColor: "#e5e7eb",
          borderRadius: r,
        }}
      />
    </View>
  );
}

/**
 * SkeletonCard — Full card placeholder with avatar + lines.
 * Use when loading a list of cards.
 */
export function SkeletonCard() {
  return (
    <View className="bg-white rounded-xl p-4 gap-3 border border-gray-100">
      <View className="flex-row items-center gap-3">
        <Skeleton circle size={40} />
        <View className="gap-2 flex-1">
          <Skeleton width="60%" height={14} />
          <Skeleton width="40%" height={10} />
        </View>
      </View>
      <Skeleton width="100%" height={12} />
      <Skeleton width="80%" height={12} />
    </View>
  );
}
