import {
  mysqlTable,
  varchar,
  text,
  timestamp,
  boolean,
  float,
  int,
  index,
  unique,
  mysqlEnum,
} from "drizzle-orm/mysql-core";

// ユーザーテーブル
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  username: varchar("username", { length: 50 }).notNull().unique(),
  email: varchar("email", { length: 320 }),
  displayName: varchar("display_name", { length: 100 }),
  bio: text("bio"),
  avatarUrl: varchar("avatar_url", { length: 500 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  isActive: boolean("is_active").default(true).notNull(),
});

// 位置情報テーブル（暗号化された正確な位置）
export const userLocations = mysqlTable(
  "user_locations",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    // 暗号化された正確な位置（検索には使用しない）
    encryptedLatitude: text("encrypted_latitude").notNull(),
    encryptedLongitude: text("encrypted_longitude").notNull(),
    accuracy: float("accuracy"),
    // 検索・マッチングに使用する抽象化された位置
    geohash6: varchar("geohash_6", { length: 6 }).notNull(), // 約1.2km四方
    geohash7: varchar("geohash_7", { length: 7 }).notNull(), // 約150m四方
    areaName: varchar("area_name", { length: 255 }), // "渋谷駅周辺"
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
    expiresAt: timestamp("expires_at").notNull(),
  },
  (table) => ({
    userIdIdx: unique("unique_user_location").on(table.userId),
    geohash6Idx: index("idx_geohash_6").on(table.geohash6),
    geohash7Idx: index("idx_geohash_7").on(table.geohash7),
    expiresAtIdx: index("idx_expires_at").on(table.expiresAt),
  })
);

// 投稿テーブル
export const posts = mysqlTable(
  "posts",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    content: text("content").notNull(),
    mediaUrls: text("media_urls"), // JSON配列として保存
    // 位置情報の公開設定
    locationVisibility: mysqlEnum("location_visibility", [
      "hidden",
      "area_only",
      "distance",
    ]).default("hidden"),
    // 公開用位置情報（抽象化済み）
    geohash: varchar("geohash", { length: 7 }), // 投稿時のジオハッシュ
    areaName: varchar("area_name", { length: 255 }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
    likesCount: int("likes_count").default(0).notNull(),
    commentsCount: int("comments_count").default(0).notNull(),
  },
  (table) => ({
    userIdIdx: index("idx_user_id").on(table.userId),
    geohashIdx: index("idx_geohash").on(table.geohash),
    createdAtIdx: index("idx_created_at").on(table.createdAt),
  })
);

// 近隣マッチングテーブル（事前計算）
export const nearbyMatches = mysqlTable(
  "nearby_matches",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    nearbyUserId: int("nearby_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    // 距離範囲（曖昧化済み）
    distanceRange: varchar("distance_range", { length: 20 }).notNull(), // "500m-1km"
    // マッチング時のジオハッシュ
    geohashIntersection: varchar("geohash_intersection", { length: 6 }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    expiresAt: timestamp("expires_at").notNull(),
  },
  (table) => ({
    userIdIdx: index("idx_nearby_user_id").on(table.userId),
    expiresAtIdx: index("idx_nearby_expires_at").on(table.expiresAt),
    uniqueMatch: unique("unique_user_nearby").on(table.userId, table.nearbyUserId),
  })
);

// いいねテーブル
export const likes = mysqlTable(
  "likes",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    postId: int("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    uniqueLike: unique("unique_user_post_like").on(table.userId, table.postId),
    postIdIdx: index("idx_like_post_id").on(table.postId),
  })
);

// コメントテーブル
export const comments = mysqlTable(
  "comments",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    postId: int("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    content: text("content").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    postIdIdx: index("idx_comment_post_id").on(table.postId),
    createdAtIdx: index("idx_comment_created_at").on(table.createdAt),
  })
);

// 型エクスポート
export type User = typeof users.$inferSelect;
export type UserLocation = typeof userLocations.$inferSelect;
export type Post = typeof posts.$inferSelect;
export type NearbyMatch = typeof nearbyMatches.$inferSelect;
export type Like = typeof likes.$inferSelect;
export type Comment = typeof comments.$inferSelect;

export type InsertUser = typeof users.$inferInsert;
export type InsertUserLocation = typeof userLocations.$inferInsert;
export type InsertPost = typeof posts.$inferInsert;
export type InsertNearbyMatch = typeof nearbyMatches.$inferInsert;
export type InsertLike = typeof likes.$inferInsert;
export type InsertComment = typeof comments.$inferInsert;
