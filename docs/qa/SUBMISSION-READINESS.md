# Submission readiness

**Verdict: NO-GO for a blanket production sign-off or claims of transaction readiness.** The hackathon read-only demo has a narrower gate: verify the privacy patch is deployed, verify public NVDAc market data and stress test, and capture the live CMC evidence before submission. A green source build alone does not meet that gate.

- Recommended judge path: **Discover → NVDAc → Market Lens → Stress this position**. Explain why the exact CMC token quote, CMC aggregate, and Aave oracle differ. Aave computation and hypothetical exposure are different from a real user's liquidation.
- Show actual CMC response evidence with endpoint, exact contract, timestamp, and auth headers removed; don't use an access-only probe as proof of a feature. Keep the proof video available if the hackathon plan changes at the deadline.
- Do not claim native-asset passports, live signing, hosted fork execution, automated rescue, or delivery of push/email alerts. Use the existing fork recording only when explicitly labeled as a fork.
- Verify public demo, repository, named CMC endpoints, code and sanitized API responses, submission video and required social entry before the stated December 10, 05:29 IST cutoff. This QA sprint does not submit the project or publish an X post.

## Final scoped verdict

**GO for the signed-out, read-only hackathon judge demo. NO-GO for unrestricted production/security or transaction readiness.** Production revision, public judge journey, privacy smoke and live CMC provenance passed. Keep the public pitch to what was verified, preserve the sanitized evidence and demo recording, and complete the separate competition submission steps. No submission or social post was made.
