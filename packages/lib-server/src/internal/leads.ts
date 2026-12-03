import {
  findLeadsBodySchema,
  getEnv,
  mkClientSrv,
  type ContentBody,
  type Lead,
  type OkResp,
} from "lib";
import {
  object,
  pipe,
  integer,
  type InferOutput,
  transform,
  string,
  optional,
  partial,
} from "valibot";

export const userParamSchema = object({
  user: pipe(string(), transform(Number), integer()),
});

export type SyncLeadAnglesParams = InferOutput<typeof userParamSchema>;
export type SyncLeadAnglesArgs = [SyncPortfolioParams, never, never];

export const syncLeadAnglesIntSrv = mkClientSrv<OkResp, SyncLeadAnglesArgs>({
  baseURL: getEnv("PUBLIC_SRV_INT_URL"),
  endpoint: "/internal/leads/angles/sync/:user",
  method: "POST",
});

export type SyncPortfolioParams = InferOutput<typeof userParamSchema>;
export type SyncPortfolioArgs = [SyncPortfolioParams, never, never];

export const syncPortfolioIntSrv = mkClientSrv({
  baseURL: getEnv("PUBLIC_SRV_INT_URL"),
  endpoint: "/internal/leads/portfolio/sync/:user",
  method: "POST",
});

export const findLeadsIntBodySchema = optional(partial(findLeadsBodySchema));
export type FindLeadsIntBody = InferOutput<typeof findLeadsIntBodySchema>;
export type FindLeadsIntArgs = [FindLeadsIntParams, never, FindLeadsIntBody];
export type FindLeadsIntParams = InferOutput<typeof userParamSchema>;

export const findLeadsIntSrv = mkClientSrv<OkResp, FindLeadsIntArgs>({
  baseURL: getEnv("PUBLIC_SRV_INT_URL"),
  endpoint: "/internal/leads/find/:user",
  method: "POST",
});

export type JdToLeadsParams = InferOutput<typeof userParamSchema>;
export type JdToLeadsArgs = [JdToLeadsParams, never, ContentBody];

export const jdToLeadIntSrv = mkClientSrv<Lead, JdToLeadsArgs>({
  baseURL: getEnv("PUBLIC_SRV_INT_URL"),
  endpoint: "/internal/leads/from-jd/:user",
  method: "POST",
});
