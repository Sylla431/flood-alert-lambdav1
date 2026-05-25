# Vercel Push Notification Endpoint

This project now exposes a Vercel API route to send FCM notifications:

- `POST /api/send-notification`

## Request body

```json
{
  "token": "single_fcm_token",
  "title": "Alerte inondation",
  "body": "Restez vigilant dans votre zone",
  "data": {
    "type": "flood_alert",
    "localite": "Sebenikoro"
  }
}
```

Or multi-tokens:

```json
{
  "tokens": ["token1", "token2"],
  "title": "Alerte",
  "body": "Notification groupée"
}
```

## Required env vars (Vercel)

- `FIREBASE_PROJECT_ID`
- `FIREBASE_CLIENT_EMAIL`
- `FIREBASE_PRIVATE_KEY`

## Deploy

```bash
npm install
npx vercel
```

## Test with curl

```bash
curl -X POST "https://flood-alert-lambdav1.vercel.app/api/send-notification" \
  -H "Content-Type: application/json" \
  -d '{
    "token":"<FCM_TOKEN>",
    "title":"Test Vercel Push",
    "body":"Notification envoyée via Vercel"
  }'
```

