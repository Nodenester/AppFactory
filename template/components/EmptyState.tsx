import { View, Text } from "react-native";
import { MotiView } from "moti";
import { Button } from "@/components/ui/button";

/**
 * EmptyState — Friendly empty screen with optional action.
 * Use when a list is empty, no data yet, or no search results.
 *
 * <EmptyState
 *   icon={<ClipboardList size={48} color="#9ca3af" />}
 *   title="No tasks yet"
 *   description="Add your first task to get started"
 *   actionLabel="Add Task"
 *   onAction={() => router.push('/add')}
 * />
 */
export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <MotiView
      from={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: "timing", duration: 400 }}
      className="flex-1 justify-center items-center px-8 py-16"
    >
      {icon && <View className="mb-4">{icon}</View>}
      <Text className="text-xl font-semibold text-gray-800 text-center mb-2">
        {title}
      </Text>
      {description && (
        <Text className="text-gray-500 text-center text-sm mb-6 leading-5">
          {description}
        </Text>
      )}
      {actionLabel && onAction && (
        <Button onPress={onAction}>
          <Text className="text-white font-medium">{actionLabel}</Text>
        </Button>
      )}
    </MotiView>
  );
}
