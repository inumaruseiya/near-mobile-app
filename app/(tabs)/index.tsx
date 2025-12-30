import { ScrollView, Text, View, TouchableOpacity, ActivityIndicator } from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { useAuth } from "@/hooks/use-auth";
import { router } from "expo-router";

/**
 * ホーム画面 - Near
 * 
 * 近隣ユーザーの投稿フィードを表示
 */
export default function HomeScreen() {
  const { user, isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <ScreenContainer className="justify-center items-center">
        <ActivityIndicator size="large" />
      </ScreenContainer>
    );
  }

  if (!isAuthenticated) {
    return (
      <ScreenContainer className="p-6">
        <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
          <View className="flex-1 justify-center items-center gap-8">
            {/* Hero Section */}
            <View className="items-center gap-4">
              <Text className="text-4xl font-bold text-foreground">Near</Text>
              <Text className="text-base text-muted text-center">
                近くにいる人と繋がる{"\n"}位置情報ベースのローカルSNS
              </Text>
            </View>

            {/* 説明カード */}
            <View className="w-full max-w-sm bg-surface rounded-2xl p-6 shadow-sm border border-border">
              <Text className="text-lg font-semibold text-foreground mb-2">
                プライバシー保護
              </Text>
              <Text className="text-sm text-muted leading-relaxed">
                あなたの正確な位置は公開されません。エリアと距離範囲のみが表示されます。
              </Text>
            </View>

            {/* ログインボタン */}
            <View className="items-center">
              <TouchableOpacity
                className="bg-primary px-8 py-4 rounded-full active:opacity-80"
                onPress={() => {
                  // OAuth login will be handled by the auth system
                  router.push("/oauth/login" as any);
                }}
              >
                <Text className="text-background font-semibold text-base">
                  ログインして始める
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer className="p-6">
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <View className="flex-1 gap-6">
          {/* ヘッダー */}
          <View className="gap-2">
            <Text className="text-3xl font-bold text-foreground">ホーム</Text>
            <Text className="text-sm text-muted">
              ようこそ、{user?.displayName || user?.username || "ゲスト"}さん
            </Text>
          </View>

          {/* 位置情報ステータス */}
          <View className="bg-surface rounded-2xl p-4 border border-border">
            <Text className="text-base font-semibold text-foreground mb-2">
              位置情報
            </Text>
            <Text className="text-sm text-muted">
              位置情報を有効にして近隣のユーザーを見つけましょう
            </Text>
            <TouchableOpacity
              className="mt-3 bg-primary px-4 py-2 rounded-lg active:opacity-80 self-start"
              onPress={() => {
                // 位置情報の更新処理
                console.log("位置情報を更新");
              }}
            >
              <Text className="text-background font-medium text-sm">
                位置情報を更新
              </Text>
            </TouchableOpacity>
          </View>

          {/* 投稿フィード（プレースホルダー） */}
          <View className="gap-4">
            <Text className="text-xl font-semibold text-foreground">
              近隣の投稿
            </Text>
            
            <View className="bg-surface rounded-2xl p-4 border border-border">
              <Text className="text-sm text-muted text-center py-8">
                まだ投稿がありません{"\n"}最初の投稿を作成しましょう！
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
