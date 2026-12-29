
import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";

// ========================================
// 1. 서버 주소
// ========================================

// PC 브라우저에서 테스트할 때
const BACKEND_URL = "https://foodnavi-c3qa.onrender.com/recommend";

// 스마트폰에서 테스트할 때는 위 주소 대신 아래 주소 사용
// const BACKEND_URL = "http://192.168.2.113:8000/recommend";


// ========================================
// 2. 메인 화면
// ========================================

export default function HomeScreen() {

  const [steps, setSteps] = useState("");
  const [sleep, setSleep] = useState("");
  const [pref, setPref] = useState("");

  const [language, setLanguage] = useState<"ko" | "en">("ko");

  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // ======================================
  // 3. 언어별 화면 문구
  // ======================================

  const t = {
    ko: {
      subtitle: "AI 기반 맞춤 식단 추천",
      intro: "오늘의 생활 데이터를 입력해 주세요.",
      steps: "오늘 걸음 수",
      stepsPlaceholder: "예: 8500",
      sleep: "어제 수면 시간",
      sleepPlaceholder: "예: 7.5",
      preference: "선호하는 음식 스타일",
      preferencePlaceholder: "예: 매운 음식, 고단백, 가벼운 음식",
      optional: "선택 사항",
      button: "식단 추천 받기",
      loading: "AI가 맞춤 식단을 분석하고 있어요...",
      resultTitle: "오늘의 추천 음식",
      resultSubtitle: "입력한 생활 데이터를 바탕으로 AI가 추천했어요.",
      empty: "아직 추천 결과가 없습니다.",
      inputError: "걸음 수와 수면 시간을 올바르게 입력해 주세요.",
      stepsError: "걸음 수는 0 이상의 정수로 입력해 주세요.",
      sleepError: "수면 시간은 0~24시간으로 입력해 주세요.",
      serverError: "서버에 연결할 수 없습니다. 서버 실행 상태와 주소를 확인해 주세요.",
      retry: "다시 추천받기",
    },

    en: {
      subtitle: "AI Personalized Food Recommendation",
      intro: "Enter your daily activity information.",
      steps: "Today's Steps",
      stepsPlaceholder: "e.g. 8500",
      sleep: "Last Night's Sleep",
      sleepPlaceholder: "e.g. 7.5",
      preference: "Food Preferences",
      preferencePlaceholder: "e.g. Spicy, high-protein, light meals",
      optional: "Optional",
      button: "Get Food Recommendations",
      loading: "AI is analyzing your daily data...",
      resultTitle: "Today's Food Recommendations",
      resultSubtitle: "Personalized recommendations based on your daily data.",
      empty: "No recommendations yet.",
      inputError: "Please enter valid steps and sleep hours.",
      stepsError: "Steps must be a non-negative integer.",
      sleepError: "Sleep duration must be between 0 and 24 hours.",
      serverError: "Unable to connect to the server. Please check the server and URL.",
      retry: "Try Again",
    },
  };

  const text = t[language];

  const recommendations = result
  .trim()
  .split(/\n\s*\n/)
  .map((item) => {
    const cleaned = item
      .replace(/^\s*[1-5]\s*[.)]\s*/, "")
      .trim();

    if (!cleaned) return null;

    const parts = cleaned.split(
      /추천 이유:|Recommendation reason:/i
    );

    const heading = parts[0].trim();
    const reason = parts.slice(1).join("").trim();

    const [name, category] = heading
      .split("|")
      .map((v) => v.trim());

    return {
      name,
      category: category || (
        language === "ko" ? "추천 메뉴" : "Recommended"
      ),
      reason: reason || heading,
    };
  })
  .filter(
    (item): item is {
      name: string;
      category: string;
      reason: string;
    } => item !== null
  )
  .slice(0, 5);

  // ======================================
  // 4. AI 추천 요청
  // ======================================

  const recommendFood = async () => {

    setError("");
    setResult("");

    const stepValue = Number(steps);
    const sleepValue = Number(sleep);

    // 입력값 검사
    if (
      steps.trim() === "" ||
      sleep.trim() === "" ||
      !Number.isFinite(stepValue) ||
      !Number.isFinite(sleepValue)
    ) {
      setError(text.inputError);
      return;
    }

    if (!Number.isInteger(stepValue) || stepValue < 0) {
      setError(text.stepsError);
      return;
    }

    if (sleepValue < 0 || sleepValue > 24) {
      setError(text.sleepError);
      return;
    }

    setLoading(true);

    try {

      const payload = {
        steps: stepValue,
        sleep: sleepValue,
        user_preference: pref.trim() || null,
        language: language,
      };

      const response = await fetch(BACKEND_URL, {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();

      if (!data.recommended_text) {
        throw new Error("Empty AI response");
      }

      setResult(data.recommended_text);

    } catch (err) {

      console.error("FoodNavi API Error:", err);

      setError(text.serverError);

    } finally {

      setLoading(false);

    }
  };


  // ======================================
  // 5. 화면 구성
  // ======================================

  return (

    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >

      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >

        {/* 로고 및 제목 */}

        <View style={styles.header}>

          <View style={styles.logo}>
            <Text style={styles.logoText}>F</Text>
          </View>

          <Text style={styles.title}>
            FoodNavi
          </Text>

          <Text style={styles.subtitle}>
            {text.subtitle}
          </Text>

        </View>


        {/* 언어 선택 */}

        <View style={styles.languageContainer}>

          <TouchableOpacity
            style={[
              styles.languageButton,
              language === "ko" && styles.languageActive,
            ]}
            onPress={() => setLanguage("ko")}
          >
            <Text
              style={[
                styles.languageText,
                language === "ko" && styles.languageTextActive,
              ]}
            >
              한국어
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.languageButton,
              language === "en" && styles.languageActive,
            ]}
            onPress={() => setLanguage("en")}
          >
            <Text
              style={[
                styles.languageText,
                language === "en" && styles.languageTextActive,
              ]}
            >
              English
            </Text>
          </TouchableOpacity>

        </View>


        {/* 입력 영역 */}

        <View style={styles.section}>

          <Text style={styles.sectionTitle}>
            {text.intro}
          </Text>


          {/* 걸음 수 */}

          <View style={styles.inputGroup}>

            <Text style={styles.label}>
              {text.steps}
            </Text>

            <TextInput
              style={styles.input}
              placeholder={text.stepsPlaceholder}
              placeholderTextColor="#A0AAA4"
              keyboardType="numeric"
              value={steps}
              onChangeText={setSteps}
            />

          </View>


          {/* 수면 시간 */}

          <View style={styles.inputGroup}>

            <Text style={styles.label}>
              {text.sleep}
            </Text>

            <TextInput
              style={styles.input}
              placeholder={text.sleepPlaceholder}
              placeholderTextColor="#A0AAA4"
              keyboardType="decimal-pad"
              value={sleep}
              onChangeText={setSleep}
            />

          </View>


          {/* 음식 취향 */}

          <View style={styles.inputGroup}>

            <View style={styles.labelRow}>

              <Text style={styles.label}>
                {text.preference}
              </Text>

              <Text style={styles.optional}>
                {text.optional}
              </Text>

            </View>

            <TextInput
              style={styles.input}
              placeholder={text.preferencePlaceholder}
              placeholderTextColor="#A0AAA4"
              value={pref}
              onChangeText={setPref}
            />

          </View>

        </View>


        {/* 추천 버튼 */}

        <TouchableOpacity
          style={[
            styles.button,
            loading && styles.buttonDisabled,
          ]}
          onPress={recommendFood}
          disabled={loading}
          activeOpacity={0.8}
        >

          {loading ? (

            <View style={styles.loadingRow}>

              <ActivityIndicator color="#FFFFFF" />

              <Text style={styles.buttonText}>
                {text.loading}
              </Text>

            </View>

          ) : (

            <Text style={styles.buttonText}>
              {text.button}
            </Text>

          )}

        </TouchableOpacity>


        {/* 오류 메시지 */}

        {error !== "" && (

          <View style={styles.errorBox}>

            <Text style={styles.errorText}>
              {error}
            </Text>

          </View>

        )}


        {/* 추천 결과 */}

        <View style={styles.resultCard}>

          <View style={styles.resultHeader}>

            <Text style={styles.resultTitle}>
              {text.resultTitle}
            </Text>

            <View style={styles.aiBadge}>
              <Text style={styles.aiBadgeText}>
                AI
              </Text>
            </View>

          </View>

          <Text style={styles.resultSubtitle}>
            {text.resultSubtitle}
          </Text>


          {result !== "" ? (

  <View style={styles.recommendationList}>
    {recommendations.map((item, index) => (

      <View key={index} style={styles.foodItem}>

        <View style={styles.foodItemHeader}>
          <Text style={styles.foodNumber}>
            0{index + 1}
          </Text>

          <View style={styles.foodInfo}>
            <Text style={styles.foodName}>
              {item.name}
            </Text>

            <Text style={styles.foodCategory}>
              {item.category}
            </Text>
          </View>
        </View>

        <Text style={styles.foodReason}>
          {item.reason}
        </Text>

      </View>

    ))}
  </View>

) : (

            !loading && (

              <Text style={styles.emptyText}>
                {text.empty}
              </Text>

            )

          )}

        </View>


        {/* 하단 안내 */}

        <Text style={styles.footer}>
          FoodNavi · Eat Better, Live Better
        </Text>

      </ScrollView>

    </KeyboardAvoidingView>

  );

}


