# Security Policy

## Supported Versions

DevPulse is under active development on the latest `main` branch. Security fixes are applied there and are not backported to older commits, forks, or classroom snapshots.

| Version | Supported |
| :--- | :---: |
| Latest `main` | Yes |
| Older commits / forks | No |

## Reporting a Vulnerability

Please do **not** open a public issue for a security problem.

Report privately through either channel:

- **Email:** [ishan.vaidya01@gmail.com](mailto:ishan.vaidya01@gmail.com)
- **GitHub Security Advisories:** use **Security → Report a vulnerability** on the repository, if enabled.

Please include:

- the affected route, component, or dependency;
- a description of the impact and who is affected;
- reproduction steps or a minimal proof of concept;
- the commit or version tested;
- any suggested remediation.

Remove credentials, tokens, and personal data from screenshots and logs.

## Response Expectations

This is a best-effort project maintained alongside coursework. Expect an acknowledgement within about 3 business days and a status update within 7 business days. Remediation time depends on severity and maintainer availability. Please allow reasonable time for a fix before public disclosure.

## Scope

In scope:

- the Next.js application in `frontend/`, including App Router pages, client components, and API routes under `src/app/api/`;
- quiz submission, scoring, and progress handling;
- Zod contract validation and the mock/live API adapter;
- the interactive Git visualizer and other client-side simulations;
- dependency vulnerabilities that affect the application;
- accidental exposure of secrets or personal data in the repository.

Out of scope:

- third-party sites linked from the curriculum or certifications directory;
- issues that require a compromised device, browser extension, or hosting account;
- content accuracy or pedagogical disputes (open a normal issue instead);
- the lack of production authentication while the project is explicitly running as a local mock application.

## Known Security Considerations

- **Mock application, not a production LMS.** Data currently comes from `src/lib/data/mock-data.ts`; there is no database, real account system, or server-side session store.
- **Browser-local progress.** The mock adapter persists the profile and quiz results in `localStorage`, where a user can read or alter them. Do not store sensitive information or treat progress as tamper-proof.
- **Demo sign-in.** The login and signup screens are interface demonstrations until a real identity provider is connected. Do not reuse a real password.
- **Server-scored quiz design.** The API route at `src/app/api/quiz/submit/route.ts` validates submissions with Zod and delegates to the API client. Preserve the separation between answer keys and browser bundles when adding live data.
- **Public environment variables.** Any `NEXT_PUBLIC_*` value is shipped to the browser and must never contain a secret.
- **No secrets in the repository.** `.env.local` and related local files are gitignored. If a credential is committed, revoke it at the provider; removing it in a later commit does not remove it from Git history.

## Safe Harbor

Good-faith research that respects privacy, avoids destructive or high-volume testing, and follows this policy will not be pursued or reported. Do not access, modify, or exfiltrate data that does not belong to you.
