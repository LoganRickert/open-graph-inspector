import Fastify from "fastify";
import cors from "@fastify/cors";
import fastifyStatic from "@fastify/static";
import { existsSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { FetchError, fetchPage } from "./fetch.js";
import { probeImage } from "./imageProbe.js";
import { parseHtml } from "./parse.js";

const PORT = Number(process.env.PORT ?? 8000);
const HOST = process.env.HOST ?? "0.0.0.0";
const STATIC_DIR = process.env.STATIC_DIR
  ? path.resolve(process.env.STATIC_DIR)
  : null;

const inspectBodySchema = z.object({
  url: z.string().min(1),
});

async function buildServer() {
  const app = Fastify({
    logger: true,
  });

  await app.register(cors, {
    origin: true,
  });

  app.get("/api/health", async () => ({ ok: true }));

  app.post("/api/inspect", async (request, reply) => {
    const parsed = inspectBodySchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        error: "Invalid request body",
        detail: "Expected JSON with a non-empty url string",
      });
    }

    const { url } = parsed.data;

    try {
      const page = await fetchPage(url);
      const result = parseHtml(url, page.finalUrl, page.statusCode, page.html);

      const ogImage = result.og.image;
      const twitterImage = result.twitter.image;
      const sameImage =
        ogImage && twitterImage && ogImage === twitterImage ? true : false;

      const [ogProbe, twitterProbe] = await Promise.all([
        ogImage
          ? probeImage(ogImage, result.og["image:width"], result.og["image:height"])
          : Promise.resolve(null),
        twitterImage && !sameImage
          ? probeImage(twitterImage)
          : Promise.resolve(null),
      ]);

      result.images = {
        og: ogProbe,
        twitter: sameImage ? ogProbe : twitterProbe,
      };

      return result;
    } catch (err) {
      if (err instanceof FetchError) {
        return reply.status(err.statusCode).send({
          error: err.message,
        });
      }
      request.log.error(err);
      return reply.status(500).send({
        error: "Internal server error",
      });
    }
  });

  if (STATIC_DIR && existsSync(STATIC_DIR)) {
    await app.register(fastifyStatic, {
      root: STATIC_DIR,
      wildcard: false,
    });

    app.setNotFoundHandler((request, reply) => {
      if (request.method === "GET" && !request.url.startsWith("/api")) {
        return reply.sendFile("index.html");
      }
      return reply.status(404).send({ error: "Not found" });
    });
  }

  return app;
}

const app = await buildServer();

try {
  await app.listen({ port: PORT, host: HOST });
} catch (err) {
  app.log.error(err);
  process.exit(1);
}
