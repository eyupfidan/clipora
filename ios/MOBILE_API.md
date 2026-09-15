# Clipora Mobile API

Base URL: `https://clipora.eyupfidan.com/api/mobile`

JSON is used unless a note or journal request contains files. File requests use `multipart/form-data` with a JSON `payload` field, repeated `images` fields, and repeated `attachments` fields.

## Authentication

- `POST /auth/register` — `{ "name", "email", "password" }`
- `POST /auth/login` — `{ "email", "password" }`
- `GET /auth/session`
- `DELETE /auth/session`

Login and registration return a 30-day token. All other endpoints require:

```http
Authorization: Bearer <token>
```

The raw token is returned once and only its SHA-256 digest is stored in PostgreSQL.

## Resources

- `GET|POST|PUT /notes`
- `GET|PATCH|DELETE /notes/:id`
- `GET|POST|PUT /labels`
- `PATCH|DELETE /labels/:id`
- `GET|POST /journal`
- `PATCH|DELETE /journal/:id`
- `GET /media/:id?kind=note-image|note-attachment|journal-image|journal-attachment`
- `GET /jobs?page=1&q=`

`GET /notes` accepts `scope=active|archive|trash|label|all`, `q`, and `labelId`. Permanent deletion uses `DELETE /notes/:id?permanent=1`; otherwise deletion is soft.

Media URLs are protected and require the same Bearer token. A thumbnail is requested with `variant=thumbnail`.

## Deployment

Deploy the application and run the included Prisma migration before using the mobile API:

```bash
pnpm prisma migrate deploy
pnpm prisma generate
```
