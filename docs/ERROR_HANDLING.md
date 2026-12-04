# Error Handling

All API errors pass through a centralized Express error middleware (`backend/src/middlewares/errorHandler.js`) using custom `AppError` subclasses (`backend/src/utils/errors.js`).

## Standard Error Response Envelope

```json
{
  "success": false,
  "message": "Human-readable summary",
  "code": "MACHINE_READABLE_CODE",
  "errors": [
    { "field": "dailySlotCapacity", "message": "Must be between 5 and 500" }
  ]
}
```

(`errors` is omitted or `[]` when not a field validation failure.)

## HTTP Status & Error Code Mapping

| Status | Code | When Used |
|---|---|---|
| `400` | `BAD_REQUEST` / `VALIDATION_ERROR` | Malformed JSON, missing/invalid fields |
| `401` | `UNAUTHORIZED` / `INVALID_CREDENTIALS` | Missing/expired/invalid JWT or bad login |
| `403` | `FORBIDDEN` / `DEMO_RESET_DISABLED` | Insufficient role or disabled feature |
| `404` | `NOT_FOUND` / `DEPARTMENT_NOT_FOUND` | Resource missing or belongs to another tenant |
| `409` | `CONFLICT` / `ALREADY_VERIFIED` / `DUPLICATE_MMC_REG` / `DUPLICATE_DEPARTMENT` | State conflict or uniqueness violation |
| `422` | `PLAN_SEAT_LIMIT_REACHED` / `DOWNGRADE_BLOCKED` | Business rule violation |
| `429` | `RATE_LIMITED` | Too many requests |
| `500` | `INTERNAL_ERROR` | Unexpected server/DB error (no stack trace in production) |
