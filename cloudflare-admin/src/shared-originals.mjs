// Fixed launch-library allowlist. Never infer sharing from an account, route prefix or imported flag.
export const ORIGINAL_SLUGS = Object.freeze([
  "adc-sampling-aliasing-and-antialias-filters",
  "ai-predictive-maintenance-sensors-to-decisions",
  "ai-probability-calibration-confidence-reliability",
  "ai-quantization-memory-precision-tradeoffs",
  "avif-smaller-images-without-blind-tradeoffs",
  "buck-converter-duty-cycle-current-ripple",
  "containers-and-kubernetes-different-jobs",
  "content-security-policy-nonces-hashes-report-only",
  "ddr5-on-die-ecc-memory-protection-boundaries",
  "dns-how-domain-names-find-websites",
  "http3-quic-explained",
  "matter-smart-home-standard-explained",
  "nvme-m2-ssd-buying-without-confusion",
  "oauth-pkce-why-authorization-codes-need-proof",
  "op-amp-negative-feedback-virtual-short-limits",
  "passkeys-public-key-sign-in-explained",
  "progressive-web-apps-offline-with-limits",
  "rag-evaluation-retrieval-groundedness-completeness",
  "solar-mppt-operating-point-explained",
  "tls13-what-https-protects",
  "transformer-efficiency-core-and-copper-losses",
  "webgpu-browser-compute-explained",
  "why-retrieval-makes-ai-more-useful",
  "wifi7-multi-link-real-world-benefits",
  "zero-trust-resource-access-explained"
]);
const originalSet=new Set(ORIGINAL_SLUGS);
export const isSharedOriginal=slug=>originalSet.has(slug);
