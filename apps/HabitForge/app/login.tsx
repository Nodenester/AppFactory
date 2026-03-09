import { useState } from "react";
import { View, Text, TextInput, KeyboardAvoidingView, Platform } from "react-native";
import { router } from "expo-router";
import { Container } from "@/components/Container";
import { Button } from "@/components/Button";
import { useAuth } from "@/lib/useAuth";

export default function LoginScreen() {
  const { signIn, signUp } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSignIn = async () => {
    setLoading(true);
    setError("");
    const { error } = await signIn(email, password);
    if (error) setError(error.message);
    else router.back();
    setLoading(false);
  };

  const handleSignUp = async () => {
    setLoading(true);
    setError("");
    const { error } = await signUp(email, password);
    if (error) setError(error.message);
    else router.back();
    setLoading(false);
  };

  const inputClass = "border border-gray-200 rounded-xl px-4 py-3.5 text-base bg-gray-50";

  return (
    <Container>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1 justify-center gap-4"
      >
        <Text className="text-3xl font-bold text-center mb-4">Welcome</Text>

        {error ? (
          <Text className="text-red-500 text-center">{error}</Text>
        ) : null}

        <TextInput
          className={inputClass}
          placeholder="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />

        <TextInput
          className={inputClass}
          placeholder="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        <Button title="Sign In" onPress={handleSignIn} loading={loading} />
        <Button
          title="Create Account"
          variant="secondary"
          onPress={handleSignUp}
          loading={loading}
        />
      </KeyboardAvoidingView>
    </Container>
  );
}
