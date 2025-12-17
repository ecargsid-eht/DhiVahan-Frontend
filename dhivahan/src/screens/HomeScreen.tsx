import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Alert,
} from "react-native";
import { useQuery } from "@tanstack/react-query";
import { getOwnerDetails, checkVehicleFailure } from "../services/api";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Owner, FailureResponse } from "../types";
import ServiceBookingModal from "../components/ServiceBookingModal";
import VoiceAssistant from "../components/VoiceAssistant";

export default function HomeScreen({ navigation }: any) {
  const [owner, setOwner] = useState<Owner | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [bookingModalVisible, setBookingModalVisible] = useState(false);
  const [chassisNumber, setChassisNumber] = useState<string>("CHS1001");
  const [stackedIssues, setStackedIssues] = useState<FailureResponse[]>([]);
  const [pollingEnabled, setPollingEnabled] = useState(false);

  const fetchOwnerData = async () => {
    try {
      const ownerIdStr = await AsyncStorage.getItem("ownerId");
      const storedChassis = await AsyncStorage.getItem("chassisNumber");
      if (storedChassis) {
        setChassisNumber(storedChassis);
      }
      if (!ownerIdStr) {
        setOwner(null);
        return;
      }
      const ownerId = Number(ownerIdStr);
      const data = await getOwnerDetails(ownerId);
      setOwner(data);
    } catch (error) {
      console.error("Failed to fetch owner data", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Polling query for vehicle failure detection - starts after 20 seconds
  const { data: failureData, isSuccess } = useQuery({
    queryKey: ["vehicleFailure", chassisNumber],
    queryFn: () => checkVehicleFailure(chassisNumber),
    refetchInterval: 60000, // Poll every 5 seconds
    enabled: pollingEnabled && !!chassisNumber,
  });

  // Start polling after 20 seconds on component mount
  useEffect(() => {
    const timer = setTimeout(() => {
      setPollingEnabled(true);
    }, 7000); // 20 seconds delay

    return () => clearTimeout(timer);
  }, []);

  // Handle stacking of issues and clearing when API brings "NO ISSUE"
  useEffect(() => {
    if (failureData) {
      if (failureData.severity === "NO ISSUE") {
        // Clear all issues when API says everything is normal
        setStackedIssues([]);
      } else {
        // Check if this issue already exists in the stack
        const issueExists = stackedIssues.some(
          (issue) =>
            issue.failureType === failureData.failureType &&
            issue.severity === failureData.severity
        );

        // If issue doesn't exist, add it to the top of the stack
        if (!issueExists) {
          setStackedIssues((prev) => [failureData, ...prev]);
          // Show alert for new issue
          Alert.alert(
            `⚠️ ${failureData.severity}: ${failureData.failureType}`,
            failureData.message,
            [
              {
                text: "OK",
                onPress: () => {},
              },
            ]
          );
        }
      }
    }
  }, [failureData]);

  useEffect(() => {
    fetchOwnerData();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchOwnerData();
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  if (!owner) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.errorText}>Failed to load data</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollContainer}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View style={styles.header}>
          <Text style={styles.welcomeText}>Welcome, {owner.name}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Vehicle Information</Text>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Model:</Text>
            <Text style={styles.infoValue}>{owner.vehicle.vehicleModel}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Fuel Type:</Text>
            <Text style={styles.infoValue}>{owner.vehicle.fuelType}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Chassis Number:</Text>
            <Text style={styles.infoValue}>{owner.vehicle.chassisNumber}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Year:</Text>
            <Text style={styles.infoValue}>
              {owner.vehicle.manufacturingYear}
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>System Status</Text>
          {stackedIssues.length === 0 ? (
            <View
              style={[styles.statusContainer, styles.statusContainerHealthy]}
            >
              <View
                style={[styles.statusIndicator, styles.statusIndicatorHealthy]}
              />
              <View style={{ flex: 1 }}>
                <Text style={[styles.statusText, styles.statusTextHealthy]}>
                  All Systems Normal
                </Text>
              </View>
            </View>
          ) : (
            <View>
              {stackedIssues.map((issue, index) => (
                <View
                  key={index}
                  style={[
                    styles.statusContainer,
                    issue.severity === "CRITICAL"
                      ? styles.statusContainerCritical
                      : issue.severity === "MEDIUM"
                      ? styles.statusContainerMedium
                      : styles.statusContainerLow,
                    index > 0 && styles.stackedIssueContainer,
                  ]}
                >
                  <View
                    style={[
                      styles.statusIndicator,
                      issue.severity === "CRITICAL"
                        ? styles.statusIndicatorCritical
                        : issue.severity === "MEDIUM"
                        ? styles.statusIndicatorMedium
                        : styles.statusIndicatorLow,
                    ]}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.statusText, styles.statusTextWarning]}>
                      {issue.failureType}
                    </Text>
                    <Text
                      style={[
                        styles.statusMessage,
                        styles.statusMessageWarning,
                      ]}
                    >
                      {issue.message}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>

        <TouchableOpacity
          style={styles.appointmentsButton}
          onPress={() => navigation.navigate("BookedAppointments")}
        >
          <Text style={styles.appointmentsButtonText}>
            View Booked Appointments
          </Text>
        </TouchableOpacity>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Owner Information</Text>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Mobile:</Text>
            <Text style={styles.infoValue}>{owner.mobile}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>DOB:</Text>
            <Text style={styles.infoValue}>{owner.dob}</Text>
          </View>
        </View>
      </ScrollView>

      <TouchableOpacity
        style={styles.bookingButton}
        onPress={() => setBookingModalVisible(true)}
      >
        <Text style={styles.bookingButtonText}>Book Service Center</Text>
      </TouchableOpacity>

      <ServiceBookingModal
        visible={bookingModalVisible}
        onClose={() => setBookingModalVisible(false)}
      />
      <VoiceAssistant issues={stackedIssues} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  scrollContainer: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f5f5f5",
  },
  header: {
    backgroundColor: "#007AFF",
    padding: 20,
    paddingTop: 40,
  },
  welcomeText: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#fff",
  },
  card: {
    backgroundColor: "#fff",
    margin: 16,
    marginBottom: 0,
    borderRadius: 12,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1a1a1a",
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  infoLabel: {
    fontSize: 14,
    color: "#666",
    fontWeight: "500",
  },
  infoValue: {
    fontSize: 14,
    color: "#1a1a1a",
    fontWeight: "600",
  },
  statusContainer: {
    flexDirection: "row",
    alignItems: "flex-start",
    padding: 16,
    backgroundColor: "#e8f5e9",
    borderRadius: 8,
  },
  statusContainerHealthy: {
    backgroundColor: "#e8f5e9",
  },
  statusContainerLow: {
    backgroundColor: "#fff3e0",
  },
  statusContainerMedium: {
    backgroundColor: "#ffe0b2",
  },
  statusContainerCritical: {
    backgroundColor: "#ffebee",
  },
  stackedIssueContainer: {
    marginTop: 8,
  },
  statusIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "#4caf50",
    marginRight: 12,
    marginTop: 2,
    flexShrink: 0,
  },
  statusIndicatorHealthy: {
    backgroundColor: "#4caf50",
  },
  statusIndicatorLow: {
    backgroundColor: "#ff9800",
  },
  statusIndicatorMedium: {
    backgroundColor: "#f57c00",
  },
  statusIndicatorCritical: {
    backgroundColor: "#d32f2f",
  },
  statusText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#2e7d32",
  },
  statusTextHealthy: {
    color: "#2e7d32",
  },
  statusTextWarning: {
    color: "#d32f2f",
  },
  statusMessage: {
    fontSize: 12,
    color: "#666",
    marginTop: 4,
    fontWeight: "400",
  },
  statusMessageWarning: {
    color: "#c62828",
  },
  errorText: {
    fontSize: 16,
    color: "#666",
  },
  appointmentsButton: {
    backgroundColor: "#4caf50",
    margin: 16,
    marginBottom: 8,
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  appointmentsButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  bookingButton: {
    backgroundColor: "#ff9800",
    margin: 16,
    marginTop: 0,
    marginBottom: 16,
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  bookingButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
});
