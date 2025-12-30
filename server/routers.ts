import { z } from "zod";
import { COOKIE_NAME } from "../shared/const.js";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";

export const appRouter = router({
  // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // 位置情報関連
  location: router({
    // 位置情報の更新
    update: protectedProcedure
      .input(
        z.object({
          latitude: z.number().min(-90).max(90),
          longitude: z.number().min(-180).max(180),
          accuracy: z.number().optional().default(0),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const locationService = await import("./services/location");
        return await locationService.updateUserLocation(
          ctx.user.id,
          input.latitude,
          input.longitude,
          input.accuracy
        );
      }),

    // 近隣ユーザーの取得
    getNearbyUsers: protectedProcedure
      .input(
        z.object({
          maxDistance: z.number().optional().default(5000),
        })
      )
      .query(async ({ ctx, input }) => {
        const locationService = await import("./services/location");
        return await locationService.findNearbyUsers(ctx.user.id, input.maxDistance);
      }),

    // キャッシュされた近隣マッチの取得
    getCachedMatches: protectedProcedure.query(async ({ ctx }) => {
      const locationService = await import("./services/location");
      return await locationService.getCachedNearbyMatches(ctx.user.id);
    }),
  }),
});

export type AppRouter = typeof appRouter;
