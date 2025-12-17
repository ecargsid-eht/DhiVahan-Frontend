import React, { useEffect, useMemo, useState, useRef } from "react";
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  TextInput,
  Platform,
} from "react-native";
import * as Speech from "expo-speech";
import { FailureResponse } from "../types";

interface VoiceAssistantProps {
  issues: FailureResponse[];
}

export default function VoiceAssistant({ issues }: VoiceAssistantProps) {
  const [visible, setVisible] = useState(false);
  const [listening, setListening] = useState(false);
  const [recognized, setRecognized] = useState<string>("");
  const [messages, setMessages] = useState<
    Array<{ id: string; from: "user" | "assistant"; text: string }>
  >([]);
  const [voiceAvailable, setVoiceAvailable] = useState(false);
  const [textInput, setTextInput] = useState("");
  const [useWebSpeech, setUseWebSpeech] = useState(false);
  const VoiceRef = useRef<any>(null);
  const webRecognitionRef = useRef<any>(null);

  // Initialize Voice module
  useEffect(() => {
    const initVoice = async () => {
      try {
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const VoiceModule = require("@react-native-voice/voice").default;

        // Check if module loaded successfully
        if (!VoiceModule) {
          console.log(
            "Voice module is null - not available in this environment"
          );
          setVoiceAvailable(false);
          return;
        }

        VoiceRef.current = VoiceModule;

        // Set up event handlers
        VoiceModule.onSpeechStart = () => {
          console.log("Voice: Speech started");
          setListening(true);
        };

        VoiceModule.onSpeechEnd = () => {
          console.log("Voice: Speech ended");
          setListening(false);
        };

        VoiceModule.onSpeechResults = (e: any) => {
          console.log("Voice: Results received", e.value);
          const text = e?.value?.[0] || "";
          setRecognized(text);
          if (text) {
            handleCommand(text);
          }
        };

        VoiceModule.onSpeechError = (e: any) => {
          console.log("Voice: Error", e.error);
          setListening(false);
        };

        // Check if voice recognition is available (safely)
        if (VoiceModule.isAvailable) {
          const available = await VoiceModule.isAvailable();
          setVoiceAvailable(available === 1);
          console.log("Voice recognition available:", available === 1);
        } else {
          console.log("Voice.isAvailable method not found");
          setVoiceAvailable(false);
        }
      } catch (error) {
        console.log("Voice module not available:", error);
        setVoiceAvailable(false);
        VoiceRef.current = null;
      }
    };

    initVoice();

    // Try to initialize Web Speech API if on web
    if (Platform.OS === "web") {
      try {
        const SpeechRecognition =
          (window as any).SpeechRecognition ||
          (window as any).webkitSpeechRecognition;
        if (SpeechRecognition) {
          const recognition = new SpeechRecognition();
          recognition.continuous = false;
          recognition.interimResults = false;
          recognition.lang = "en-US";

          recognition.onstart = () => {
            console.log("Web Speech: Started");
            setListening(true);
          };

          recognition.onresult = (event: any) => {
            const text = event.results[0][0].transcript;
            console.log("Web Speech: Result", text);
            setRecognized(text);
            handleCommand(text);
            setListening(false);
          };

          recognition.onerror = (event: any) => {
            console.log("Web Speech: Error", event.error);
            setListening(false);
          };

          recognition.onend = () => {
            console.log("Web Speech: Ended");
            setListening(false);
          };

          webRecognitionRef.current = recognition;
          setUseWebSpeech(true);
          setVoiceAvailable(true);
          console.log("Web Speech API initialized");
        }
      } catch (error) {
        console.log("Web Speech API not available:", error);
      }
    }

    return () => {
      Speech.stop();
      if (VoiceRef.current) {
        try {
          VoiceRef.current.destroy().then(() => {
            VoiceRef.current.removeAllListeners();
          });
        } catch (e) {
          console.log("Error cleaning up voice:", e);
        }
      }
      if (webRecognitionRef.current) {
        try {
          webRecognitionRef.current.abort();
        } catch (e) {
          console.log("Error cleaning up web speech:", e);
        }
      }
    };
  }, []);

  const greeting =
    "Hi, I'm your DhiVahan Assistant. You can say: 'show status'.";

  const statusText = useMemo(() => {
    if (!issues || issues.length === 0) {
      return "All systems are normal. No issues detected.";
    }
    const parts: string[] = [];
    parts.push(
      `I found ${issues.length} active issue${issues.length > 1 ? "s" : ""}.`
    );
    issues.slice(0, 3).forEach((iss, idx) => {
      parts.push(
        `${idx + 1}. ${iss.failureType} (${iss.severity}). ${iss.message}`
      );
    });
    if (issues.length > 3) {
      parts.push("There are more issues not listed here.");
    }
    return parts.join(" ");
  }, [issues]);

  const speak = (text: string, autoListenAfter = true) => {
    return new Promise<void>((resolve) => {
      try {
        Speech.stop();
        Speech.speak(text, {
          language: "en-IN",
          rate: 1.0,
          pitch: 1.0,
          onDone: () => {
            console.log("TTS finished");
            resolve();
            // Auto-start listening after speech ends
            if (autoListenAfter && voiceAvailable) {
              setTimeout(() => {
                startListening();
              }, 500);
            }
          },
          onError: () => {
            console.log("TTS error");
            resolve();
          },
        });
      } catch (error) {
        console.log("Speech error:", error);
        resolve();
      }
    });
  };

  const pushUser = (text: string) =>
    setMessages((prev) => [
      { id: Date.now() + "-u", from: "user", text },
      ...prev,
    ]);
  const pushAssistant = (text: string) =>
    setMessages((prev) => [
      { id: Date.now() + "-a", from: "assistant", text },
      ...prev,
    ]);

  const handleCommand = (text: string) => {
    const lower = text.toLowerCase();
    if (lower.includes("show status") || lower.includes("status")) {
      pushUser(text);
      pushAssistant(statusText);
      speak(statusText);
    } else {
      pushUser(text);
      const help = "I didn't catch that. Try saying: 'show status'.";
      pushAssistant(help);
      speak(help);
    }
  };

  const handleTextSubmit = () => {
    if (textInput.trim()) {
      handleCommand(textInput);
      setTextInput("");
    }
  };

  const startListening = async () => {
    // Use Web Speech API if available
    if (useWebSpeech && webRecognitionRef.current) {
      try {
        console.log("Starting Web Speech recognition...");
        setRecognized("");
        webRecognitionRef.current.start();
      } catch (error) {
        console.log("Error starting web speech:", error);
        Alert.alert("Error", "Could not start voice recognition: " + error);
      }
      return;
    }

    // Use native voice module
    if (!VoiceRef.current) {
      Alert.alert(
        "Voice Not Available",
        "Voice recognition is not available. Try typing your command instead."
      );
      return;
    }

    if (!voiceAvailable) {
      const help =
        "Voice input not available on this device. Use the Show Status button or type your command.";
      pushAssistant(help);
      speak(help, false);
      return;
    }

    try {
      console.log("Starting to listen...");
      setRecognized("");

      // Stop any existing session first
      try {
        await VoiceRef.current.stop();
        await VoiceRef.current.destroy();
      } catch (e) {
        // Ignore errors when stopping non-existent session
      }

      // Small delay to ensure cleanup
      await new Promise((resolve) => setTimeout(resolve, 100));

      // Start listening
      await VoiceRef.current.start("en-US");
      setListening(true);
      console.log("Listening started successfully");
    } catch (error) {
      console.log("Error starting voice recognition:", error);
      setListening(false);
      Alert.alert(
        "Listening Error",
        "Could not start voice recognition. Error: " + JSON.stringify(error)
      );
    }
  };

  const stopListening = async () => {
    // Stop Web Speech if active
    if (useWebSpeech && webRecognitionRef.current) {
      try {
        webRecognitionRef.current.stop();
        setListening(false);
      } catch (error) {
        console.log("Error stopping web speech:", error);
      }
      return;
    }

    // Stop native voice module
    if (!VoiceRef.current) return;

    try {
      console.log("Stopping listening...");
      await VoiceRef.current.stop();
      await VoiceRef.current.destroy();
      setListening(false);
      console.log("Listening stopped");
    } catch (error) {
      console.log("Error stopping voice recognition:", error);
      setListening(false);
    }
  };

  const open = () => {
    setVisible(true);
    setTimeout(() => {
      speak(greeting);
    }, 200);
  };

  const onShowStatus = () => {
    pushAssistant(statusText);
    speak(statusText);
  };

  return (
    <>
      <View style={styles.fabWrap}>
        <TouchableOpacity activeOpacity={0.9} onPress={open} style={styles.fab}>
          <Text style={styles.fabLabel}>Voice AI</Text>
        </TouchableOpacity>
      </View>

      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={() => setVisible(false)}
      >
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <View style={styles.headerRow}>
              <Text style={styles.title}>DhiVahan Assistant</Text>
              {voiceAvailable && (
                <View style={styles.statusBadge}>
                  <Text style={styles.statusText}>🎤 Ready</Text>
                </View>
              )}
            </View>
            <Text style={styles.greeting}>{greeting}</Text>

            <View style={styles.actions}>
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={onShowStatus}
              >
                <Text style={styles.primaryBtnText}>Show Status</Text>
              </TouchableOpacity>
              {!listening ? (
                <TouchableOpacity
                  style={[
                    styles.listenBtn,
                    !voiceAvailable && styles.disabledBtn,
                  ]}
                  onPress={startListening}
                  disabled={!voiceAvailable}
                >
                  <Text style={styles.listenBtnText}>
                    {voiceAvailable ? "Start Listening" : "Voice N/A"}
                  </Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={styles.listenBtnActive}
                  onPress={stopListening}
                >
                  <Text style={styles.listenBtnText}>● Stop</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={styles.secondaryBtn}
                onPress={() => setVisible(false)}
              >
                <Text style={styles.secondaryBtnText}>Close</Text>
              </TouchableOpacity>
            </View>

            {/* Text input fallback for Expo Go */}
            {!voiceAvailable && (
              <View style={styles.textInputContainer}>
                <TextInput
                  style={styles.textInput}
                  placeholder="Type your command (e.g., 'show status')"
                  placeholderTextColor="#9ca3af"
                  value={textInput}
                  onChangeText={setTextInput}
                  onSubmitEditing={handleTextSubmit}
                  returnKeyType="send"
                />
                <TouchableOpacity
                  style={styles.sendBtn}
                  onPress={handleTextSubmit}
                  disabled={!textInput.trim()}
                >
                  <Text style={styles.sendBtnText}>Send</Text>
                </TouchableOpacity>
              </View>
            )}

            {listening && (
              <View style={styles.listeningIndicator}>
                <Text style={styles.listeningText}>
                  🎤 Listening... Speak now!
                </Text>
              </View>
            )}

            {!!recognized && (
              <View style={styles.responseBox}>
                <Text style={styles.responseTitle}>You said</Text>
                <Text style={styles.responseText}>{recognized}</Text>
              </View>
            )}

            {!voiceAvailable && Platform.OS !== "web" && (
              <View style={styles.warningBox}>
                <Text style={styles.warningText}>
                  💡 Voice recognition unavailable in Expo Go. Type your command
                  above or use "Show Status" button.
                </Text>
              </View>
            )}

            <Text style={styles.historyTitle}>Recent</Text>
            <ScrollView
              style={styles.history}
              contentContainerStyle={{ paddingBottom: 8 }}
            >
              {messages.map((m) => (
                <View
                  key={m.id}
                  style={
                    m.from === "user"
                      ? styles.bubbleUser
                      : styles.bubbleAssistant
                  }
                >
                  <Text
                    style={
                      m.from === "user"
                        ? styles.bubbleUserText
                        : styles.bubbleAssistantText
                    }
                  >
                    {m.text}
                  </Text>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  fabWrap: {
    position: "absolute",
    right: 20,
    bottom: 96,
    zIndex: 50,
  },
  fab: {
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 24,
    backgroundColor: "#111827",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 12,
    elevation: 8,
  },
  fabLabel: {
    fontSize: 15,
    fontWeight: "700",
    color: "#ffffff",
    letterSpacing: 0.6,
  },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: "#fff",
    padding: 20,
    paddingBottom: 28,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
  },
  statusBadge: {
    backgroundColor: "#dcfce7",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 12,
    color: "#166534",
  },
  greeting: {
    marginTop: 12,
    color: "#374151",
    fontSize: 14,
  },
  actions: {
    marginTop: 16,
    flexDirection: "row",
    gap: 12,
    flexWrap: "wrap",
  },
  primaryBtn: {
    backgroundColor: "#10b981",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
  },
  primaryBtnText: {
    color: "#fff",
    fontWeight: "700",
  },
  listenBtn: {
    backgroundColor: "#2563eb",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
  },
  disabledBtn: {
    backgroundColor: "#94a3b8",
  },
  listenBtnActive: {
    backgroundColor: "#dc2626",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
  },
  listenBtnText: {
    color: "#fff",
    fontWeight: "700",
  },
  secondaryBtn: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
  },
  secondaryBtnText: {
    color: "#374151",
    fontWeight: "700",
  },
  listeningIndicator: {
    marginTop: 16,
    backgroundColor: "#dbeafe",
    borderRadius: 12,
    padding: 12,
    borderWidth: 2,
    borderColor: "#2563eb",
  },
  listeningText: {
    color: "#1e40af",
    fontWeight: "700",
    textAlign: "center",
    fontSize: 16,
  },
  responseBox: {
    marginTop: 16,
    backgroundColor: "#f3f4f6",
    borderRadius: 12,
    padding: 12,
  },
  responseTitle: {
    fontWeight: "700",
    color: "#374151",
    marginBottom: 4,
  },
  responseText: {
    color: "#374151",
  },
  warningBox: {
    marginTop: 16,
    backgroundColor: "#fef3c7",
    borderRadius: 12,
    padding: 12,
  },
  warningText: {
    color: "#92400e",
    fontSize: 13,
  },
  textInputContainer: {
    marginTop: 16,
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
  },
  textInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 16,
    fontSize: 15,
    color: "#111827",
    backgroundColor: "#f9fafb",
  },
  sendBtn: {
    backgroundColor: "#10b981",
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
  },
  sendBtnText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 15,
  },
  historyTitle: {
    marginTop: 16,
    marginBottom: 8,
    fontWeight: "700",
    color: "#111827",
  },
  history: {
    maxHeight: 160,
  },
  bubbleUser: {
    alignSelf: "flex-end",
    backgroundColor: "#e0f2fe",
    borderRadius: 12,
    padding: 10,
    marginBottom: 8,
    maxWidth: "80%",
  },
  bubbleAssistant: {
    alignSelf: "flex-start",
    backgroundColor: "#f3f4f6",
    borderRadius: 12,
    padding: 10,
    marginBottom: 8,
    maxWidth: "80%",
  },
  bubbleUserText: {
    color: "#0c4a6e",
  },
  bubbleAssistantText: {
    color: "#111827",
  },
});
