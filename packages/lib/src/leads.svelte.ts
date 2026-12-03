import { mkMutationSv, mkQuerySv } from "./fetch.svelte";
import {
  createLeadAngleSrv,
  createLeadSrv,
  findLeadsSrv,
  getLeadAnglesSrv,
  getLeadsSrv,
  jdToLeadSrv,
  syncLeadAnglesSrv,
  syncPortfolioSrv,
} from "./leads.ts";

export const createAngleMutationSv = mkMutationSv(createLeadAngleSrv);
export const getAnglesQuerySv = mkQuerySv(getLeadAnglesSrv);
export const syncLeadAnglesMutationSv = mkMutationSv(syncLeadAnglesSrv);

export const getLeadsQuerySv = mkQuerySv(getLeadsSrv);
export const findLeadsMutationSv = mkMutationSv(findLeadsSrv);
export const jdToLeadMutationSv = mkMutationSv(jdToLeadSrv);
export const createLeadMutationSv = mkMutationSv(createLeadSrv);
export const syncPortfolioMutationSv = mkMutationSv(syncPortfolioSrv);
