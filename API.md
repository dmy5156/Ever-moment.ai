# API and data boundaries

All account mutations use Better Auth cookie sessions and check the configured origin. API clients should run on the same origin. Use JSON unless indicated. Zod contracts live in packages/domain. The browser editor is a reference client.

| Path under /api/v1 | Operations |
|---|---|
| projects | GET lists personal projects. POST accepts a complete schema v1 design and creates revision 1. |
| projects/{id} | GET returns the private draft. PATCH takes revision and action. Save sends action save plus document. Publish sends action publish plus an optional earlier target. Unpublish and remove revoke the live version. A stale write returns 409. |
| access | POST id with action private, unlisted, issue or revoke. Copy an issued token immediately. Only the hash is stored. |
| access/redeem | POST token to establish a guest cookie for one project. Avoid logging tokens, cookies and request bodies. |
| media | POST raw photo bytes with project query parameter. GET by id with optional publication slug checks page visibility and grants. |
| rsvp | POST slug, ceremony, name and count (0–10). Zero means declined. Guests can submit multiple times. |
| guests | GET by project id. The csv query flag requests an entitled file. |
| orders | POST projectId for a server-priced test order. No client payment success signal grants access. |
| webhook | POST provider JSON with x-razorpay-signature. A verified capture grants CSV access. A recognized full refund revokes it. |
| proposals | POST id (fresh UUID), projectId, base (revision), ceremony and tone. Poll GET with id. The approved result is persisted through the normal project save. |
| exports | POST projectId, revision, ceremony and format (png or pdf). GET by returned id gives 202 while pending and attachment bytes on success. |

## Limits and recovery

- A valid design has one main event and at most fourteen other pages. Each card allows forty layers. The project request limit is 250,000 characters. Configure a reverse proxy byte limit before deployment.
- Photos are limited to 5 MB, 16 megapixels and 25 per project. The file service normalizes in memory. Removing a photo from a draft keeps retained versions usable.
- A project accepts up to 30 RSVP submissions per minute. Export jobs are limited to 20 per project per hour. Apply edge throttling before exposing endpoints. Database quotas need concurrency stress tests.
- Mock requests cost one test credit. Each queued job acts as a durable dispatch record. The worker reads the database by id and handles duplicate dispatch through conditional writes. A terminal failure returns the mock credit. Review provider state before retrying anything involving money.
- Logs must exclude guest data, personal event content, secrets and complete private URLs. Restrict database, bucket and Redis credentials to backend processes.
