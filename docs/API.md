# 📡 API Documentation

Complete API reference for the Muminbook backend.

## 📋 Table of Contents

- [Base URL](#base-url)
- [Authentication](#authentication)
- [Error Responses](#error-responses)
- [Rate Limiting](#rate-limiting)
- [Endpoints](#endpoints)
  - [Authentication](#authentication-endpoints)
  - [User](#user-endpoints)
  - [Admin](#admin-endpoints)
  - [Family Tree](#family-tree-endpoints)
  - [Resources](#resources-endpoints)
  - [Suhuf](#suhuf-endpoints)
  - [Windows](#windows-endpoints)
  - [Readings](#readings-endpoints)
  - [Surah](#surah-endpoints)
  - [Juz](#juz-endpoints)

## 🌐 Base URL

```
Development: http://localhost:5000
Production: https://api.yourdomain.com
```

## 🔐 Authentication

Muminbook uses **JWT (JSON Web Tokens)** for authentication with access and refresh tokens.

### Token Types

| Token Type        | Duration   | Purpose            | Storage          |
| ----------------- | ---------- | ------------------ | ---------------- |
| **Access Token**  | 15 minutes | API requests       | HTTP-only cookie |
| **Refresh Token** | 7 days     | Renew access token | HTTP-only cookie |

### Authentication Header

For authenticated requests, the client sends the JWT in an HTTP-only cookie.

```http
Cookie: accessToken=<jwt_token>
```

### CSRF Protection

Send `GET /auth/csrf` with `X-CSRF-Token: fetch` and credentials enabled. Keep the cookie set by the response and send the returned `csrfToken` as the `X-CSRF-Token` header on every write request, including login, refresh, and logout. If the API returns `403` with `InvalidCsrfToken`, fetch a fresh token and retry.

### Protected Routes

Routes requiring authentication are marked with 🔒. Routes requiring admin role are marked with 👑.

## ❌ Error Responses

All error responses follow this format:

```json
{
  "message": "Error description",
  "statusCode": 400,
  "path": "/api/endpoint",
  "timestamp": "2025-12-08T10:30:00.000Z"
}
```

### Common Status Codes

| Code  | Meaning               |
| ----- | --------------------- |
| `200` | Success               |
| `201` | Created               |
| `400` | Bad Request           |
| `401` | Unauthorized          |
| `403` | Forbidden             |
| `404` | Not Found             |
| `409` | Conflict              |
| `422` | Validation Error      |
| `500` | Internal Server Error |

## ⏱️ Rate Limiting

The API allows 600 requests per client IP per minute on each server instance. The `RateLimit` and `RateLimit-Policy` headers report the remaining allowance and policy. Requests above the limit receive `429 Too Many Requests` and a `Retry-After` header.

---

## 📍 Endpoints

### Health Check

#### GET /

Check API health status.

**Response:**

```json
{
  "status": "healthy"
}
```

---

## 🔑 Authentication Endpoints

Base path: `/auth`

### Register User

#### POST /auth/register

Create a new user account.

**Request Body:**

```json
{
  "email": "user@example.com",
  "password": "SecurePass123!",
  "firstName": "John",
  "lastName": "Doe",
  "dateOfBirth": "1990-01-01",
  "gender": "male"
}
```

**Validation:**

- `email`: Valid email format, unique
- `password`: Min 8 characters, 1 uppercase, 1 lowercase, 1 number
- `firstName`: Required, 2-50 characters
- `lastName`: Required, 2-50 characters
- `dateOfBirth`: Valid date, user must be 13+
- `gender`: "male", "female", or "other"

**Response (201):**

```json
{
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "verified": false,
    "createdAt": "2025-12-08T10:30:00.000Z"
  }
}
```

**Cookies Set:**

- `accessToken` (HTTP-only)
- `refreshToken` (HTTP-only)

---

### Login

#### POST /auth/login

Authenticate user and receive tokens.

**Request Body:**

```json
{
  "email": "user@example.com",
  "password": "SecurePass123!"
}
```

**Response (200):**

```json
{
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "email": "user@example.com",
    "firstName": "John",
    "verified": true
  },
  "message": "Login successful"
}
```

---

### Refresh Token

#### POST /auth/refresh

Refresh access token using refresh token.

**Cookies Required:**

- `refreshToken`

**Response (200):**

```json
{
  "message": "Access token refreshed"
}
```

**Cookies Updated:**

- `accessToken` (new token)

---

### Logout

#### POST /auth/refresh/logout

Revoke the current session and clear its cookies. The `/auth/refresh` prefix lets the browser send the refresh cookie even when the access cookie has expired. `POST /auth/logout` also accepts a valid access cookie for older clients.

**Response (200):**

```json
{
  "message": "Logout successful"
}
```

**Cookies Cleared:**

- `accessToken`
- `refreshToken`

---

### Verify Email

#### POST /auth/email/verify

Verify an email address after the user confirms on the verification page. Send the 64-character hexadecimal token from the email link in `verificationCode`.

**Response (200):**

```json
{
  "message": "Email verified"
}
```

---

### Resend Verification Email

#### POST /auth/email/reverify

Resend email verification code.

**Request Body:**

```json
{
  "email": "user@example.com"
}
```

**Response (200):**

```json
{
  "message": "Verification email sent"
}
```

---

### Forgot Password

#### POST /auth/password/forgot

Request password reset email.

**Request Body:**

```json
{
  "email": "user@example.com"
}
```

**Response (200):**

```json
{
  "message": "Password reset email sent"
}
```

---

### Reset Password

#### POST /auth/password/reset

Reset the password using the single-use token in the email link. Resetting the password revokes all previous sessions. Request a new link if the token was issued before the switch to random tokens or has already expired or been used.

**Request Body:**

```json
{
  "verificationCode": "64_character_hexadecimal_token_from_email",
  "password": "NewSecurePass123!"
}
```

**Response (200):**

```json
{
  "message": "Password reset successful"
}
```

---

## 👤 User Endpoints

Base path: `/user` 🔒

### Get Current User

#### GET /user

Get authenticated user's profile.

**Response (200):**

```json
{
  "id": "507f1f77bcf86cd799439011",
  "email": "user@example.com",
  "firstName": "John",
  "lastName": "Doe",
  "dateOfBirth": "1990-01-01",
  "gender": "male",
  "verified": true,
  "roles": ["user"],
  "createdAt": "2025-12-08T10:30:00.000Z",
  "updatedAt": "2025-12-08T10:30:00.000Z"
}
```

---

### Apps dashboard preferences

#### PATCH /user/apps-dashboard

Save the authenticated account's Apps dashboard view and sorting preferences. Supply either field or both.

- `view` accepts `large`, `compact`, or `list`.
- `sort` accepts `default`, `name-asc`, or `name-desc`.

The response returns both saved fields with defaults of `large` and `default`. The authenticated `GET /user` response includes previously saved settings under `appsDashboard`.

---

## 👑 Admin Endpoints

Base path: `/admin` 🔒👑

_Admin endpoints require admin role. Documentation to be added._

---

## 🌳 Family Tree Endpoints

Base path: `/family-tree` 🔒

_Family tree visualization and management. Documentation to be added._

---

## 📁 Resources Endpoints

Base path: `/resources` 🔒

_File and resource management. Documentation to be added._

---

## 📜 Suhuf Endpoints

Base path: `/suhuf` 🔒

_Suhuf (pages) management. Documentation to be added._

---

## 🪟 Windows Endpoints

Base path: `/windows` 🔒

_Study windows management. Documentation to be added._

---

## Books endpoints

These routes require authentication. The Library screen uses the catalog and Suhuf uses the book text and Quran division endpoints.

| Method and path              | Response                                                           |
| ---------------------------- | ------------------------------------------------------------------ |
| `GET /books`                 | Book catalog sorted by display order                               |
| `GET /books/:source`         | A page from the requested edition, with cursors for adjacent pages |
| `GET /books/quran-structure` | Ayah counts for the supported Quran divisions                      |
| `GET /books/surahs`          | Surahs in canonical order                                          |
| `GET /books/juz`             | Juz divisions in canonical order                                   |

Saheeh International pages (`GET /books/sahih`) use the published Quran
Foundation translation snapshot. Each ayah has plain translation text and a
`content.footnotes` array with the provider's footnote ID, text, marker, and
offset into the plain text. Offsets are zero-based JavaScript string indices.
The endpoint returns `503` when there is no published translation.

The [Quran content sync workflow](DEPLOYMENT.md#schedule-quran-content-sync)
publishes the Arabic and Saheeh International editions.

For a book page, use `divisionType` and `divisionNumber` to start at a division, or `afterUuid` or `beforeUuid` to request an adjacent page. Supply at most one cursor and use a limit between 1 and 100.

Quran reading and division counts return `503` while a published Quran Foundation edition is unavailable.

`GET /books/quran-recitations` returns the shared catalog of chapter recording
sets, with the provider ID, reciter name, style, qiraat, and beta status.
`GET /books/quran-recitations/:recordingSetId/:surah` returns the CDN URL,
duration when available, and ayah and word timings. An unknown or withdrawn
recording set returns `404`. The Quran content sync workflow refreshes the
catalog when it is due.

---

## 🧪 Testing with cURL

### Register a User

```bash
curl -X POST http://localhost:5000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "Test123!@#",
    "firstName": "Test",
    "lastName": "User",
    "dateOfBirth": "1995-05-15",
    "gender": "male"
  }'
```

### Login

```bash
curl -X POST http://localhost:5000/auth/login \
  -H "Content-Type: application/json" \
  -c cookies.txt \
  -d '{
    "email": "test@example.com",
    "password": "Test123!@#"
  }'
```

### Get User Profile

```bash
curl -X GET http://localhost:5000/user \
  -b cookies.txt
```

## 📚 Additional Resources

- **Postman Collection:** [Coming soon]
- **OpenAPI/Swagger:** [Coming soon]
- **Rate Limiting:** See [Rate Limiting](#rate-limiting)
- **Authentication:** See [Authentication](#authentication)

---

**Note:** This documentation is actively being developed. More endpoints will be documented as they are reviewed.

_Last updated: December 8, 2025_
