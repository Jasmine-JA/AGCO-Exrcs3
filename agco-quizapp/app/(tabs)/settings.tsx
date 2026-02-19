import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
    Alert,
    Modal,
    SafeAreaView,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from "react-native";

const COLORS = {
  bg: "#0a0a0f",
  surface: "rgba(240,236,228,0.04)",
  surfaceHover: "rgba(240,236,228,0.08)",
  border: "rgba(240,236,228,0.10)",
  borderStrong: "rgba(240,236,228,0.20)",
  text: "#f0ece4",
  textMuted: "rgba(240,236,228,0.45)",
  textFaint: "rgba(240,236,228,0.25)",
  accent: "#ff5a1f",
  accentMuted: "rgba(255,90,31,0.12)",
  accentBorder: "rgba(255,90,31,0.35)",
  correct: "#00c878",
  correctMuted: "rgba(0,200,120,0.10)",
  wrong: "#ff5050",
  wrongMuted: "rgba(255,80,80,0.10)",
  input: "#16161e",
  inputBorder: "rgba(240,236,228,0.14)",
  card: "#111116",
};

const QUESTIONS_KEY = "quiz-questions-v1";
const TIMER_KEY = "quiz-timer-v1";

type Question = {
  id: number;
  type: "multiple" | "truefalse" | "checkbox";
  question: string;
  choices: Record<string, string>;
  answer: string | string[];
};

const TIMER_PRESETS = [
  { label: "Off", value: 0 },
  { label: "30s", value: 30 },
  { label: "1 min", value: 60 },
  { label: "2 min", value: 120 },
  { label: "3 min", value: 180 },
  { label: "5 min", value: 300 },
  { label: "10 min", value: 600 },
];

