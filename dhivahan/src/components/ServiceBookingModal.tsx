import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import * as Location from "expo-location";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { findBestServiceCenter, bookServiceAppointment } from "../services/api";
import { FindBestCenterResponse, BookedAppointment } from "../types";
import { calculateDistance } from "../services/geolocation";

interface ServiceBookingModalProps {
  visible: boolean;
  onClose: () => void;
}

export default function ServiceBookingModal({
  visible,
  onClose,
}: ServiceBookingModalProps) {
  const [state, setState] = useState<
    "loading" | "finding" | "found" | "booking" | "success" | "error"
  >("loading");
  const [center, setCenter] = useState<FindBestCenterResponse | null>(null);
  const [distance, setDistance] = useState<number | null>(null);
  const [userLocation, setUserLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (visible) {
      initiateBookingFlow();
    }
  }, [visible]);

  const initiateBookingFlow = async () => {
    setState("loading");
    setErrorMsg("");

    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setErrorMsg("Location permission denied");
        setState("error");
        return;
      }

      setState("finding");
      const location = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = location.coords;
      setUserLocation({ latitude, longitude });

      const nearestCenter = await findBestServiceCenter({
        latitude,
        longitude,
      });

      const dist = calculateDistance(
        latitude,
        longitude,
        nearestCenter.latitude,
        nearestCenter.longitude
      );
      setDistance(dist);
      setCenter(nearestCenter);
      setState("found");
    } catch (error) {
      setErrorMsg("Failed to locate service center");
      setState("error");
    }
  };

  const handleConfirmBooking = async () => {
    if (!center) return;

    setState("booking");
    try {
      const ownerId = await AsyncStorage.getItem("ownerId");
      const chassisNumber = await AsyncStorage.getItem("chassisNumber");

      if (!ownerId || !chassisNumber) {
        Alert.alert("Error", "User data not found");
        setState("found");
        return;
      }

      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(10, 30, 0, 0);
      const year = tomorrow.getFullYear();
      const month = String(tomorrow.getMonth() + 1).padStart(2, "0");
      const day = String(tomorrow.getDate()).padStart(2, "0");
      const hours = String(tomorrow.getHours()).padStart(2, "0");
      const minutes = String(tomorrow.getMinutes()).padStart(2, "0");
      const seconds = String(tomorrow.getSeconds()).padStart(2, "0");
      const appointmentTime = `${year}-${month}-${day}T${hours}:${minutes}:${seconds}`;

      const bookingResponse = await bookServiceAppointment({
        ownerId,
        chassisNumber,
        serviceCenterId: center.id.toString(),
        appointmentTime,
      });

      const bookedAppointment: BookedAppointment = {
        bookingId: bookingResponse.bookingId,
        serviceCenterName: center.name,
        serviceCenterAddress: center.address,
        serviceCenterCity: center.city,
        appointmentTime: bookingResponse.appointmentTime,
        bookingTime: bookingResponse.bookingTime,
        tokenNumber: bookingResponse.tokenNumber,
        status: bookingResponse.status,
        distance: distance ?? undefined,
      };

      const stored = await AsyncStorage.getItem("bookedAppointments");
      const appointments = stored ? JSON.parse(stored) : [];
      appointments.push(bookedAppointment);
      await AsyncStorage.setItem(
        "bookedAppointments",
        JSON.stringify(appointments)
      );

      setState("success");
    } catch (error) {
      console.log(error);
      Alert.alert("Booking Error", "Failed to confirm appointment");
      setState("found");
    }
  };

  const renderContent = () => {
    switch (state) {
      case "loading":
        return (
          <View style={styles.contentContainer}>
            <ActivityIndicator size="large" color="#007AFF" />
            <Text style={styles.statusText}>Initializing location...</Text>
          </View>
        );

      case "finding":
        return (
          <View style={styles.contentContainer}>
            <ActivityIndicator size="large" color="#007AFF" />
            <Text style={styles.statusText}>
              Locating nearest service hub...
            </Text>
          </View>
        );

      case "found":
        return (
          <View style={styles.contentContainer}>
            <Text style={styles.suggestionSubtitle}>
              Best suggested service center near you (auto-picked from nearby
              options)
            </Text>
            <View style={styles.centerCard}>
              <Text style={styles.centerName}>{center?.name}</Text>
              <Text style={styles.centerAddress}>{center?.address}</Text>
              <Text style={styles.centerCity}>{center?.city}</Text>
              <View style={styles.distanceRow}>
                <Text style={styles.label}>Distance from your location:</Text>
                <Text style={styles.distance}>{distance?.toFixed(2)} km</Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.confirmButton}
              onPress={handleConfirmBooking}
            >
              <Text style={styles.buttonText}>Confirm & Book</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.cancelButton} onPress={onClose}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        );

      case "booking":
        return (
          <View style={styles.contentContainer}>
            <ActivityIndicator size="large" color="#007AFF" />
            <Text style={styles.statusText}>Confirming appointment...</Text>
          </View>
        );

      case "success":
        return (
          <View style={styles.contentContainer}>
            <View style={styles.successIcon}>
              <Text style={styles.checkmark}>✓</Text>
            </View>
            <Text style={styles.successText}>Appointment Confirmed</Text>
            <Text style={styles.successSubtext}>
              Your appointment is scheduled for tomorrow at 10:30 AM
            </Text>

            <TouchableOpacity style={styles.confirmButton} onPress={onClose}>
              <Text style={styles.buttonText}>Done</Text>
            </TouchableOpacity>
          </View>
        );

      case "error":
        return (
          <View style={styles.contentContainer}>
            <Text style={styles.errorText}>{errorMsg}</Text>
            <TouchableOpacity
              style={styles.confirmButton}
              onPress={() => initiateBookingFlow()}
            >
              <Text style={styles.buttonText}>Retry</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.cancelButton} onPress={onClose}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        );

      default:
        return null;
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Service Center Booking</Text>
        </View>
        {renderContent()}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  header: {
    backgroundColor: "#007AFF",
    padding: 20,
    paddingTop: 40,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#fff",
  },
  contentContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  statusText: {
    marginTop: 16,
    fontSize: 16,
    color: "#666",
    textAlign: "center",
  },
  centerCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 20,
    width: "100%",
    marginBottom: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  centerName: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1a1a1a",
    marginBottom: 8,
  },
  centerAddress: {
    fontSize: 14,
    color: "#666",
    marginBottom: 8,
    lineHeight: 20,
  },
  centerCity: {
    fontSize: 14,
    color: "#999",
    marginBottom: 16,
    fontWeight: "500",
  },
  distanceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#e3f2fd",
    borderRadius: 8,
    padding: 12,
    marginTop: 12,
  },
  label: {
    fontSize: 14,
    color: "#1976d2",
    fontWeight: "500",
  },
  distance: {
    fontSize: 16,
    fontWeight: "700",
    color: "#007AFF",
  },
  suggestionSubtitle: {
    fontSize: 14,
    color: "#2e7d32",
    marginBottom: 12,
    textAlign: "center",
    paddingHorizontal: 16,
  },
  confirmButton: {
    backgroundColor: "#007AFF",
    borderRadius: 8,
    padding: 16,
    alignItems: "center",
    width: "100%",
    marginBottom: 12,
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  cancelButton: {
    backgroundColor: "#fff",
    borderRadius: 8,
    padding: 16,
    alignItems: "center",
    width: "100%",
    borderWidth: 1,
    borderColor: "#ddd",
  },
  cancelButtonText: {
    color: "#666",
    fontSize: 16,
    fontWeight: "600",
  },
  successIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#4caf50",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  checkmark: {
    fontSize: 48,
    color: "#fff",
    fontWeight: "bold",
  },
  successText: {
    fontSize: 20,
    fontWeight: "700",
    color: "#1a1a1a",
    marginBottom: 8,
    textAlign: "center",
  },
  successSubtext: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
    marginBottom: 24,
  },
  errorText: {
    fontSize: 16,
    color: "#d32f2f",
    textAlign: "center",
    marginBottom: 20,
  },
});
