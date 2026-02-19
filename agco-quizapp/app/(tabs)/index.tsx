import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

const COLORS = {
  bg: "#0a0a0f",
  surface: "rgba(240,236,228,0.04)",
  border: "rgba(240,236,228,0.10)",
  text: "#f0ece4",
  textMuted: "rgba(240,236,228,0.45)",
  textFaint: "rgba(240,236,228,0.25)",
  accent: "#ff5a1f",
  accentMuted: "rgba(255,90,31,0.12)",
  accentBorder: "rgba(255,90,31,0.40)",
  accentLight: "#ff8c5a",
  correct: "#00c878",
  correctMuted: "rgba(0,200,120,0.12)",
  correctBorder: "rgba(0,200,120,0.45)",
  wrong: "#ff5050",
  wrongMuted: "rgba(255,80,80,0.12)",
  wrongBorder: "rgba(255,80,80,0.35)",
  timerWarn: "#ffaa00",
  timerDanger: "#ff3030",
};

const HIGH_SCORE_KEY = "quiz-high-score-v1";
const QUESTIONS_KEY = "quiz-questions-v1";
const TIMER_KEY = "quiz-timer-v1";

// ─── Home Screen ─────────────────────────────────────────────────────────────
function HomeScreen({
  onStart,
  highScore,
  timerSeconds,
  questionCount,
}: {
  onStart: () => void;
  highScore: number;
  timerSeconds: number;
  questionCount: number;
}) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 600, useNativeDriver: true }),
    ]).start();
  }, []);

  const formatTimer = (secs: number) => {
    if (secs <= 0) return "∞";
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return m > 0 ? `${m}m${s > 0 ? ` ${s}s` : ""}` : `${s}s`;
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <Animated.View
        style={[
          styles.homeContainer,
          { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
        ]}
      >
        <View style={styles.badge}>
          <Text style={styles.badgeText}>COMPUTER SCIENCE QUIZ</Text>
        </View>
        <Text style={styles.homeTitle}>Test Your</Text>
        <Text style={[styles.homeTitle, { color: COLORS.accent }]}>Knowledge</Text>
        <Text style={styles.homeSubtitle}>
          Challenge yourself with {questionCount} questions covering
          programming fundamentals and CS concepts.
        </Text>

        <View style={styles.metaRow}>
          <View style={styles.metaItem}>
            <Text style={styles.metaNum}>{questionCount}</Text>
            <Text style={styles.metaLabel}>QUESTIONS</Text>
          </View>
          <View style={styles.metaDivider} />
          <View style={styles.metaItem}>
            <Text style={styles.metaNum}>{highScore}</Text>
            <Text style={styles.metaLabel}>HIGH SCORE</Text>
          </View>
          <View style={styles.metaDivider} />
          <View style={styles.metaItem}>
            <Text style={styles.metaNum}>{formatTimer(timerSeconds)}</Text>
            <Text style={styles.metaLabel}>TIMER</Text>
          </View>
        </View>

        <TouchableOpacity style={styles.startBtn} onPress={onStart} activeOpacity={0.85}>
          <Text style={styles.startBtnText}>Start Quiz  →</Text>
        </TouchableOpacity>
      </Animated.View>
    </SafeAreaView>
  );
}

