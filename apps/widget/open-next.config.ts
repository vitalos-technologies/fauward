import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

// Pages made while building are published as files; nothing is stored at run time.
export default defineCloudflareConfig({ incrementalCache: staticAssetsIncrementalCache });
