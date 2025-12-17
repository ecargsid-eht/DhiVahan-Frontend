import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useNavigation } from "@react-navigation/native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchBookings, updateBookingStatus } from "../services/api";
import { Booking, BookingStatus, RootStackParamList } from "../types";
import {
  loadServiceCenterSession,
  ServiceCenterSession,
} from "../services/authStorage";

const BRAND_BLUE = "#004E8F";
const TEXT_DARK = "#333";
const CARD_BG = "#FFFFFF";

const DashboardScreen = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList, "Dashboard">>();
  const queryClient = useQueryClient();
  const [session, setSession] = useState<ServiceCenterSession | null>(null);
  const [loadingSession, setLoadingSession] = useState(true);

  useEffect(() => {
    const loadSession = async () => {
      const stored = await loadServiceCenterSession();
      if (!stored) {
        navigation.navigate("Login");
      }
      setSession(stored);
      setLoadingSession(false);
    };

    loadSession();
  }, [navigation]);

  const bookingsQuery = useQuery<Booking[]>({
    queryKey: ["bookings", session?.id],
    queryFn: () => fetchBookings(session!.id),
    enabled: !!session,
    refetchInterval: 10000,
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({
      bookingId,
      status,
    }: {
      bookingId: number;
      status: BookingStatus;
    }) => updateBookingStatus(bookingId, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bookings", session?.id] });
    },
    onError: (error: Error) => {
      Alert.alert("Update failed", error.message);
    },
  });

  const handleStatusChange = (booking: Booking) => {
    if (updateStatusMutation.isPending) return;
    let nextStatus: BookingStatus | null = null;
    if (booking.status === "BOOKED") nextStatus = "IN_PROGRESS";
    else if (booking.status === "IN_PROGRESS") nextStatus = "COMPLETED";

    if (!nextStatus) return;
    updateStatusMutation.mutate({
      bookingId: booking.bookingId,
      status: nextStatus,
    });
  };

  const renderBooking = ({ item }: { item: Booking }) => {
    const isBooked = item.status === "BOOKED";
    const isInProgress = item.status === "IN_PROGRESS";
    const isCompleted = item.status === "COMPLETED";

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.token}>Token #{item.tokenNumber}</Text>
          <View
            style={[
              styles.statusBadge,
              isCompleted && styles.statusCompleted,
              isInProgress && styles.statusInProgress,
            ]}
          >
            <Text style={styles.statusText}>{item.status}</Text>
          </View>
        </View>
        <Text style={styles.chassis}>Chassis: {item.chassisNumber}</Text>
        {item.bookingTime ? (
          <Text style={styles.metaText}>
            Booked: {new Date(item.bookingTime).toLocaleString()}
          </Text>
        ) : null}
        {item.appointmentTime ? (
          <Text style={styles.metaText}>
            Appointment: {new Date(item.appointmentTime).toLocaleString()}
          </Text>
        ) : null}

        {isBooked && (
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => handleStatusChange(item)}
          >
            <Text style={styles.buttonText}>Start Service</Text>
          </TouchableOpacity>
        )}
        {isInProgress && (
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => handleStatusChange(item)}
          >
            <Text style={styles.buttonText}>Complete Service</Text>
          </TouchableOpacity>
        )}
        {isCompleted && (
          <View style={styles.doneBadge}>
            <Text style={styles.doneText}>Done</Text>
          </View>
        )}
      </View>
    );
  };

  if (loadingSession) {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator color={BRAND_BLUE} />
      </SafeAreaView>
    );
  }

  if (!session) {
    return (
      <SafeAreaView style={styles.centered}>
        <Text style={styles.title}>Please log in to continue.</Text>
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => navigation.navigate("Login")}
        >
          <Text style={styles.buttonText}>Go to Login</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.headerSection}>
        <Text style={styles.welcomeTitle}>Welcome back, {session.name}</Text>
        <Text style={styles.subtitle}>Your assigned bookings today</Text>
      </View>

      {bookingsQuery.isLoading && (
        <View style={styles.centered}>
          <ActivityIndicator color={BRAND_BLUE} size="large" />
        </View>
      )}

      {bookingsQuery.isError && (
        <View style={styles.centered}>
          <Text style={styles.errorText}>⚠️ Failed to load bookings</Text>
          <Text style={styles.errorDesc}>Please try again</Text>
        </View>
      )}

      {bookingsQuery.data && bookingsQuery.data.length === 0 && (
        <View style={styles.emptyState}>
          <Text style={styles.emptyEmoji}>📋</Text>
          <Text style={styles.emptyTitle}>No Bookings</Text>
          <Text style={styles.emptyDescription}>
            You have no assigned services at the moment.
          </Text>
        </View>
      )}

      {bookingsQuery.data && bookingsQuery.data.length > 0 && (
        <FlatList
          data={bookingsQuery.data}
          keyExtractor={(item) => item.bookingId.toString()}
          renderItem={renderBooking}
          contentContainerStyle={styles.listContent}
          scrollEnabled={true}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFB",
  },
  headerSection: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E8E8E8",
    backgroundColor: "#FFFFFF",
  },
  welcomeTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: TEXT_DARK,
  },
  header: {
    marginBottom: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
    color: TEXT_DARK,
  },
  subtitle: {
    fontSize: 14,
    color: "#666",
    marginTop: 4,
    fontWeight: "500",
  },
  listContent: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingBottom: 20,
  },
  list: {
    paddingBottom: 24,
  },
  card: {
    backgroundColor: CARD_BG,
    borderRadius: 12,
    padding: 16,
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: BRAND_BLUE,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  token: {
    fontSize: 16,
    fontWeight: "800",
    color: BRAND_BLUE,
  },
  chassis: {
    fontSize: 14,
    color: TEXT_DARK,
    marginBottom: 8,
    fontWeight: "600",
  },
  metaText: {
    fontSize: 13,
    color: "#777",
    marginBottom: 4,
  },
  statusBadge: {
    backgroundColor: "#E0ECF4",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  statusInProgress: {
    backgroundColor: "#FFF3E0",
  },
  statusCompleted: {
    backgroundColor: "#E8F5E9",
  },
  statusText: {
    color: BRAND_BLUE,
    fontWeight: "700",
    fontSize: 12,
  },
  primaryButton: {
    backgroundColor: BRAND_BLUE,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 14,
    elevation: 2,
  },
  buttonText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 15,
    letterSpacing: 0.3,
  },
  doneBadge: {
    marginTop: 14,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: "#E8F5E9",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: "#81C784",
  },
  doneText: {
    color: "#2E7D32",
    fontWeight: "700",
    fontSize: 15,
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 32,
  },
  errorText: {
    color: "#C62828",
    fontWeight: "700",
    fontSize: 16,
    marginBottom: 8,
  },
  errorDesc: {
    color: "#666",
    fontWeight: "500",
    fontSize: 14,
  },
  emptyState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 32,
  },
  emptyEmoji: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: TEXT_DARK,
    marginBottom: 8,
    textAlign: "center",
  },
  emptyDescription: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
    fontWeight: "500",
  },
});

export default DashboardScreen;
