import { format } from "date-fns";
import { desc, eq } from "drizzle-orm";
import {
  createLeadAngleSchema,
  createLeadSchema,
  tooHigh,
  tooLow,
  type FindLeadsBody,
  type UserInfo,
} from "lib";
import { array, maxValue, minValue, number, object, omit, pipe, type InferOutput } from "valibot";

import { fetchGithubSnapshot } from "./internal/llm.ts";
import { leadAngleTable } from "./lead.db.ts";
import { getLlmConfigByLabel as getConfigByLabel, toRunArgs } from "./llm.ts";
import { type DB } from "./pg.ts";

export const getSyncPortfolioLLM = async (db: DB, user: UserInfo) =>
  toRunArgs(await getConfigByLabel(db, "sync-portfolio", user.id), {
    context: { "Github Snapshot": JSON.stringify(await fetchGithubSnapshot(user)) },
    user,
  });

export const getSyncAnglesLLM = async (db: DB, user: UserInfo) =>
  toRunArgs(await getConfigByLabel(db, "sync-lead-angles", user.id), {
    context: {
      "Github Snapshot": JSON.stringify(await fetchGithubSnapshot(user)),
      "Past Angles":
        "```json\n" +
        JSON.stringify(
          await db
            .select()
            .from(leadAngleTable)
            .where(eq(leadAngleTable.user_id, user.id))
            .orderBy(desc(leadAngleTable.score), desc(leadAngleTable.updated_at))
            .limit(10),
        ) +
        "\n```json",
    },

    schema: array(createLeadAngleSchema),
    user,
  });

export const leadInsertSchema = object({
  ...omit(createLeadSchema, ["fit_score"]).entries,
  fit_score: pipe(
    number(),
    minValue(1, tooLow("Fit score", 1)),
    maxValue(10, tooHigh("Fit score", 10)),
  ),
});

export type LeadInsertSchema = InferOutput<typeof leadInsertSchema>;

export const getJdToLeadLLM = async (db: DB, user: UserInfo, context?: Record<string, string>) =>
  toRunArgs(await getConfigByLabel(db, "jd-to-lead", user.id), {
    user,
    context,
    schema: leadInsertSchema,
  });

export const getFindLeadsLLM = async (db: DB, user: UserInfo, opts?: FindLeadsBody) =>
  toRunArgs(await getConfigByLabel(db, "find-leads", user.id), {
    user,
    promptArgs: {
      count: opts?.count || 5,
      date: opts?.date || format(Date.now(), "yyyy-MM-dd"),
      search:
        opts?.search ||
        (await db.query.leadAngleTable.findFirst({
          where: { user_id: user.id },
          orderBy: { score: "desc", updated_at: "desc" },
        })) ||
        "ANY",
    },
    schema: array(leadInsertSchema),
  });
