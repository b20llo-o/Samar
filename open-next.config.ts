import { defineCloudflareConfig } from "@opennextjs/cloudflare";
/** الصفحات ثابتة بعد البناء، فلا حاجة الآن إلى ذاكرة R2 للتجديد التدريجي. */
export default defineCloudflareConfig();
