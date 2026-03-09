import { forwardRef } from "react";
import { Text, TouchableOpacity, View, ActivityIndicator } from "react-native";

type ButtonProps = {
  title: string;
  onPress?: () => void;
  variant?: "primary" | "secondary" | "ghost";
  loading?: boolean;
  disabled?: boolean;
  className?: string;
};

export const Button = forwardRef<View, ButtonProps>(
  ({ title, onPress, variant = "primary", loading, disabled, className }, ref) => {
    const base = "rounded-xl px-6 py-3.5 items-center justify-center";
    const variants = {
      primary: "bg-black",
      secondary: "bg-gray-100",
      ghost: "bg-transparent",
    };
    const textVariants = {
      primary: "text-white font-semibold text-base",
      secondary: "text-black font-semibold text-base",
      ghost: "text-black text-base",
    };

    return (
      <TouchableOpacity
        ref={ref}
        onPress={onPress}
        disabled={disabled || loading}
        className={`${base} ${variants[variant]} ${disabled ? "opacity-50" : ""} ${className ?? ""}`}
      >
        {loading ? (
          <ActivityIndicator color={variant === "primary" ? "#fff" : "#000"} />
        ) : (
          <Text className={textVariants[variant]}>{title}</Text>
        )}
      </TouchableOpacity>
    );
  },
);

Button.displayName = "Button";
