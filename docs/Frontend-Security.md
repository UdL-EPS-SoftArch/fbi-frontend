# Frontend security notes (FE-SEC-01)

The backend enforces every permission. These notes cover what the browser receives and keeps.

## Data sent to the browser

- Map HAL resources to view models in `src/lib/mappers/*` before passing them to a `"use client"`
  component. Copy fields by name; never spread or pass a whole HAL resource.
- While a test is being taken, nothing sent to the browser may say which options are correct.
  `tests/e2e/data_exposure.feature` checks every response of the take page.

## The credentials cookie (accepted risk)

The backend uses HTTP Basic authentication, so the client keeps the `Authorization` header in the
`MYAPP_AUTH` cookie. Client components have to read it to call the API, so it **cannot be `httpOnly`**.

**Risk:** any script running on the page (for example through a cross-site scripting bug or a
compromised dependency) can read it. The value is only base64: it reveals the username and password,
not a revocable session token.

**What limits it:**

- `Secure`: never sent over plain HTTP (browsers treat `localhost` as secure).
- `SameSite=Strict`: not sent on requests started by other sites.
- Logout, and a rejected (`401`) credential, remove the cookie and any `localStorage` copy
  (`src/lib/credentials.ts`).
- No `dangerouslySetInnerHTML` with user content.

**To remove the risk** the backend would have to issue a session or token in an `httpOnly` cookie.
