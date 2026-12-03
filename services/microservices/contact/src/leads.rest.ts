import { and, count, desc, eq, gte, ilike, or } from "drizzle-orm";
import type { FastifyPluginAsync } from "fastify";
import {
  type GetLeadsQuery,
  leadsRespSchema,
  type UserInfo,
  paginationQueryTransform,
  getLeadsQuerySchema,
  contentSchema,
  type ContentBody,
  createLeadSchema,
  leadSchema,
  type CreateLeadBody,
  findLeadsBodySchema,
  FindLeadsBody,
  createLeadAngleSchema,
  leadAngleSchema,
  CreateLeadAngleBody,
  getLeadAnglesQuerySchema,
  getLeadAnglesRespSchema,
  GetLeadAnglesQuery,
} from "lib";
import {
  badReqErrorSchema,
  db,
  findLeadsIntSrv,
  jdToLeadIntSrv,
  leadAngleTable,
  leadTable,
  okSchema,
  syncLeadAnglesIntSrv,
  syncPortfolioIntSrv,
  type TooManyRequestsAPIError,
  tooManyRequestsErrorSchema,
} from "lib-server";

export const leadsRest: FastifyPluginAsync = async (app) => {
  /*
   * Sync portfolio document
   *
   * Runs an LLM with context to create `portfolio.md`
   */
  app.post("/sync-portfolio", {
    config: {
      auth: {
        strategies: "jwt",
        permissions: {
          roles: ["admin"],
        },
        opts: {
          jwt: {
            aud: "auth",
          },
        },
      },
    },

    schema: {
      response: {
        400: badReqErrorSchema,
        200: okSchema,
      },
    },

    handler: async (req, rep) => {
      await syncPortfolioIntSrv({
        params: {
          user: req.userId!,
        },
      });

      rep.status(200).send({
        message: "Portfolio has been updated successfully!",
      });
    },
  });

  /*
   * Find leads
   *
   * Runs an LLM with context find potentional clients (leads)
   */
  app.post("/find", {
    config: {
      auth: {
        strategies: "jwt",
        permissions: {
          roles: ["admin"],
        },
        opts: {
          jwt: {
            aud: "auth",
          },
        },
      },
    },

    schema: {
      body: findLeadsBodySchema,

      response: {
        200: okSchema,
        400: badReqErrorSchema,
        429: tooManyRequestsErrorSchema,
      },
    },

    handler: async (req, rep) => {
      try {
        await findLeadsIntSrv({
          params: {
            user: req.userId!,
          },

          body: req.body as FindLeadsBody,
        });

        rep.status(200).send({
          message: "Lead finder ran successfully!",
        });
      } catch (err) {
        const e = err as TooManyRequestsAPIError;

        if (e.statusCode === 429) {
          return rep.status(e.statusCode).send(e);
        }

        throw e;
      }
    },
  });

  /*
   * Derive a lead from job description
   *
   * Runs an LLM with job description to convert it to a lead
   */
  app.post("/from-jd", {
    config: {
      auth: {
        strategies: "jwt",
        permissions: {
          roles: ["admin"],
        },
        opts: {
          jwt: {
            aud: "auth",
          },
        },
      },
    },

    schema: {
      body: contentSchema,
      response: {
        200: createLeadSchema,
        400: badReqErrorSchema,
        429: tooManyRequestsErrorSchema,
      },
    },

    handler: async (req, rep) => {
      try {
        const result = await jdToLeadIntSrv({
          body: req.body as ContentBody,
          params: {
            user: req.userId!,
          },
        });

        rep.status(200).send(result);
      } catch (err) {
        const e = err as TooManyRequestsAPIError;

        if (e.statusCode === 429) {
          return rep.status(e.statusCode).send(e);
        }

        throw e;
      }
    },
  });

  /*
   * Creates a new lead
   *
   * Runs an LLM with job description to convert it to a lead
   */
  app.post("/", {
    config: {
      auth: {
        strategies: "jwt",
        permissions: {
          roles: ["admin"],
        },
        opts: {
          jwt: {
            aud: "auth",
          },
        },
      },
    },

    schema: {
      body: createLeadSchema,

      response: {
        200: leadSchema,
        400: badReqErrorSchema,
        429: tooManyRequestsErrorSchema,
      },
    },

    handler: async (req, rep) => {
      const user: UserInfo = (await req.getUser?.())!;
      const body = req.body as CreateLeadBody;

      const [result] = await db
        .insert(leadTable)
        .values({
          ...body,
          last_seen_at: new Date(),
          snooze_until: null,
          status: "new",
          user_id: user.id,
        })
        .returning();

      rep.status(200).send(result);
    },
  });

  /**
   * get leads
   */
  app.get(
    "/",
    {
      config: {
        auth: {
          strategies: "jwt",
          permissions: {
            roles: ["admin"],
          },
          opts: {
            jwt: {
              aud: "auth",
            },
          },
        },
      },

      schema: {
        querystring: getLeadsQuerySchema,
        response: {
          200: leadsRespSchema,
          400: badReqErrorSchema,
        },
      },
    },

    async (req, rep) => {
      const query = paginationQueryTransform(req.query as GetLeadsQuery);
      const search = query.search ? `%${query.search}` : undefined;
      const sqlWhere = and(
        eq(leadTable.user_id, req.userId!),
        query.status ? eq(leadTable.status, query.status) : undefined,
        query.fit_score ? gte(leadTable.fit_score, query.fit_score) : undefined,
        search
          ? or(
              ilike(leadTable.company, search),
              ilike(leadTable.contact_role, search),
              ilike(leadTable.domain, search),
              ilike(leadTable.notes, search),
            )
          : undefined,
      );

      const [items, [{ total }]] = await Promise.all([
        db
          .select()
          .from(leadTable)
          .where(sqlWhere)
          .orderBy(desc(leadTable.updated_at), desc(leadTable.id))
          .limit(query.limit)
          .offset(query.offset)
          .then((items) => JSON.parse(JSON.stringify(items))),
        db.select({ total: count() }).from(leadTable).where(sqlWhere),
      ]);

      rep.status(200).send({
        offset: query.offset,
        page: query.page,
        limit: query.limit,
        items,
        total,
      });
    },
  );

  /*
   * Creates a new lead search angle
   */
  app.post("/angles", {
    config: {
      auth: {
        strategies: "jwt",
        permissions: {
          roles: ["admin"],
        },
        opts: {
          jwt: {
            aud: "auth",
          },
        },
      },
    },

    schema: {
      body: createLeadAngleSchema,

      response: {
        200: leadAngleSchema,
        400: badReqErrorSchema,
        429: tooManyRequestsErrorSchema,
      },
    },

    handler: async (req, rep) => {
      const user: UserInfo = (await req.getUser?.())!;
      const body = req.body as CreateLeadAngleBody;

      const [result] = await db
        .insert(leadAngleTable)
        .values({
          ...body,
          user_id: user.id,
        })
        .onConflictDoNothing()
        .returning();

      rep.status(200).send(result);
    },
  });

  /*
   * Creates a new lead search angle
   */
  app.post("/angles/sync", {
    config: {
      auth: {
        strategies: "jwt",
        permissions: {
          roles: ["admin"],
        },
        opts: {
          jwt: {
            aud: "auth",
          },
        },
      },
    },

    schema: {
      response: {
        200: okSchema,
        400: badReqErrorSchema,
        429: tooManyRequestsErrorSchema,
      },
    },

    handler: async (req, rep) => {
      await syncLeadAnglesIntSrv({ params: { user: req.userId || 0 } });

      rep.status(200).send({
        message: "Angles has been synced successfully!",
      });
    },
  });

  /**
   * get leads
   */
  app.get(
    "/angles",
    {
      config: {
        auth: {
          strategies: "jwt",
          permissions: {
            roles: ["admin"],
          },
          opts: {
            jwt: {
              aud: "auth",
            },
          },
        },
      },

      schema: {
        querystring: getLeadAnglesQuerySchema,
        response: {
          200: getLeadAnglesRespSchema,
          400: badReqErrorSchema,
        },
      },
    },

    async (req, rep) => {
      const query = paginationQueryTransform(req.query as GetLeadAnglesQuery);
      const search = query.search ? `%${query.search}` : undefined;
      const sqlWhere = and(
        eq(leadAngleTable.user_id, req.userId!),
        query.score ? gte(leadAngleTable.score, query.score) : undefined,
        search ? ilike(leadAngleTable.name, search) : undefined,
      );

      const [items, [{ total }]] = await Promise.all([
        db
          .select()
          .from(leadAngleTable)
          .where(sqlWhere)
          .orderBy(desc(leadAngleTable.score), desc(leadAngleTable.updated_at))
          .limit(query.limit)
          .offset(query.offset)
          .then((items) => JSON.parse(JSON.stringify(items))),
        db.select({ total: count() }).from(leadAngleTable).where(sqlWhere),
      ]);

      rep.status(200).send({
        offset: query.offset,
        page: query.page,
        limit: query.limit,
        items,
        total,
      });
    },
  );
};
