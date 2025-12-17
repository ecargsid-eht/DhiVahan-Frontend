import axios from "axios";
import {
  Booking,
  BookingStatus,
  ServiceCenterAuthResponse,
  ServiceCenterLoginPayload,
  ServiceCenterSignupPayload,
} from "../types";

const BASE_URL = "https://executorial-busked-elsie.ngrok-free.dev";

const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

export const loginServiceCenter = async (
  payload: ServiceCenterLoginPayload
): Promise<ServiceCenterAuthResponse> => {
  const response = await api.post("/api/service-center/auth/login", payload);
  return response.data as ServiceCenterAuthResponse;
};

export const signupServiceCenter = async (
  payload: ServiceCenterSignupPayload
): Promise<ServiceCenterAuthResponse> => {
  const response = await api.post("/api/service-centers", payload);
  return response.data as ServiceCenterAuthResponse;
};

export const fetchBookings = async (
  serviceCenterId: number
): Promise<Booking[]> => {
  const response = await api.get(
    `/api/bookings/service-center/${encodeURIComponent(serviceCenterId)}`
  );
  return response.data as Booking[];
};

export const updateBookingStatus = async (
  bookingId: number,
  status: BookingStatus
): Promise<Booking> => {
  const response = await api.put(
    `/api/bookings/${encodeURIComponent(bookingId)}/status`,
    undefined,
    {
      params: { status },
    }
  );
  return response.data as Booking;
};
