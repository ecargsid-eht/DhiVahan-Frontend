import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useNavigation } from "@react-navigation/native";
import { useMutation } from "@tanstack/react-query";
import {
  RootStackParamList,
  ServiceCenterAuthResponse,
  ServiceCenterLoginPayload,
} from "../types";
import { loginServiceCenter } from "../services/api";
import { saveServiceCenterSession } from "../services/authStorage";

const BRAND_BLUE = "#004E8F";
const TEXT_DARK = "#333";

const LoginScreen = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList, "Login">>();
  const [credentials, setCredentials] = useState({
    username: "",
    password: "",
  });

  const loginMutation = useMutation<
    ServiceCenterAuthResponse,
    Error,
    ServiceCenterLoginPayload
  >({
    mutationFn: loginServiceCenter,
    onSuccess: async (data) => {
      await saveServiceCenterSession({ id: data.id, name: data.name });
      navigation.navigate("Dashboard");
    },
    onError: (error) => {
      Alert.alert("Login failed", error.message);
    },
  });

  const handleLogin = () => {
    if (loginMutation.isPending) return;
    if (!credentials.username || !credentials.password) {
      Alert.alert("Missing details", "Enter both username and password.");
      return;
    }

    loginMutation.mutate(credentials);
  };

  return (
    <KeyboardAvoidingView
      behavior="padding"
      style={styles.keyboardAvoid}
      keyboardVerticalOffset={20}
    >
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <Text style={styles.appName}>DhiVahan</Text>
          <Text style={styles.subtitle}>Service Center</Text>
          <Text style={styles.tagline}>Manage Your Vehicle Services</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.formTitle}>Sign In</Text>
          <Text style={styles.formDescription}>
            Enter your credentials to access your dashboard
          </Text>

          <View style={styles.inputWrapper}>
            <Text style={styles.label}>Username</Text>
            <TextInput
              style={styles.input}
              placeholder="your_username"
              placeholderTextColor="#AAA"
              autoCapitalize="none"
              value={credentials.username}
              onChangeText={(text) =>
                setCredentials((prev) => ({ ...prev, username: text }))
              }
            />
          </View>

          <View style={styles.inputWrapper}>
            <Text style={styles.label}>Password</Text>
            <TextInput
              style={styles.input}
              placeholder="••••••••"
              placeholderTextColor="#AAA"
              secureTextEntry
              value={credentials.password}
              onChangeText={(text) =>
                setCredentials((prev) => ({ ...prev, password: text }))
              }
            />
          </View>

          <TouchableOpacity
            style={[
              styles.button,
              loginMutation.isPending && styles.buttonDisabled,
            ]}
            onPress={handleLogin}
            disabled={loginMutation.isPending}
          >
            {loginMutation.isPending ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.buttonText}>Sign In</Text>
            )}
          </TouchableOpacity>

          <View style={styles.divider} />

          <View style={styles.signupPrompt}>
            <Text style={styles.signupText}>Don't have an account? </Text>
            <TouchableOpacity onPress={() => navigation.navigate("Signup")}>
              <Text style={styles.signupLink}>Create one</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  keyboardAvoid: {
    flex: 1,
  },
  container: {
    flexGrow: 1,
    backgroundColor: "#F8FAFB",
    padding: 24,
    justifyContent: "center",
  },
  header: {
    marginBottom: 40,
    alignItems: "center",
  },
  appName: {
    fontSize: 32,
    fontWeight: "800",
    color: BRAND_BLUE,
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: 18,
    fontWeight: "700",
    color: TEXT_DARK,
    marginTop: 4,
  },
  tagline: {
    fontSize: 14,
    color: "#666",
    marginTop: 8,
    fontWeight: "500",
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 24,
    elevation: 4,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  formTitle: {
    fontSize: 24,
    fontWeight: "800",
    color: TEXT_DARK,
    marginBottom: 8,
  },
  formDescription: {
    fontSize: 14,
    color: "#666",
    marginBottom: 24,
    fontWeight: "500",
  },
  inputWrapper: {
    marginBottom: 18,
  },
  label: {
    fontSize: 14,
    fontWeight: "700",
    color: TEXT_DARK,
    marginBottom: 8,
  },
  input: {
    borderWidth: 1.5,
    borderColor: "#E0E0E0",
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: TEXT_DARK,
    fontSize: 15,
    backgroundColor: "#FAFAFA",
  },
  button: {
    backgroundColor: BRAND_BLUE,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 8,
    marginBottom: 20,
    elevation: 2,
  },
  buttonDisabled: {
    opacity: 0.75,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
  divider: {
    height: 1,
    backgroundColor: "#E8E8E8",
    marginVertical: 20,
  },
  signupPrompt: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
  signupText: {
    fontSize: 14,
    color: "#666",
    fontWeight: "500",
  },
  signupLink: {
    fontSize: 14,
    color: BRAND_BLUE,
    fontWeight: "700",
  },
});

export default LoginScreen;
