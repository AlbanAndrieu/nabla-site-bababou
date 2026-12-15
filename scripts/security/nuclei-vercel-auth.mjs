import { writeFileSync } from "node:fs";

const token = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
const output = process.argv[2];

if (
  !output ||
  !token ||
  token !== token.trim() ||
  /[^\x21-\x7e]/.test(token)
) {
  console.error("NUCLEI_AUTOMATION_SECRET_INVALID: scan NOT_RUN");
  process.exit(1);
}

try {
  // Nuclei authx v3.11.1: exact domain, static Header strategy.
  writeFileSync(
    output,
    JSON.stringify({
      static: [
        {
          type: "Header",
          domains: ["www.bababou.com"],
          headers: [{ key: "x-vercel-protection-bypass", value: token }],
        },
      ],
    }),
    { flag: "wx", mode: 0o600 },
  );
} catch {
  console.error("NUCLEI_AUTOMATION_CONFIG_FAILED: scan NOT_RUN");
  process.exit(1);
}
