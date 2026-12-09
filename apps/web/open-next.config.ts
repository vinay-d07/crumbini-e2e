import { defineCloudflareConfig } from '@opennextjs/cloudflare'

// Every page renders per request and the data is never cached, so no cache layer is configured.
export default defineCloudflareConfig()
