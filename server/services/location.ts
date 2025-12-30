import geohash from "ngeohash";
import { getDistance } from "geolib";
import crypto from "crypto";
import { getDb } from "../_core/db";
import { userLocations, nearbyMatches, users } from "../../drizzle/schema";
import { eq, sql, or, and } from "drizzle-orm";

const ENCRYPTION_KEY = process.env.LOCATION_ENCRYPTION_KEY || "default-key-change-in-production";

// 位置情報の暗号化
function encryptCoordinate(value: number): string {
  const cipher = crypto.createCipheriv(
    "aes-256-cbc",
    Buffer.from(ENCRYPTION_KEY.padEnd(32, "0").slice(0, 32)),
    Buffer.alloc(16, 0)
  );
  let encrypted = cipher.update(value.toString(), "utf8", "hex");
  encrypted += cipher.final("hex");
  return encrypted;
}

// 位置情報の復号化（内部処理のみ）
function decryptCoordinate(encrypted: string): number {
  const decipher = crypto.createDecipheriv(
    "aes-256-cbc",
    Buffer.from(ENCRYPTION_KEY.padEnd(32, "0").slice(0, 32)),
    Buffer.alloc(16, 0)
  );
  let decrypted = decipher.update(encrypted, "hex", "utf8");
  decrypted += decipher.final("utf8");
  return parseFloat(decrypted);
}

// 距離の曖昧化
function obfuscateDistance(meters: number): string {
  if (meters < 500) return "500m圏内";
  if (meters < 1000) return "500m-1km";
  if (meters < 2000) return "1-2km";
  if (meters < 3000) return "2-3km";
  if (meters < 5000) return "3-5km";
  return "5km圏外";
}

// エリア名の取得（簡易版）
async function getAreaName(latitude: number, longitude: number): Promise<string> {
  // 本番環境では Google Maps Geocoding API などを使用
  // ここでは簡易的にジオハッシュから生成
  const hash = geohash.encode(latitude, longitude, 5);
  return `エリア ${hash}`;
}

// 位置情報の更新
export async function updateUserLocation(
  userId: number,
  latitude: number,
  longitude: number,
  accuracy: number
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // ジオハッシュの生成
  const geohash6 = geohash.encode(latitude, longitude, 6); // 約1.2km四方
  const geohash7 = geohash.encode(latitude, longitude, 7); // 約150m四方

  // エリア名の取得
  const areaName = await getAreaName(latitude, longitude);

  // 暗号化
  const encryptedLat = encryptCoordinate(latitude);
  const encryptedLng = encryptCoordinate(longitude);

  // 30日後の有効期限
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

  // データベースに保存（upsert）
  const existing = await db
    .select()
    .from(userLocations)
    .where(eq(userLocations.userId, userId))
    .limit(1);

  if (existing.length > 0) {
    await db
      .update(userLocations)
      .set({
        encryptedLatitude: encryptedLat,
        encryptedLongitude: encryptedLng,
        accuracy,
        geohash6,
        geohash7,
        areaName,
        updatedAt: new Date(),
        expiresAt,
      })
      .where(eq(userLocations.userId, userId));
  } else {
    await db.insert(userLocations).values({
      userId,
      encryptedLatitude: encryptedLat,
      encryptedLongitude: encryptedLng,
      accuracy,
      geohash6,
      geohash7,
      areaName,
      expiresAt,
    });
  }

  // 近隣ユーザーのマッチング更新（非同期）
  updateNearbyMatches(userId, geohash6, latitude, longitude).catch(console.error);

  return { success: true, areaName, geohash: geohash6 };
}

// 近隣ユーザーの検索（プライバシー保護版）
export async function findNearbyUsers(userId: number, maxDistance: number = 5000) {
  const db = await getDb();
  if (!db) return [];

  // 自分の位置情報取得
  const myLocation = await db
    .select()
    .from(userLocations)
    .where(eq(userLocations.userId, userId))
    .limit(1);

  if (myLocation.length === 0) {
    throw new Error("位置情報が登録されていません");
  }

  const myLoc = myLocation[0];

  // 復号化して正確な距離を計算（内部処理のみ）
  const myLat = decryptCoordinate(myLoc.encryptedLatitude);
  const myLng = decryptCoordinate(myLoc.encryptedLongitude);

  // 同じジオハッシュプレフィックスのユーザーを検索
  const prefix = myLoc.geohash6;
  const nearbyLocations = await db
    .select({
      location: userLocations,
      user: users,
    })
    .from(userLocations)
    .innerJoin(users, eq(userLocations.userId, users.id))
    .where(
      and(
        sql`${userLocations.userId} != ${userId}`,
        or(
          sql`${userLocations.geohash6} LIKE ${prefix.substring(0, 4)}%`,
          sql`${userLocations.geohash6} LIKE ${prefix.substring(0, 5)}%`,
          eq(userLocations.geohash6, prefix)
        )
      )
    );

  // 距離を計算し、曖昧化して返す
  const results = nearbyLocations
    .map((row: any) => {
      const theirLat = decryptCoordinate(row.location.encryptedLatitude);
      const theirLng = decryptCoordinate(row.location.encryptedLongitude);

      // 正確な距離を計算
      const exactDistance = getDistance(
        { latitude: myLat, longitude: myLng },
        { latitude: theirLat, longitude: theirLng }
      );

      // maxDistance以内のみ
      if (exactDistance > maxDistance) {
        return null;
      }

      // 距離を曖昧化
      const distanceRange = obfuscateDistance(exactDistance);

      return {
        userId: row.user.id,
        username: row.user.username,
        displayName: row.user.displayName,
        avatarUrl: row.user.avatarUrl,
        areaName: row.location.areaName,
        distanceRange,
        // 正確な距離や座標は含まない
      };
    })
    .filter((r: any) => r !== null);

  return results;
}

// 近隣マッチングの更新（バックグラウンド処理）
async function updateNearbyMatches(
  userId: number,
  geohash6: string,
  latitude: number,
  longitude: number
) {
  const db = await getDb();
  if (!db) return;

  // 既存のマッチを削除
  await db.delete(nearbyMatches).where(eq(nearbyMatches.userId, userId));

  // 新しいマッチを作成
  const nearbyUsers = await findNearbyUsers(userId);

  if (nearbyUsers.length === 0) return;

  const matches = nearbyUsers.map((user: any) => ({
    userId,
    nearbyUserId: user.userId,
    distanceRange: user.distanceRange,
    geohashIntersection: geohash6,
    expiresAt: new Date(Date.now() + 60 * 60 * 1000), // 1時間後
  }));

  await db.insert(nearbyMatches).values(matches).ignore();
}

// 近隣マッチの取得（キャッシュ版）
export async function getCachedNearbyMatches(userId: number) {
  const db = await getDb();
  if (!db) return [];

  const matches = await db
    .select({
      match: nearbyMatches,
      user: users,
    })
    .from(nearbyMatches)
    .innerJoin(users, eq(nearbyMatches.nearbyUserId, users.id))
    .where(
      and(
        eq(nearbyMatches.userId, userId),
        sql`${nearbyMatches.expiresAt} > NOW()`
      )
    );

  return matches.map((row: any) => ({
    userId: row.user.id,
    username: row.user.username,
    displayName: row.user.displayName,
    avatarUrl: row.user.avatarUrl,
    distanceRange: row.match.distanceRange,
  }));
}
