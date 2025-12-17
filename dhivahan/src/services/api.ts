import axios from "axios";
import {
  LoginPayload,
  Owner,
  TelematicsPayload,
  LoginResponse,
  FindBestCenterPayload,
  FindBestCenterResponse,
  BookingPayload,
  BookingResponse,
  FailureResponse,
} from "../types";

const BASE_URL = "https://executorial-busked-elsie.ngrok-free.dev";

const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

export const login = async (payload: LoginPayload): Promise<LoginResponse> => {
  const response = await api.post("/api/auth/login", payload);
  return response.data as LoginResponse;
};

export const getOwnerDetails = async (
  ownerId: number | string
): Promise<Owner> => {
  const response = await api.get(
    `/api/owners/${encodeURIComponent(String(ownerId))}`
  );
  return response.data;
};

export const pushTelematics = async (payload: TelematicsPayload) => {
  const response = await api.post("/api/telematics/push", payload);
  return response.data;
};

export const findBestServiceCenter = async (
  payload: FindBestCenterPayload
): Promise<FindBestCenterResponse> => {
  const response = await api.post("/api/service-centers/best_match", payload);
  return response.data;
};

export const bookServiceAppointment = async (
  payload: BookingPayload
): Promise<BookingResponse> => {
  const response = await api.post("/api/bookings/book", payload);
  return response.data;
};

export const checkVehicleFailure = async (
  chassisNumber: string
): Promise<FailureResponse> => {
  const response = await api.get(
    `/api/telematics/failure/${encodeURIComponent(chassisNumber)}`
  );
  return response.data;
};
