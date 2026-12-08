import { createLogger } from "@logharbor/next";

export const logger = createLogger({
  apiKey: process.env.LOGHARBOR_API_KEY!,
  appName: "testapp",
  environment: process.env.NODE_ENV || "development",
});
