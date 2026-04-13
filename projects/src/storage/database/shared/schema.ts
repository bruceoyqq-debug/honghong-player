import { pgTable, serial, timestamp, varchar, integer, index } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"

export const healthCheck = pgTable("health_check", {
	id: serial().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow(),
});

// 用户表
export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey().notNull(),
    username: varchar("username", { length: 50 }).notNull().unique(),
    password: varchar("password", { length: 255 }).notNull(),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("users_username_idx").on(table.username),
  ]
);

// 游戏记录表
export const gameRecords = pgTable(
  "game_records",
  {
    id: serial("id").primaryKey().notNull(),
    user_id: integer("user_id").notNull().references(() => users.id),
    scenario: varchar("scenario", { length: 100 }).notNull(),
    final_score: integer("final_score").notNull(),
    result: varchar("result", { length: 20 }).notNull(), // 'success' | 'failed'
    played_at: timestamp("played_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("game_records_user_id_idx").on(table.user_id),
    index("game_records_played_at_idx").on(table.played_at),
  ]
);

// 博客文章表 - 暂时注释掉，因为使用 Supabase JS 客户端直接操作
// export const blogPosts = pgTable(
//   "blog_posts",
//   {
//     id: serial("id").primaryKey().notNull(),
//     title: varchar("title", { length: 200 }).notNull(),
//     summary: varchar("summary", { length: 500 }).notNull(),
//     content: text("content").notNull(),
//     slug: varchar("slug", { length: 200 }).notNull().unique(),
//     created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
//   },
//   (table) => [
//     index("blog_posts_slug_idx").on(table.slug),
//     index("blog_posts_created_at_idx").on(table.created_at),
//   ]
// );
