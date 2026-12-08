# Performance comparison
Baseline 178f89f: three 390px Chromium contexts on the public homepage, each with one reload. Fresh TTFB: 4.63, 3.90 and 5.69 s. Warm TTFB: 53, 43 and 30 ms. Fresh load: 5.00, 4.11 and 5.92 s. Warm load: 158, 130 and 94 ms. Six HTTP 200s. Single Lighthouse lab baseline: performance 88, accessibility 96, LCP 0.99 s, CLS 0, TBT 187 ms.

The candidate starts the CMC capability probe concurrently with independent Base/Solana health checks, preserving key-before-RWA ordering and redacting provider failures. This removes a sequential dependency without changing price freshness. Lab figures are not field INP or server cold-start guarantees.

Final release 7e9e5fb, same sampling method: fresh TTFB 6.79, 6.79 and 6.71 s; warm TTFB 47, 46 and 40 ms. Fresh full-load duration 7.14, 7.28 and 6.95 s; warm duration 107, 110 and 109 ms. All six HTTP 200. **The sample did not show an improvement in fresh navigation.** The hosted app and QA network path are not independently timed in this browser measurement. Do not attribute the difference to the narrow wallet-state fix from these samples.

Final Lighthouse: performance 82, accessibility 96, LCP 0.98 s, CLS 0.00, TBT 377 ms. The performance score target of 90 was not met in the final lab run. Accessibility, LCP and CLS lab targets were met. TBT is not INP; no field INP was available.
