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
import * as Location from "expo-location";
import {
  RootStackParamList,
  ServiceCenterAuthResponse,
  ServiceCenterSignupPayload,
} from "../types";
import { signupServiceCenter } from "../services/api";
import { saveServiceCenterSession } from "../services/authStorage";

const BRAND_BLUE = "#004E8F";
const CARD_BG = "#FFFFFF";
const TEXT_DARK = "#333";

const SignupScreen = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList, "Signup">>();
  const [form, setForm] = useState({
    name: "",
    address: "",
    city: "",
    username: "",
    password: "",
  });

  const signupMutation = useMutation<
    ServiceCenterAuthResponse,
    Error,
    ServiceCenterSignupPayload
  >({
    mutationFn: signupServiceCenter,
    onSuccess: async (data) => {
      await saveServiceCenterSession({ id: data.id, name: data.name });
      navigation.navigate("Dashboard");
    },
    onError: (error) => {
      Alert.alert("Registration failed", error.message);
    },
  });

  const handleChange = (key: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleRegister = async () => {
    if (signupMutation.isPending) return;
    if (
      !form.name ||
      !form.address ||
      !form.city ||
      !form.username ||
      !form.password
    ) {
      Alert.alert("Missing details", "Please fill in all fields.");
      return;
    }

    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert(
          "Location required",
          "Location permission is required to register your service center."
        );
        return;
      }

      const position = await Location.getCurrentPositionAsync({});

      const payload: ServiceCenterSignupPayload = {
        ...form,
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      };

      signupMutation.mutate(payload);
    } catch (error) {
      Alert.alert("Error", "Unable to fetch location. Please try again.");
    }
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
          <Text style={styles.tagline}>Register Your Service Facility</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.formTitle}>Create Account</Text>
          <Text style={styles.formDescription}>
            Set up your service center to start managing bookings
          </Text>

          <View style={styles.inputWrapper}>
            <Text style={styles.label}>Service Center Name</Text>
            <TextInput
              style={styles.input}
              placeholder="Your Service Center Name"
              placeholderTextColor="#AAA"
              value={form.name}
              onChangeText={(text) => handleChange("name", text)}
            />
          </View>

          <View style={styles.inputWrapper}>
            <Text style={styles.label}>Address</Text>
            <TextInput
              style={styles.input}
              placeholder="Street Address"
              placeholderTextColor="#AAA"
              value={form.address}
              onChangeText={(text) => handleChange("address", text)}
            />
          </View>

          <View style={styles.inputWrapper}>
            <Text style={styles.label}>City</Text>
            <TextInput
              style={styles.input}
              placeholder="City Name"
              placeholderTextColor="#AAA"
              value={form.city}
              onChangeText={(text) => handleChange("city", text)}
            />
          </View>

          <View style={styles.inputWrapper}>
            <Text style={styles.label}>Username</Text>
            <TextInput
              style={styles.input}
              placeholder="your_username"
              placeholderTextColor="#AAA"
              autoCapitalize="none"
              value={form.username}
              onChangeText={(text) => handleChange("username", text)}
            />
          </View>

          <View style={styles.inputWrapper}>
            <Text style={styles.label}>Password</Text>
            <TextInput
              style={styles.input}
              placeholder="••••••••"
              placeholderTextColor="#AAA"
              secureTextEntry
              value={form.password}
              onChangeText={(text) => handleChange("password", text)}
            />
          </View>

          <TouchableOpacity
            style={[
              styles.button,
              signupMutation.isPending && styles.buttonDisabled,
            ]}
            onPress={handleRegister}
            disabled={signupMutation.isPending}
          >
            {signupMutation.isPending ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.buttonText}>Register Center</Text>
            )}
          </TouchableOpacity>

          <View style={styles.divider} />

          <View style={styles.signupPrompt}>
            <Text style={styles.signupText}>Already registered? </Text>
            <TouchableOpacity onPress={() => navigation.navigate("Login")}>
              <Text style={styles.signupLink}>Sign in here</Text>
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
    backgroundColor: CARD_BG,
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

export default SignupScreen;
