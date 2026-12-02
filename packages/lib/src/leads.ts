import {
  array,
  decimal,
  domain,
  integer,
  isoDate,
  maxLength,
  maxValue,
  minLength,
  minValue,
  nullish,
  number,
  object,
  optional,
  partial,
  pick,
  picklist,
  pipe,
  string,
  transform,
  union,
  url,
  type InferOutput,
} from "valibot";

import { mkClientSrv } from "./fetch.ts";
import { fileTransformer } from "./fs.ts";
import {
  paginatedRespSchema,
  paginationSearchSchema,
  recordSchema,
  required,
  requiredStr,
  timestamps,
  tNum,
  tooHigh,
  tooLong,
  tooLow,
  tStr,
  type OkResp,
} from "./schema.ts";

export type LeadStatus =
  | "new"
  | "reviewed"
  | "contacted"
  | "replied"
  | "proposal"
  | "won"
  | "lost"
  | "rejected";

export const leadStatuses = [
  "new",
  "reviewed",
  "contacted",
  "replied",
  "proposal",
  "won",
  "lost",
  "rejected",
] as const;

export const promptSchema = object({
  prompt: string(),
});

export type PromptSchema = InferOutput<typeof promptSchema>;
export type PromptArgs = [never, never, PromptSchema];

export const contentSchema = object({
  content: string(),
});

export type ContentBody = InferOutput<typeof contentSchema>;
export type ContentArgs = [never, never, ContentBody];

/*
 * Leads
 * ----------------------------------------
 */
/**
 * Get lead finder system prompt
 */
export const getLeadsSysPromptSrv = mkClientSrv<File, [never, never, never]>({
  method: "GET",
  endpoint: "/contact/leads/prompt/sys",
  transformer: fileTransformer,
});

/**
 * Set lead finder system prompt
 */
export const setLeadsSysPromptSrv = mkClientSrv<OkResp, PromptArgs>({
  method: "POST",
  endpoint: "/contact/leads/prompt/sys",
});

/*
 * Leads
 * ----------------------------------------
 */

/*
 * Create Search angles
 */
export const createLeadAngleSchema = object({
  name: pipe(
    string(tStr("Angle")),
    minLength(1, "Required!"),
    maxLength(256, tooLong("Angle", 256)),
  ),

  score: pipe(number(tNum("Score")), integer(), minValue(0, "Too low!"), maxValue(10, "Too high!")),
});

export const leadAngleSchema = object({
  ...createLeadAngleSchema.entries,
  ...timestamps.entries,
});

export type LeadAngle = InferOutput<typeof leadAngleSchema>;

export type CreateLeadAngleBody = InferOutput<typeof createLeadAngleSchema>;
export type CreateLeadArgs = [never, never, CreateLeadAngleBody];

export const createLeadAngleSrv = mkClientSrv<LeadAngle, CreateLeadArgs>({
  method: "POST",
  endpoint: "/contact/leads/angles",
});

/*
 * Get search angles
 */
export const getLeadAnglesQuerySchema = object({
  ...paginationSearchSchema.entries,
  ...partial(pick(leadAngleSchema, ["score"])).entries,
});

export const getLeadAnglesRespSchema = paginatedRespSchema(leadAngleSchema);
export type GetLeadAnglesResp = InferOutput<typeof getLeadAnglesRespSchema>;

export type GetLeadAnglesQuery = InferOutput<typeof getLeadAnglesQuerySchema>;
export type GetLeadAnglesArgs = [never, GetLeadAnglesQuery, never];

export const getLeadAnglesSrv = mkClientSrv<GetLeadAnglesResp, GetLeadAnglesArgs>({
  method: "GET",
  endpoint: "/contact/leads/angles",
});

/*
 * Create lead
 */

export const leadConcernSchema = string("Concern must be text!");

export const leadEvidenceSchema = object({
  title: optional(string("Title must be text!")),
  url: pipe(string("URL is required!"), url("URL must be url!")),
});

export const leadMatchedRepoSchema = string("<repo> OR <owner>/<repo>");

export const leadSignalSchema = object({
  type: string(tStr("Type")),
  summary: string(tStr("Summary")),
});

export const createLeadSchema = object({
  angle: requiredStr("Search angle"),
  company: string(required("Company")),
  concerns: array(leadConcernSchema),
  contact_role: nullish(string(tStr("Contact role"))),
  domain: pipe(string(tStr("Domain")), domain("Please provide valid domain!")),
  evidence: array(leadEvidenceSchema),
  fit_score: pipe(
    union([string(), number()], "Fit score should be a number!"),
    transform(String),
    decimal(),
    transform(Number),
    number(tNum("Fit score")),
    minValue(1, tooLow("Fit score", 1)),
    maxValue(10, tooHigh("Fit score", 10)),
  ),
  fit_reason: requiredStr("Fit reason"),
  matched_repos: array(leadMatchedRepoSchema),
  notes: nullish(string(tStr("Notes"))),
  reject_reason: nullish(string(tStr("Rejection reason"))),
  signals: pipe(array(leadSignalSchema), minLength(1, "At-least 1 signal must be provided!")),
  status: pipe(picklist(leadStatuses, "Invalid status!")),
  url: nullish(pipe(string("Invalid URL!"), url("Invalid URL!"))),
});

export type CreateLeadBody = InferOutput<typeof createLeadSchema>;

export const leadSchema = object({
  ...recordSchema.entries,
  ...createLeadSchema.entries,
  user_id: recordSchema.entries.id,
});

export const getLeadsQuerySchema = object({
  ...paginationSearchSchema.entries,
  ...partial(pick(leadSchema, ["fit_score", "status"])).entries,
});

export type GetLeadsQuery = InferOutput<typeof getLeadsQuerySchema>;

export type Lead = InferOutput<typeof leadSchema>;
export const leadsRespSchema = paginatedRespSchema(leadSchema);

/**
 * Get leads (Search through existing leads)
 */
export const getLeadsSrv = mkClientSrv<OkResp, [never, GetLeadsQuery, never]>({
  method: "GET",
  endpoint: "/contact/leads",
});

/**
 * Convert job description to lead
 */
export const jdToLeadSrv = mkClientSrv<Lead, [never, never, ContentBody]>({
  method: "POST",
  endpoint: "/contact/leads/from-jd",
});

/**
 * Create new lead
 */
export const createLeadSrv = mkClientSrv<Lead, [never, never, CreateLeadBody]>({
  method: "POST",
  endpoint: "/contact/leads",
});

/*
 * Portfolio
 */
export const syncPortfolioSrv = mkClientSrv<File, [never, never, never]>({
  method: "POST",
  endpoint: "/contact/leads/leads-sync-portfolio",
  transformer: fileTransformer,
});

export const syncLeadAnglesSrv = mkClientSrv<File, [never, never, never]>({
  method: "POST",
  endpoint: "/contact/leads/leads-sync-angles",
});

/*
 * Find leads
 */
export const findLeadsBodySchema = object({
  date: pipe(string("Invalid date!"), isoDate("Invalid date!")),
  search: string("Invalid search angle!"),
  count: pipe(
    number("Invalid count!"),
    integer("Invalid count!"),
    minValue(5, "Min value: 5!"),
    maxValue(50, "Max value: 50!"),
  ),
});

export type FindLeadsBody = InferOutput<typeof findLeadsBodySchema>;

export const findLeadsSrv = mkClientSrv<File, [never, never, FindLeadsBody]>({
  method: "POST",
  endpoint: "/contact/leads/find",
});