// ─── Question Form Modal ──────────────────────────────────────────────────────
function QuestionFormModal({
  visible,
  question,
  onSave,
  onClose,
}: {
  visible: boolean;
  question: Question | null;
  onSave: (q: Question) => void;
  onClose: () => void;
}) {
  const isEdit = !!question;
  const [qText, setQText] = useState("");
  const [type, setType] = useState<"multiple" | "truefalse" | "checkbox">("multiple");
  const [choices, setChoices] = useState<Record<string, string>>({ A: "", B: "", C: "", D: "" });
  const [answer, setAnswer] = useState<string[]>([]);

  useEffect(() => {
    if (question) {
      setQText(question.question);
      setType(question.type);
      setChoices({ ...question.choices });
      setAnswer(Array.isArray(question.answer) ? question.answer : [question.answer]);
    } else {
      setQText("");
      setType("multiple");
      setChoices({ A: "", B: "", C: "", D: "" });
      setAnswer([]);
    }
  }, [question, visible]);

  useEffect(() => {
    if (type === "truefalse") {
      setChoices({ A: "True", B: "False" });
      setAnswer([]);
    } else if (type === "multiple") {
      if (!choices.C) setChoices({ A: "", B: "", C: "", D: "" });
      setAnswer([]);
    } else {
      if (!choices.C) setChoices({ A: "", B: "", C: "", D: "" });
      setAnswer([]);
    }
  }, [type]);

  const choiceKeys = Object.keys(choices);

  const toggleAnswer = (key: string) => {
    if (type === "checkbox") {
      setAnswer((prev) =>
        prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
      );
    } else {
      setAnswer([key]);
    }
  };

  const handleSave = () => {
    if (!qText.trim()) {
      Alert.alert("Validation", "Please enter a question.");
      return;
    }
    const filledChoices = choiceKeys.filter((k) => choices[k]?.trim());
    if (filledChoices.length < 2) {
      Alert.alert("Validation", "Please add at least 2 answer choices.");
      return;
    }
    if (answer.length === 0) {
      Alert.alert("Validation", "Please select the correct answer(s).");
      return;
    }
    const cleanChoices: Record<string, string> = {};
    filledChoices.forEach((k) => (cleanChoices[k] = choices[k].trim()));

    const saved: Question = {
      id: question?.id ?? Date.now(),
      type,
      question: qText.trim(),
      choices: cleanChoices,
      answer: type === "checkbox" ? answer : answer[0],
    };
    onSave(saved);
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={modalStyles.root}>
        <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />

        {/* Header */}
        <View style={modalStyles.header}>
          <TouchableOpacity onPress={onClose} style={modalStyles.headerBtn}>
            <Text style={modalStyles.headerBtnText}>Cancel</Text>
          </TouchableOpacity>
          <Text style={modalStyles.headerTitle}>
            {isEdit ? "Edit Question" : "Add Question"}
          </Text>
          <TouchableOpacity onPress={handleSave} style={modalStyles.headerBtnSave}>
            <Text style={modalStyles.headerBtnSaveText}>Save</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={modalStyles.body} showsVerticalScrollIndicator={false}>
          {/* Question text */}
          <Text style={modalStyles.label}>QUESTION</Text>
          <TextInput
            style={modalStyles.textArea}
            value={qText}
            onChangeText={setQText}
            placeholder="Enter your question here..."
            placeholderTextColor={COLORS.textFaint}
            multiline
            numberOfLines={3}
          />

          {/* Type selector */}
          <Text style={modalStyles.label}>QUESTION TYPE</Text>
          <View style={modalStyles.typeRow}>
            {(["multiple", "truefalse", "checkbox"] as const).map((t) => (
              <TouchableOpacity
                key={t}
                style={[
                  modalStyles.typeBtn,
                  type === t && modalStyles.typeBtnActive,
                ]}
                onPress={() => setType(t)}
                activeOpacity={0.75}
              >
                <Text
                  style={[
                    modalStyles.typeBtnText,
                    type === t && modalStyles.typeBtnTextActive,
                  ]}
                >
                  {t === "multiple"
                    ? "Multiple"
                    : t === "truefalse"
                    ? "True/False"
                    : "Multi-Select"}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Choices */}
          <Text style={modalStyles.label}>
            ANSWER CHOICES{" "}
            <Text style={{ color: COLORS.textFaint }}>
              (tap letter to mark correct)
            </Text>
          </Text>
          {choiceKeys.map((key) => {
            const isCorrect = answer.includes(key);
            return (
              <View key={key} style={modalStyles.choiceRow}>
                <TouchableOpacity
                  style={[
                    modalStyles.choiceLetter,
                    isCorrect && modalStyles.choiceLetterCorrect,
                  ]}
                  onPress={() => toggleAnswer(key)}
                  activeOpacity={0.75}
                >
                  <Text
                    style={[
                      modalStyles.choiceLetterText,
                      isCorrect && { color: COLORS.correct },
                    ]}
                  >
                    {key}
                  </Text>
                </TouchableOpacity>
                <TextInput
                  style={[
                    modalStyles.choiceInput,
                    isCorrect && {
                      borderColor: "rgba(0,200,120,0.4)",
                      backgroundColor: COLORS.correctMuted,
                    },
                    type === "truefalse" && { color: COLORS.textMuted },
                  ]}
                  value={choices[key] || ""}
                  onChangeText={(val) =>
                    type !== "truefalse" &&
                    setChoices((prev) => ({ ...prev, [key]: val }))
                  }
                  placeholder={`Choice ${key}`}
                  placeholderTextColor={COLORS.textFaint}
                  editable={type !== "truefalse"}
                />
              </View>
            );
          })}

          {type === "checkbox" && (
            <View style={modalStyles.infoBox}>
              <Text style={modalStyles.infoText}>
                💡 Tap multiple letters to mark multiple correct answers.
              </Text>
            </View>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}

const modalStyles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 56,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerBtn: { paddingHorizontal: 4, paddingVertical: 4 },
  headerBtnText: { color: COLORS.textMuted, fontSize: 15 },
  headerBtnSave: {
    backgroundColor: COLORS.accent,
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 4,
  },
  headerBtnSaveText: { color: "#fff", fontSize: 14, fontWeight: "700" },
  headerTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.text,
    letterSpacing: -0.3,
  },
  body: { flex: 1, paddingHorizontal: 20, paddingTop: 24 },
  label: {
    fontSize: 10,
    letterSpacing: 2,
    color: COLORS.textFaint,
    fontWeight: "700",
    marginBottom: 10,
    marginTop: 20,
  },
  textArea: {
    backgroundColor: COLORS.input,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: 6,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: COLORS.text,
    fontSize: 15,
    lineHeight: 22,
    minHeight: 80,
    textAlignVertical: "top",
  },
  typeRow: { flexDirection: "row", gap: 8, marginBottom: 4 },
  typeBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    alignItems: "center",
  },
  typeBtnActive: {
    borderColor: COLORS.accentBorder,
    backgroundColor: COLORS.accentMuted,
  },
  typeBtnText: { color: COLORS.textMuted, fontSize: 12, fontWeight: "600" },
  typeBtnTextActive: { color: COLORS.accent },
  choiceRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 10 },
  choiceLetter: {
    width: 36,
    height: 36,
    borderRadius: 4,
    backgroundColor: "rgba(240,236,228,0.06)",
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  choiceLetterCorrect: {
    backgroundColor: COLORS.correctMuted,
    borderColor: "rgba(0,200,120,0.5)",
  },
  choiceLetterText: {
    fontSize: 13,
    fontWeight: "800",
    color: COLORS.textMuted,
  },
  choiceInput: {
    flex: 1,
    backgroundColor: COLORS.input,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: COLORS.text,
    fontSize: 14,
  },
  infoBox: {
    backgroundColor: "rgba(255,170,0,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,170,0,0.25)",
    borderRadius: 6,
    padding: 12,
    marginTop: 8,
    marginBottom: 40,
  },
  infoText: { color: "rgba(255,170,0,0.9)", fontSize: 13, lineHeight: 18 },
});

// ─── Settings Tab Root ────────────────────────────────────────────────────────
export default function QuizSettingsTab() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingQ, setEditingQ] = useState<Question | null>(null);

  const loadData = async () => {
    try {
      const [qs, ts] = await Promise.all([
        AsyncStorage.getItem(QUESTIONS_KEY),
        AsyncStorage.getItem(TIMER_KEY),
      ]);
      if (qs) {
        setQuestions(JSON.parse(qs));
      } else {
        const { questions: defaultQ } = require("../../questions");
        setQuestions(defaultQ);
        await AsyncStorage.setItem(QUESTIONS_KEY, JSON.stringify(defaultQ));
      }
      if (ts) setTimerSeconds(parseInt(ts));
    } catch {
      try {
        const { questions: defaultQ } = require("../../questions");
        setQuestions(defaultQ);
      } catch {}
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const saveQuestions = async (updated: Question[]) => {
    setQuestions(updated);
    await AsyncStorage.setItem(QUESTIONS_KEY, JSON.stringify(updated));
  };

  const saveTimer = async (secs: number) => {
    setTimerSeconds(secs);
    await AsyncStorage.setItem(TIMER_KEY, String(secs));
  };

  const handleSaveQuestion = async (q: Question) => {
    let updated: Question[];
    if (editingQ) {
      updated = questions.map((item) => (item.id === q.id ? q : item));
    } else {
      updated = [...questions, q];
    }
    await saveQuestions(updated);
    setModalVisible(false);
    setEditingQ(null);
  };

  const handleDelete = (id: number) => {
    Alert.alert("Delete Question", "Are you sure you want to delete this question?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          const updated = questions.filter((q) => q.id !== id);
          await saveQuestions(updated);
        },
      },
    ]);
  };

  const handleEdit = (q: Question) => {
    setEditingQ(q);
    setModalVisible(true);
  };

  const handleAdd = () => {
    setEditingQ(null);
    setModalVisible(true);
  };

  const typeLabel: Record<string, string> = {
    multiple: "MCQ",
    truefalse: "T/F",
    checkbox: "Multi",
  };

  const typeColor: Record<string, string> = {
    multiple: COLORS.accent,
    truefalse: "#00c878",
    checkbox: "#aa88ff",
  };

  return (
    <SafeAreaView style={settingsStyles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />

      <ScrollView
        style={settingsStyles.scroll}
        contentContainerStyle={settingsStyles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={settingsStyles.pageHeader}>
          <Text style={settingsStyles.pageTitle}>Quiz Settings</Text>
          <Text style={settingsStyles.pageSubtitle}>
            Manage questions and configure the quiz timer
          </Text>
        </View>

        {/* ── Timer Section ── */}
        <View style={settingsStyles.section}>
          <View style={settingsStyles.sectionHeader}>
            <Text style={settingsStyles.sectionTitle}>⏱  QUIZ TIMER</Text>
            <View style={settingsStyles.timerBadge}>
              <Text style={settingsStyles.timerBadgeText}>
                {timerSeconds === 0
                  ? "Off"
                  : timerSeconds < 60
                  ? `${timerSeconds}s`
                  : `${timerSeconds / 60}m`}
              </Text>
            </View>
          </View>
          <Text style={settingsStyles.sectionDesc}>
            Set a countdown timer for the quiz. When it reaches zero, the quiz
            auto-submits with the current score.
          </Text>

          <View style={settingsStyles.timerGrid}>
            {TIMER_PRESETS.map((preset) => (
              <TouchableOpacity
                key={preset.value}
                style={[
                  settingsStyles.timerBtn,
                  timerSeconds === preset.value && settingsStyles.timerBtnActive,
                ]}
                onPress={() => saveTimer(preset.value)}
                activeOpacity={0.75}
              >
                <Text
                  style={[
                    settingsStyles.timerBtnText,
                    timerSeconds === preset.value && settingsStyles.timerBtnTextActive,
                  ]}
                >
                  {preset.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* ── Questions Section ── */}
        <View style={settingsStyles.section}>
          <View style={settingsStyles.sectionHeader}>
            <Text style={settingsStyles.sectionTitle}>📋  QUESTIONS</Text>
            <Text style={settingsStyles.sectionCount}>{questions.length} items</Text>
          </View>
          <Text style={settingsStyles.sectionDesc}>
            Add, edit, or delete quiz questions. Changes apply immediately to
            the Preview Quiz tab.
          </Text>

          {/* Add button */}
          <TouchableOpacity
            style={settingsStyles.addBtn}
            onPress={handleAdd}
            activeOpacity={0.85}
          >
            <Text style={settingsStyles.addBtnIcon}>＋</Text>
            <Text style={settingsStyles.addBtnText}>Add New Question</Text>
          </TouchableOpacity>

          {/* Question list */}
          {questions.length === 0 ? (
            <View style={settingsStyles.emptyState}>
              <Text style={settingsStyles.emptyIcon}>📭</Text>
              <Text style={settingsStyles.emptyText}>No questions yet.</Text>
              <Text style={settingsStyles.emptySubtext}>
                Tap "Add New Question" to get started.
              </Text>
            </View>
          ) : (
            <View style={settingsStyles.questionList}>
              {questions.map((q, index) => (
                <View key={q.id} style={settingsStyles.questionCard}>
                  <View style={settingsStyles.questionCardTop}>
                    <View style={settingsStyles.questionMeta}>
                      <Text style={settingsStyles.questionNum}>
                        {index + 1}
                      </Text>
                      <View
                        style={[
                          settingsStyles.typePill,
                          {
                            backgroundColor: `${typeColor[q.type]}18`,
                            borderColor: `${typeColor[q.type]}44`,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            settingsStyles.typePillText,
                            { color: typeColor[q.type] },
                          ]}
                        >
                          {typeLabel[q.type]}
                        </Text>
                      </View>
                    </View>
                    <View style={settingsStyles.questionActions}>
                      <TouchableOpacity
                        style={settingsStyles.actionBtn}
                        onPress={() => handleEdit(q)}
                        activeOpacity={0.75}
                      >
                        <Text style={settingsStyles.actionBtnEdit}>Edit</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[settingsStyles.actionBtn, settingsStyles.actionBtnDeleteWrap]}
                        onPress={() => handleDelete(q.id)}
                        activeOpacity={0.75}
                      >
                        <Text style={settingsStyles.actionBtnDelete}>Delete</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                  <Text style={settingsStyles.questionText} numberOfLines={2}>
                    {q.question}
                  </Text>
                  <View style={settingsStyles.answerRow}>
                    <Text style={settingsStyles.answerLabel}>Answer: </Text>
                    <Text style={settingsStyles.answerVal}>
                      {Array.isArray(q.answer) ? q.answer.join(", ") : q.answer}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Reset to defaults */}
        <TouchableOpacity
          style={settingsStyles.resetBtn}
          onPress={() => {
            Alert.alert(
              "Reset Questions",
              "This will replace all current questions with the original defaults. This cannot be undone.",
              [
                { text: "Cancel", style: "cancel" },
                {
                  text: "Reset",
                  style: "destructive",
                  onPress: async () => {
                    try {
                      const { questions: defaultQ } = require("../../questions");
                      await saveQuestions(defaultQ);
                    } catch {}
                  },
                },
              ]
            );
          }}
          activeOpacity={0.75}
        >
          <Text style={settingsStyles.resetBtnText}>Reset to Default Questions</Text>
        </TouchableOpacity>
      </ScrollView>

      <QuestionFormModal
        visible={modalVisible}
        question={editingQ}
        onSave={handleSaveQuestion}
        onClose={() => {
          setModalVisible(false);
          setEditingQ(null);
        }}
      />
    </SafeAreaView>
  );
}

const settingsStyles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 60 },
  pageHeader: {
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: 24,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  pageTitle: {
    fontSize: 32,
    fontWeight: "800",
    color: COLORS.text,
    letterSpacing: -1,
    marginBottom: 4,
  },
  pageSubtitle: { fontSize: 14, color: COLORS.textMuted, lineHeight: 20 },
  section: {
    marginHorizontal: 24,
    marginTop: 28,
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 20,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 11,
    letterSpacing: 2,
    color: COLORS.textFaint,
    fontWeight: "700",
  },
  sectionCount: {
    fontSize: 11,
    color: COLORS.textFaint,
    fontWeight: "600",
    letterSpacing: 0.5,
  },
  sectionDesc: {
    fontSize: 13,
    color: COLORS.textMuted,
    lineHeight: 19,
    marginBottom: 18,
  },
  timerBadge: {
    backgroundColor: COLORS.accentMuted,
    borderWidth: 1,
    borderColor: COLORS.accentBorder,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
  },
  timerBadgeText: { color: COLORS.accent, fontSize: 11, fontWeight: "700" },
  timerGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  timerBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  timerBtnActive: {
    borderColor: COLORS.accentBorder,
    backgroundColor: COLORS.accentMuted,
  },
  timerBtnText: {
    color: COLORS.textMuted,
    fontSize: 13,
    fontWeight: "600",
  },
  timerBtnTextActive: { color: COLORS.accent },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 6,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: COLORS.accentBorder,
    backgroundColor: COLORS.accentMuted,
    marginBottom: 16,
  },
  addBtnIcon: { color: COLORS.accent, fontSize: 18, fontWeight: "700" },
  addBtnText: { color: COLORS.accent, fontSize: 14, fontWeight: "700" },
  emptyState: { alignItems: "center", paddingVertical: 32 },
  emptyIcon: { fontSize: 40, marginBottom: 12 },
  emptyText: { fontSize: 16, fontWeight: "700", color: COLORS.textMuted, marginBottom: 4 },
  emptySubtext: { fontSize: 13, color: COLORS.textFaint },
  questionList: { gap: 10 },
  questionCard: {
    backgroundColor: "rgba(240,236,228,0.03)",
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: 14,
  },
  questionCardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  questionMeta: { flexDirection: "row", alignItems: "center", gap: 8 },
  questionNum: {
    fontSize: 11,
    fontWeight: "800",
    color: COLORS.textFaint,
    width: 18,
  },
  typePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1,
  },
  typePillText: { fontSize: 10, fontWeight: "700", letterSpacing: 0.5 },
  questionActions: { flexDirection: "row", gap: 6 },
  actionBtn: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  actionBtnDeleteWrap: {
    borderColor: "rgba(255,80,80,0.25)",
    backgroundColor: "rgba(255,80,80,0.07)",
  },
  actionBtnEdit: { color: COLORS.accent, fontSize: 12, fontWeight: "700" },
  actionBtnDelete: { color: COLORS.wrong, fontSize: 12, fontWeight: "700" },
  questionText: {
    fontSize: 14,
    color: COLORS.text,
    lineHeight: 20,
    marginBottom: 8,
  },
  answerRow: { flexDirection: "row", alignItems: "center" },
  answerLabel: { fontSize: 11, color: COLORS.textFaint, fontWeight: "600" },
  answerVal: {
    fontSize: 11,
    color: COLORS.correct,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  resetBtn: {
    marginHorizontal: 24,
    marginTop: 20,
    paddingVertical: 14,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "rgba(255,80,80,0.2)",
    backgroundColor: "rgba(255,80,80,0.06)",
    alignItems: "center",
  },
  resetBtnText: { color: COLORS.wrong, fontSize: 13, fontWeight: "700" },
});