// ========================================
// 6. 디자인 스타일
// ========================================

const styles = StyleSheet.create({

  screen: {
    flex: 1,
    backgroundColor: "#F5F8F5",
  },

  container: {
    flexGrow: 1,
    width: "100%",
    maxWidth: 650,
    alignSelf: "center",
    paddingHorizontal: 24,
    paddingTop: 35,
    paddingBottom: 45,
  },

  // 헤더

  header: {
    alignItems: "center",
    marginBottom: 25,
  },

  logo: {
    width: 58,
    height: 58,
    borderRadius: 19,
    backgroundColor: "#245C43",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
  },

  logoText: {
    color: "#FFFFFF",
    fontSize: 34,
    fontWeight: "800",
  },

  title: {
    fontSize: 32,
    fontWeight: "800",
    color: "#204B37",
    letterSpacing: -1,
  },

  subtitle: {
    fontSize: 14,
    color: "#78877D",
    marginTop: 5,
  },


  // 언어 선택

  languageContainer: {
    flexDirection: "row",
    justifyContent: "center",
    marginBottom: 30,
    gap: 10,
  },

  languageButton: {
    paddingVertical: 9,
    paddingHorizontal: 20,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#DCE6DD",
    backgroundColor: "#FFFFFF",
  },

  languageActive: {
    backgroundColor: "#E3F1E7",
    borderColor: "#A8CBB2",
  },

  languageText: {
    color: "#68756C",
    fontSize: 14,
    fontWeight: "500",
  },

  languageTextActive: {
    color: "#245C43",
    fontWeight: "700",
  },


  // 입력 영역

  section: {
    backgroundColor: "#FFFFFF",
    padding: 22,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#E9EEE9",
    marginBottom: 20,
  },

  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#294B38",
    marginBottom: 18,
  },

  inputGroup: {
    marginBottom: 18,
  },

  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 9,
  },

  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#394A3F",
    marginBottom: 9,
  },

  optional: {
    fontSize: 12,
    color: "#9AA69C",
  },

  input: {
    backgroundColor: "#F8FAF8",
    borderWidth: 1,
    borderColor: "#E2E9E3",
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 14,
    fontSize: 15,
    color: "#263C2E",
  },


  // 추천 버튼

  button: {
    backgroundColor: "#286347",
    paddingVertical: 17,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 22,
    shadowColor: "#245C43",
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 3,
  },

  buttonDisabled: {
    backgroundColor: "#8AA999",
  },

  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },

  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },


  // 오류 메시지

  errorBox: {
    backgroundColor: "#FFF0EF",
    borderRadius: 12,
    padding: 14,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: "#F4D5D2",
  },

  errorText: {
    color: "#B34B43",
    fontSize: 13,
    lineHeight: 20,
  },


  // 추천 결과

  resultCard: {
    backgroundColor: "#FFFFFF",
    padding: 22,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#E9EEE9",
    minHeight: 155,
  },

  resultHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 7,
  },

  resultTitle: {
    fontSize: 19,
    fontWeight: "800",
    color: "#294B38",
  },

  aiBadge: {
    backgroundColor: "#E4F2E8",
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
  },

  aiBadgeText: {
    color: "#286347",
    fontSize: 12,
    fontWeight: "800",
  },

  resultSubtitle: {
    fontSize: 12,
    color: "#929D94",
    marginBottom: 18,
  },

  resultText: {
    fontSize: 15,
    color: "#394A3F",
    lineHeight: 27,
  },

  emptyText: {
    fontSize: 14,
    color: "#A0AAA4",
    textAlign: "center",
    paddingVertical: 20,
  },


  // 하단

  footer: {
    textAlign: "center",
    color: "#A3ADA5",
    fontSize: 11,
    marginTop: 30,
  },

  recommendationList: {
  gap: 12,
},

foodItem: {
  backgroundColor: "#F8FAF8",
  borderWidth: 1,
  borderColor: "#E6ECE7",
  borderRadius: 15,
  padding: 16,
},

foodItemHeader: {
  flexDirection: "row",
  alignItems: "center",
  marginBottom: 10,
},

foodNumber: {
  fontSize: 17,
  fontWeight: "800",
  color: "#8AA999",
  marginRight: 13,
},

foodInfo: {
  flex: 1,
},

foodName: {
  fontSize: 16,
  fontWeight: "700",
  color: "#294B38",
},

foodCategory: {
  fontSize: 11,
  color: "#718579",
  marginTop: 4,
},

foodReason: {
  fontSize: 13,
  color: "#59675D",
  lineHeight: 21,
},
});
