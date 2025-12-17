// Service Center (Partner App) types
export type BookingStatus = "BOOKED" | "IN_PROGRESS" | "COMPLETED";

export interface ServiceCenterLoginPayload {
  username: string;
  password: string;
}

export interface ServiceCenterSignupPayload {
  name: string;
  address: string;
  city: string;
  latitude: number;
  longitude: number;
  username: string;
  password: string;
}

export interface ServiceCenterAuthResponse {
  id: number;
  name: string;
  address: string;
  city: string;
  latitude: number;
  longitude: number;
  username: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Booking {
  bookingId: number;
  chassisNumber: string;
  status: BookingStatus;
  tokenNumber: string;
  bookingTime: string;
  appointmentTime?: string;
  ownerId?: number;
  serviceCenterId?: number;
}

export type RootStackParamList = {
  Login: undefined;
  Signup: undefined;
  Dashboard: undefined;
};

// Existing (Customer app) types retained for compatibility
export interface Vehicle {
  chassisNumber: string;
  vehicleModel: string;
  manufacturingYear: number;
  fuelType: string;
}

export interface Owner {
  name: string;
  dob: string;
  mobile: string;
  ownerId: number;
  vehicle: Vehicle;
}

export interface TelematicsPayload {
  chassisNumber: string;
  engineTemperature: number;
  batteryVoltage: number;
  engineRpm: number;
  speed: number;
  odometer: number;
  fuelLevel: number;
  dtcCode: string;
}

export interface LoginPayload {
  chassisNumber: string;
  dob: string;
}

export interface LoginResponse {
  status: "SUCCESS" | "FAILURE" | string;
  message: string;
  ownerId: number;
  chassisNumber: string;
}

export interface ServiceCenter {
  id: string;
  name: string;
  address: string;
  distance: number;
  latitude?: number;
  longitude?: number;
}

export interface FindBestCenterPayload {
  latitude: number;
  longitude: number;
}

export interface FindBestCenterResponse {
  id: number;
  name: string;
  address: string;
  city: string;
  latitude: number;
  longitude: number;
  username?: string;
  password?: string;
}

export interface BookingPayload {
  ownerId: string;
  chassisNumber: string;
  serviceCenterId: string;
  appointmentTime: string;
}

export interface BookingResponse {
  status: "BOOKED" | string;
  message?: string;
  bookingId: number;
  appointmentTime: string;
  bookingTime: string;
  chassisNumber: string;
  ownerId: number;
  serviceCenterId: number;
  tokenNumber: string;
}

export interface BookedAppointment {
  bookingId: number;
  serviceCenterName: string;
  serviceCenterAddress: string;
  serviceCenterCity: string;
  appointmentTime: string;
  bookingTime: string;
  tokenNumber: string;
  status: string;
  distance?: number;
}

export interface FailureResponse {
  failureType: string;
  severity: "NO ISSUE" | "LOW" | "MEDIUM" | "CRITICAL";
  message: string;
}
