import AsyncStorage from "@react-native-async-storage/async-storage";

const SESSION_KEY = "service_center_session";

export interface ServiceCenterSession {
  id: number;
  name: string;
}

export const saveServiceCenterSession = async (
  session: ServiceCenterSession
) => {
  await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(session));
};

export const loadServiceCenterSession =
  async (): Promise<ServiceCenterSession | null> => {
    try {
      const raw = await AsyncStorage.getItem(SESSION_KEY);
      return raw ? (JSON.parse(raw) as ServiceCenterSession) : null;
    } catch (error) {
      console.warn("Failed to load session", error);
      return null;
    }
  };

export const clearServiceCenterSession = async () => {
  await AsyncStorage.removeItem(SESSION_KEY);
};
