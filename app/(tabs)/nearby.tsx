import { ScrollView, Text, View, TouchableOpacity, ActivityIndicator } from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { useAuth } from "@/hooks/use-auth";
import { router } from "expo-router";

/**
 * 近隣ユーザー画面
 * 
 * 近くにいるユーザーのリストを表示
 */
export default function NearbyScreen() {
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
        <View className="flex-1 justify-center items-center gap-6">
          <Text className="text-2xl font-bold text-foreground">
            ログインが必要です
          </Text>
          <Text className="text-base text-muted text-center">
            近隣のユーザーを見つけるには{"\n"}ログインしてください
          </Text>
          <TouchableOpacity
            className="bg-primary px-8 py-4 rounded-full active:opacity-80"
            onPress={() => {
              router.push("/oauth/login" as any);
            }}
          >
            <Text className="text-background font-semibold text-base">
              ログイン
            </Text>
          </TouchableOpacity>
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer className="p-6">
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <View className="flex-1 gap-6">
          {/* ヘッダー */}
          <View className="gap-2">
            <Text className="text-3xl font-bold text-foreground">近隣ユーザー</Text>
            <Text className="text-sm text-muted">
              あなたの近くにいるユーザー
            </Text>
          </View>

          {/* 距離フィルター */}
          <View className="flex-row gap-2">
            {["500m圏内", "1-2km", "3-5km"].map((range) => (
              <TouchableOpacity
                key={range}
                className="bg-surface px-4 py-2 rounded-full border border-border active:opacity-70"
              >
                <Text className="text-sm text-foreground">{range}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* ユーザーリスト（プレースホルダー） */}
          <View className="gap-4">
            <View className="bg-surface rounded-2xl p-4 border border-border">
              <Text className="text-sm text-muted text-center py-8">
                近隣にユーザーが見つかりませんでした{"\n"}位置情報を更新してみてください
              </Text>
            </View>

            {/* サンプルユーザーカード */}
            <View className="bg-surface rounded-2xl p-4 border border-border gap-3">
              <View className="flex-row items-center justify-between">
                <View className="flex-1">
                  <Text className="text-base font-semibold text-foreground">
                    ユーザー名
                  </Text>
                  <Text className="text-sm text-muted mt-1">
                    渋谷駅周辺 • 500m-1km
                  </Text>
                </View>
                <View className="w-12 h-12 bg-primary rounded-full" />
              </View>
              <Text className="text-sm text-muted">
                自己紹介文がここに表示されます
              </Text>
              <TouchableOpacity className="bg-primary px-4 py-2 rounded-lg active:opacity-80 self-start">
                <Text className="text-background font-medium text-sm">
                  プロフィールを見る
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