// ─── Timer Bar ────────────────────────────────────────────────────────────────
function TimerBar({
  totalSeconds,
  onExpire,
  running,
}: {
  totalSeconds: number;
  onExpire: () => void;
  running: boolean;
}) {
  const [remaining, setRemaining] = useState(totalSeconds);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const expiredRef = useRef(false);

  useEffect(() => {
    setRemaining(totalSeconds);
    expiredRef.current = false;
  }, [totalSeconds]);

  useEffect(() => {
    if (!running || totalSeconds <= 0) return;
    intervalRef.current = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(intervalRef.current!);
          if (!expiredRef.current) {
            expiredRef.current = true;
            onExpire();
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [running, totalSeconds]);

  if (totalSeconds <= 0) return null;

  const pct = remaining / totalSeconds;
  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;
  const timeStr =
    mins > 0
      ? `${mins}:${secs.toString().padStart(2, "0")}`
      : `${secs}`;

  const barColor =
    pct > 0.5 ? COLORS.correct : pct > 0.25 ? COLORS.timerWarn : COLORS.timerDanger;

  return (
    <View style={timerStyles.wrap}>
      <View style={timerStyles.row}>
        <Text style={timerStyles.label}>⏱  TIME REMAINING</Text>
        <Text style={[timerStyles.time, { color: barColor }]}>{timeStr}</Text>
      </View>
      <View style={timerStyles.track}>
        <View
          style={[
            timerStyles.fill,
            { width: `${pct * 100}%`, backgroundColor: barColor },
          ]}
        />
      </View>
    </View>
  );
}

const timerStyles = StyleSheet.create({
  wrap: { marginBottom: 14 },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  label: {
    fontSize: 10,
    letterSpacing: 2,
    color: COLORS.textFaint,
    fontWeight: "700",
  },
  time: { fontSize: 16, fontWeight: "800", letterSpacing: -0.5 },
  track: {
    height: 4,
    backgroundColor: "rgba(240,236,228,0.07)",
    borderRadius: 4,
    overflow: "hidden",
  },
  fill: { height: "100%", borderRadius: 4 },
});

// ─── Quiz Screen ──────────────────────────────────────────────────────────────
function QuizScreen({
  onFinish,
  questions,
  timerSeconds,
}: {
  onFinish: (score: number, timedOut: boolean) => void;
  questions: any[];
  timerSeconds: number;
}) {
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [submitted, setSubmitted] = useState<Record<number, boolean>>({});
  const [checkboxSel, setCheckboxSel] = useState<Record<number, string[]>>({});
  const [score, setScore] = useState(0);
  const [timerRunning, setTimerRunning] = useState(true);
  const scoreRef = useRef(0);
  const fadeAnim = useRef(new Animated.Value(1)).current;

  const q = questions[current];
  if (!q) return null;
  const isCheckbox = q.type === "checkbox";
  const choiceKeys = Object.keys(q.choices);
  const hasAnswered = !!submitted[q.id];

  const handleExpire = () => {
    setTimerRunning(false);
    onFinish(scoreRef.current, true);
  };

  const animateTransition = (fn: () => void) => {
    Animated.timing(fadeAnim, { toValue: 0, duration: 120, useNativeDriver: true }).start(() => {
      fn();
      Animated.timing(fadeAnim, { toValue: 1, duration: 200, useNativeDriver: true }).start();
    });
  };

  const handleSingleSelect = (key: string) => {
    if (hasAnswered) return;
    const correct = key === q.answer;
    setAnswers((prev) => ({ ...prev, [q.id]: key }));
    setSubmitted((prev) => ({ ...prev, [q.id]: true }));
    if (correct) {
      const newScore = scoreRef.current + 1;
      scoreRef.current = newScore;
      setScore(newScore);
    }
  };

  const handleCheckboxToggle = (key: string) => {
    if (hasAnswered) return;
    setCheckboxSel((prev) => {
      const cur = prev[q.id] || [];
      return {
        ...prev,
        [q.id]: cur.includes(key)
          ? cur.filter((k) => k !== key)
          : [...cur, key],
      };
    });
  };

  const handleCheckboxSubmit = () => {
    if (hasAnswered) return;
    const sel = checkboxSel[q.id] || [];
    const ans = Array.isArray(q.answer) ? q.answer : [q.answer];
    const correct =
      sel.length === ans.length && sel.every((k: string) => ans.includes(k));
    setSubmitted((prev) => ({ ...prev, [q.id]: true }));
    if (correct) {
      const newScore = scoreRef.current + 1;
      scoreRef.current = newScore;
      setScore(newScore);
    }
  };

  const getChoiceState = (key: string) => {
    if (!hasAnswered) {
      if (isCheckbox) {
        const sel = checkboxSel[q.id] || [];
        return sel.includes(key) ? "selected" : "default";
      }
      return answers[q.id] === key ? "selected" : "default";
    }
    const ans = Array.isArray(q.answer) ? q.answer : [q.answer];
    if (ans.includes(key)) return "correct";
    if (isCheckbox) {
      const sel = checkboxSel[q.id] || [];
      return sel.includes(key) ? "wrong" : "default";
    }
    return answers[q.id] === key ? "wrong" : "default";
  };

  const getChoiceColors = (state: string) => {
    switch (state) {
      case "selected":
        return {
          bg: COLORS.accentMuted,
          border: COLORS.accentBorder,
          text: COLORS.accentLight,
          lb: "rgba(255,90,31,0.18)",
          lborder: COLORS.accent,
          lt: COLORS.accent,
        };
      case "correct":
        return {
          bg: COLORS.correctMuted,
          border: COLORS.correctBorder,
          text: COLORS.correct,
          lb: "rgba(0,200,120,0.18)",
          lborder: COLORS.correct,
          lt: COLORS.correct,
        };
      case "wrong":
        return {
          bg: COLORS.wrongMuted,
          border: COLORS.wrongBorder,
          text: COLORS.wrong,
          lb: "rgba(255,80,80,0.18)",
          lborder: COLORS.wrong,
          lt: COLORS.wrong,
        };
      default:
        return {
          bg: COLORS.surface,
          border: COLORS.border,
          text: COLORS.text,
          lb: "rgba(240,236,228,0.06)",
          lborder: "rgba(240,236,228,0.12)",
          lt: COLORS.textMuted,
        };
    }
  };

  const typeLabel: Record<string, string> = {
    multiple: "MULTIPLE CHOICE",
    truefalse: "TRUE / FALSE",
    checkbox: "MULTI-SELECT",
  };

  const progress = ((current + 1) / questions.length) * 100;
  const isLast = current === questions.length - 1;
  const canSubmitCheckbox =
    isCheckbox && !hasAnswered && (checkboxSel[q.id] || []).length > 0;

  const feedbackMsg = () => {
    if (!hasAnswered) return null;
    if (isCheckbox) {
      const sel = checkboxSel[q.id] || [];
      const ans = Array.isArray(q.answer) ? q.answer : [q.answer];
      const correct =
        sel.length === ans.length && sel.every((k: string) => ans.includes(k));
      return {
        ok: correct,
        msg: correct
          ? "✓  Correct!"
          : `✗  Correct answers: ${ans.join(" and ")}`,
      };
    }
    const ok = answers[q.id] === q.answer;
    return {
      ok,
      msg: ok
        ? "✓  Correct!"
        : `✗  Correct answer: ${q.answer} — ${q.choices[q.answer as string]}`,
    };
  };

  const fb = feedbackMsg();

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.quizScroll}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.quizHeader}>
          <Text style={styles.quizCounter}>
            {current + 1} / {questions.length}
          </Text>
          <View style={styles.scorePill}>
            <Text style={styles.scorePillText}>Score: {score}</Text>
          </View>
        </View>

        <TimerBar
          totalSeconds={timerSeconds}
          onExpire={handleExpire}
          running={timerRunning}
        />

        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progress}%` }]} />
        </View>

        <Animated.View style={{ opacity: fadeAnim }}>
          <Text style={styles.questionType}>
            {typeLabel[q.type] || "QUESTION"}
          </Text>
          <Text style={styles.questionText}>{q.question}</Text>

          <View style={styles.choices}>
            {choiceKeys.map((key) => {
              const state = getChoiceState(key);
              const c = getChoiceColors(state);
              return (
                <TouchableOpacity
                  key={key}
                  activeOpacity={hasAnswered ? 1 : 0.75}
                  onPress={() =>
                    isCheckbox
                      ? handleCheckboxToggle(key)
                      : handleSingleSelect(key)
                  }
                  style={[
                    styles.choiceBtn,
                    { backgroundColor: c.bg, borderColor: c.border },
                  ]}
                >
                  <View
                    style={[
                      styles.choiceLetter,
                      { backgroundColor: c.lb, borderColor: c.lborder },
                    ]}
                  >
                    <Text style={[styles.choiceLetterText, { color: c.lt }]}>
                      {key}
                    </Text>
                  </View>
                  <Text style={[styles.choiceText, { color: c.text }]}>
                    {q.choices[key]}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {isCheckbox && !hasAnswered && (
            <TouchableOpacity
              style={[
                styles.submitCheckboxBtn,
                !canSubmitCheckbox && { opacity: 0.3 },
              ]}
              onPress={handleCheckboxSubmit}
              disabled={!canSubmitCheckbox}
              activeOpacity={0.85}
            >
              <Text style={styles.submitCheckboxText}>Submit Answer</Text>
            </TouchableOpacity>
          )}

          {fb && (
            <View
              style={[
                styles.feedback,
                fb.ok
                  ? {
                      backgroundColor: COLORS.correctMuted,
                      borderColor: COLORS.correctBorder,
                    }
                  : {
                      backgroundColor: COLORS.wrongMuted,
                      borderColor: COLORS.wrongBorder,
                    },
              ]}
            >
              <Text
                style={[
                  styles.feedbackText,
                  { color: fb.ok ? COLORS.correct : COLORS.wrong },
                ]}
              >
                {fb.msg}
              </Text>
            </View>
          )}
        </Animated.View>

        <View style={styles.navRow}>
          <TouchableOpacity
            style={[styles.navBtn, current === 0 && { opacity: 0.25 }]}
            onPress={() =>
              current > 0 &&
              animateTransition(() => setCurrent((c) => c - 1))
            }
            disabled={current === 0}
            activeOpacity={0.75}
          >
            <Text style={styles.navBtnText}>← Prev</Text>
          </TouchableOpacity>

          {isLast ? (
            <TouchableOpacity
              style={[
                styles.navBtn,
                styles.navBtnPrimary,
                !hasAnswered && { opacity: 0.3 },
              ]}
              onPress={() => hasAnswered && onFinish(score, false)}
              disabled={!hasAnswered}
              activeOpacity={0.85}
            >
              <Text style={[styles.navBtnText, styles.navBtnPrimaryText]}>
                Finish →
              </Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[
                styles.navBtn,
                styles.navBtnPrimary,
                !hasAnswered && { opacity: 0.3 },
              ]}
              onPress={() =>
                hasAnswered &&
                animateTransition(() => setCurrent((c) => c + 1))
              }
              disabled={!hasAnswered}
              activeOpacity={0.85}
            >
              <Text style={[styles.navBtnText, styles.navBtnPrimaryText]}>
                Next →
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Results Screen ───────────────────────────────────────────────────────────
function ResultsScreen({
  score,
  highScore,
  total,
  onRestart,
  timedOut,
}: {
  score: number;
  highScore: number;
  total: number;
  onRestart: () => void;
  timedOut: boolean;
}) {
  const pct = total > 0 ? Math.round((score / total) * 100) : 0;
  const barAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const popAnim = useRef(new Animated.Value(0.4)).current;

  const isNewHigh = score >= highScore && score > 0;
  const emoji =
    timedOut ? "⏰" : pct >= 80 ? "🏆" : pct >= 60 ? "🎯" : pct >= 40 ? "💡" : "📚";
  const title =
    timedOut
      ? "Time's Up!"
      : pct >= 80
      ? "Brilliant!"
      : pct >= 60
      ? "Well Done!"
      : pct >= 40
      ? "Good Try!"
      : "Keep Learning!";

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.spring(popAnim, {
        toValue: 1,
        friction: 5,
        tension: 120,
        useNativeDriver: true,
      }),
      Animated.timing(barAnim, {
        toValue: pct / 100,
        duration: 900,
        delay: 300,
        useNativeDriver: false,
      }),
    ]).start();
  }, []);

  return (
    <SafeAreaView style={styles.safeArea}>
      <Animated.View style={[styles.resultsContainer, { opacity: fadeAnim }]}>
        <Animated.Text
          style={[styles.resultsEmoji, { transform: [{ scale: popAnim }] }]}
        >
          {emoji}
        </Animated.Text>
        <Text style={styles.resultsTitle}>{title}</Text>
        <Text style={styles.resultsSubtitle}>
          {timedOut
            ? "The quiz was auto-submitted when time ran out."
            : isNewHigh
            ? "🎉 New high score!"
            : `You answered ${score} of ${total} correctly`}
        </Text>

        <View style={styles.scoreCards}>
          <View style={[styles.scoreCard, styles.scoreCardHighlight]}>
            <Text style={[styles.scoreVal, { color: COLORS.accent }]}>
              {score}
            </Text>
            <Text style={styles.scoreLabel}>THIS ATTEMPT</Text>
          </View>
          <View style={styles.scoreCard}>
            <Text style={styles.scoreVal}>{highScore}</Text>
            <Text style={styles.scoreLabel}>HIGH SCORE</Text>
          </View>
        </View>

        <View style={styles.pctTrack}>
          <Animated.View
            style={[
              styles.pctFill,
              {
                width: barAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: ["0%", "100%"],
                }),
              },
            ]}
          />
        </View>
        <Text style={styles.pctLabel}>{pct}% correct</Text>

        <TouchableOpacity
          style={[styles.navBtn, styles.navBtnPrimary, { width: "100%" }]}
          onPress={onRestart}
          activeOpacity={0.85}
        >
          <Text style={[styles.navBtnText, styles.navBtnPrimaryText]}>
            Try Again →
          </Text>
        </TouchableOpacity>
      </Animated.View>
    </SafeAreaView>
  );
}

// ─── Root ─────────────────────────────────────────────────────────────────────
export default function PreviewQuizTab() {
  const [screen, setScreen] = useState<"home" | "quiz" | "results">("home");
  const [finalScore, setFinalScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [timedOut, setTimedOut] = useState(false);
  const [quizKey, setQuizKey] = useState(0);
  const [questions, setQuestions] = useState<any[]>([]);
  const [timerSeconds, setTimerSeconds] = useState(0);

  const loadData = async () => {
    try {
      const [hs, qs, ts] = await Promise.all([
        AsyncStorage.getItem(HIGH_SCORE_KEY),
        AsyncStorage.getItem(QUESTIONS_KEY),
        AsyncStorage.getItem(TIMER_KEY),
      ]);
      if (hs) setHighScore(parseInt(hs));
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
      setScreen("home");
      setQuizKey((k) => k + 1);
    }, [])
  );

  const handleFinish = async (score: number, expired: boolean) => {
    setFinalScore(score);
    setTimedOut(expired);
    const newHigh = Math.max(score, highScore);
    setHighScore(newHigh);
    await AsyncStorage.setItem(HIGH_SCORE_KEY, String(newHigh));
    setScreen("results");
  };

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />
      {screen === "home" && (
        <HomeScreen
          onStart={() => setScreen("quiz")}
          highScore={highScore}
          timerSeconds={timerSeconds}
          questionCount={questions.length}
        />
      )}
      {screen === "quiz" && (
        <QuizScreen
          key={quizKey}
          questions={questions}
          timerSeconds={timerSeconds}
          onFinish={handleFinish}
        />
      )}
      {screen === "results" && (
        <ResultsScreen
          score={finalScore}
          highScore={highScore}
          total={questions.length}
          timedOut={timedOut}
          onRestart={() => {
            setQuizKey((k) => k + 1);
            setScreen("quiz");
          }}
        />
      )}
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.bg },
  homeContainer: {
    flex: 1,
    paddingHorizontal: 28,
    paddingTop: 48,
    paddingBottom: 32,
    justifyContent: "center",
  },
  badge: {
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: "rgba(255,90,31,0.4)",
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 2,
    marginBottom: 28,
  },
  badgeText: { color: COLORS.accent, fontSize: 11, letterSpacing: 2, fontWeight: "700" },
  homeTitle: { fontSize: 56, fontWeight: "800", color: COLORS.text, lineHeight: 56, letterSpacing: -1.5 },
  homeSubtitle: { marginTop: 20, fontSize: 15, color: COLORS.textMuted, lineHeight: 24, marginBottom: 40 },
  metaRow: { flexDirection: "row", alignItems: "center", marginBottom: 48 },
  metaItem: { flex: 1, alignItems: "center" },
  metaDivider: { width: 1, height: 36, backgroundColor: "rgba(240,236,228,0.1)" },
  metaNum: { fontSize: 28, fontWeight: "800", color: COLORS.text, letterSpacing: -1 },
  metaLabel: { fontSize: 9, letterSpacing: 1.5, color: COLORS.textFaint, marginTop: 3, fontWeight: "600" },
  startBtn: { backgroundColor: COLORS.accent, paddingVertical: 18, paddingHorizontal: 36, borderRadius: 4, alignItems: "center" },
  startBtnText: { color: "#fff", fontSize: 16, fontWeight: "700", letterSpacing: 0.5 },
  quizScroll: { paddingHorizontal: 24, paddingTop: 20, paddingBottom: 40 },
  quizHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  quizCounter: { fontSize: 12, color: COLORS.textMuted, letterSpacing: 1.5, fontWeight: "600" },
  scorePill: { backgroundColor: "rgba(255,90,31,0.1)", borderWidth: 1, borderColor: "rgba(255,90,31,0.3)", paddingHorizontal: 12, paddingVertical: 4, borderRadius: 20 },
  scorePillText: { color: COLORS.accent, fontSize: 12, fontWeight: "700", letterSpacing: 0.5 },
  progressTrack: { height: 2, backgroundColor: "rgba(240,236,228,0.07)", borderRadius: 2, marginBottom: 28, overflow: "hidden" },
  progressFill: { height: "100%", backgroundColor: COLORS.accent, borderRadius: 2 },
  questionType: { fontSize: 10, letterSpacing: 2, color: COLORS.textFaint, fontWeight: "700", marginBottom: 10 },
  questionText: { fontSize: 22, fontWeight: "700", color: COLORS.text, lineHeight: 32, letterSpacing: -0.4, marginBottom: 28 },
  choices: { gap: 10, marginBottom: 20 },
  choiceBtn: { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 14, paddingHorizontal: 16, borderRadius: 6, borderWidth: 1 },
  choiceLetter: { width: 32, height: 32, borderRadius: 3, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  choiceLetterText: { fontSize: 12, fontWeight: "800", letterSpacing: 0.5 },
  choiceText: { flex: 1, fontSize: 15, lineHeight: 22 },
  submitCheckboxBtn: { backgroundColor: COLORS.accent, paddingVertical: 14, borderRadius: 4, alignItems: "center", marginBottom: 16 },
  submitCheckboxText: { color: "#fff", fontSize: 15, fontWeight: "700" },
  feedback: { borderWidth: 1, borderRadius: 4, paddingHorizontal: 14, paddingVertical: 10, marginBottom: 20 },
  feedbackText: { fontSize: 13, fontWeight: "600", letterSpacing: 0.3, lineHeight: 20 },
  navRow: { flexDirection: "row", gap: 12, marginTop: 8 },
  navBtn: { flex: 1, paddingVertical: 14, borderRadius: 4, borderWidth: 1, borderColor: "rgba(240,236,228,0.12)", backgroundColor: "rgba(240,236,228,0.04)", alignItems: "center" },
  navBtnPrimary: { backgroundColor: COLORS.accent, borderColor: COLORS.accent },
  navBtnText: { color: COLORS.textMuted, fontSize: 14, fontWeight: "700", letterSpacing: 0.3 },
  navBtnPrimaryText: { color: "#fff" },
  resultsContainer: { flex: 1, paddingHorizontal: 28, paddingTop: 48, paddingBottom: 40, alignItems: "center", justifyContent: "center" },
  resultsEmoji: { fontSize: 72, marginBottom: 20 },
  resultsTitle: { fontSize: 38, fontWeight: "800", color: COLORS.text, letterSpacing: -1, marginBottom: 8 },
  resultsSubtitle: { fontSize: 14, color: COLORS.textMuted, marginBottom: 40, textAlign: "center", lineHeight: 22 },
  scoreCards: { flexDirection: "row", gap: 14, marginBottom: 32, width: "100%" },
  scoreCard: { flex: 1, paddingVertical: 24, borderRadius: 8, borderWidth: 1, borderColor: "rgba(240,236,228,0.08)", backgroundColor: "rgba(240,236,228,0.03)", alignItems: "center" },
  scoreCardHighlight: { borderColor: "rgba(255,90,31,0.35)", backgroundColor: "rgba(255,90,31,0.06)" },
  scoreVal: { fontSize: 48, fontWeight: "800", color: COLORS.text, letterSpacing: -2, lineHeight: 52 },
  scoreLabel: { fontSize: 9, letterSpacing: 1.8, color: COLORS.textFaint, fontWeight: "700", marginTop: 4 },
  pctTrack: { height: 6, backgroundColor: "rgba(240,236,228,0.06)", borderRadius: 6, overflow: "hidden", width: "100%", marginBottom: 10 },
  pctFill: { height: "100%", backgroundColor: COLORS.accent, borderRadius: 6 },
  pctLabel: { fontSize: 12, color: COLORS.textMuted, marginBottom: 36, letterSpacing: 0.5 },
});