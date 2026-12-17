# Voice calls and call recordings

Voice calls are available from every conversation in the message centre. A
client can call the provider and a provider can call the client; the call is
peer-to-peer WebRTC audio, signalled over a dedicated Socket.IO namespace.

## How it works

| Piece | Detail |
| --- | --- |
| Signalling | Socket.IO namespace `/calls` (`server/src/sockets/voiceCall.js`), authenticated with the same JWT as the rest of the app. |
| Media | Browser-to-browser WebRTC (`RTCPeerConnection`). The server never sees the live audio. |
| ICE | `GET /api/chat/calls/ice` returns public STUN servers and short-lived TURN REST credentials derived per signed-in user. |
| Call history | `calls` table, one row per call (`ringing → active → ended / declined / missed / cancelled / failed`). A system message of type `call` is appended to the conversation when the call ends. |
| Recording | Off by default and never started implicitly. Recording only starts while the call is active when **both** participants have explicitly allowed it for that call, and the call payload reports `recordingAllowed: true`. Each participant mixes the microphone and remote track locally with the Web Audio API and uploads the result after the call ends. Files live under `chat-calls/<chatId>/<callId>/` in S3 and metadata in `call_recordings`. |
| Access | The two call participants and any `admin` / `super_admin` can request a short-lived download URL. Admins use **Dashboard → Calls** (`/dashboard/calls`). |

## Consent and recording policy (interim)

- **No automatic recording.** `createCall` no longer records a caller consent
  timestamp and `acceptCall` no longer treats accepting a call as recording
  consent. Recording is disabled by default.
- **Explicit, versioned consent per participant.** `calls.consent` stores entries
  shaped `{ recording: boolean, version: "v2", at: ISO-8601 }` (the current
  version is `CALL_RECORDING_CONSENT_VERSION`). Legacy string/boolean timestamp
  values are treated as *no* recording consent.
- **Both sides must opt in.** Recording is allowed only when every participant
  has an explicit `recording: true` entry under the current consent version.
  Each participant can change their choice while the call is ringing or active
  via `POST /api/chat/calls/:callId/recording-consent` with `{ "recording": true|false }`.
  The serialized call exposes `recordingAllowed` and normalized per-participant
  consent state, and consent changes are broadcast to participants on the
  `/calls` socket namespace when available.
- **The UI shows the choice and an honest indicator.** Both participants see an
  optional recording switch (default off) with copy explaining that recording
  requires both participants' explicit consent, is stored privately, and can be
  declined with no effect on the call. The red Recording indicator appears only
  while `MediaRecorder` is actually running. If either side declines or withdraws
  consent, the client stops/discards the local recording and does not upload.
- **Server-side enforcement.** `POST /api/chat/calls/:callId/recordings` is
  rejected with `403` unless the call has ended, recording is enabled, and every
  participant has explicit current-version recording consent. Error responses do
  not include participant data.
- **Disabling recording entirely.** Set `CALL_RECORDING_ENABLED=false` to reject
  consent updates and uploads and keep `recordingAllowed` false. The default only
  allows opt-in recording; it does not enable recording automatically.

Recording a private conversation without the participants' knowledge is unlawful
in Germany (§ 201 StGB). Do not weaken these checks or restore implicit consent
while the DPIA and legal review are pending.

## Retention (pending DPIA / legal counsel)

Voice-call recordings are personal data. A final retention period, legal-hold
process and deletion schedule are still pending DPIA and qualified counsel
sign-off; indefinite storage is **not** the intended final state. Until that
decision is recorded, keep the existing manual deletion path available and do
not add longer retention or broader admin access. Deleting a call row cascades
its `call_recordings` rows; remove the S3 objects (and noncurrent versions) with
the same lifecycle rule you use for other user media, and honour deletion
requests through the normal account-deletion flow once that flow covers
recordings.

## Environment

```bash
# Comma-separated list of STUN servers.
CALL_STUN_URLS=stun:stun.l.google.com:19302,stun:stun.cloudflare.com:3478

# Optional TURN server. Required when both sides sit behind symmetric NATs.
# The username/credential returned to clients are generated per request from
# the shared secret below; static TURN_USERNAME credentials are not sent.
CALL_TURN_URLS=turn:turn.example.com:3478?transport=udp
# Existing deployment secret name; set it to coturn's static-auth-secret.
CALL_TURN_CREDENTIAL=...
# Optional explicit override for the HMAC shared secret (takes precedence).
# CALL_TURN_SHARED_SECRET=...
# Optional credential lifetime in seconds (minimum 60, default 3600).
CALL_TURN_TTL_SECONDS=3600

# How long the callee has to answer, in milliseconds.
CALL_RING_TIMEOUT_MS=45000

# Set to false to disable voice-call recording consent and uploads entirely.
CALL_RECORDING_ENABLED=true
```

The variables are read by `server/src/configs/serverConfig.js` and passed to the
app container by `docker-compose.staging.yml`. `deploy.yml` preserves unknown
keys in the server `.env`, so they survive deployments once added there.

### TURN server

STUN is enough for most home networks. For mobile networks and corporate
firewalls, run a TURN server (coturn is the common choice) and set
`CALL_TURN_*`. coturn needs a public IP, a shared secret, and the relay UDP
port range open in the Hetzner firewall.

Configure coturn with time-limited REST credentials:

```conf
use-auth-secret
static-auth-secret=<same value as CALL_TURN_CREDENTIAL / CALL_TURN_SHARED_SECRET>
realm=germany-assist.com
```

`GET /api/chat/calls/ice` returns `username` and `credential` values generated
for the authenticated user: the username starts with the unix expiry timestamp
and the credential is `base64(HMAC-SHA1(sharedSecret, username))`, valid until
that expiry. The shared secret stays only in the server environment — it is
never returned to clients or baked into the client bundle. `CALL_TURN_USERNAME`
is ignored by the current implementation and only kept for old env files.

Rotate the TURN shared secret by updating `static-auth-secret` on coturn and the
matching app secret (`CALL_TURN_CREDENTIAL`, or `CALL_TURN_SHARED_SECRET` if
configured) together, then redeploy. Credentials issued before the rotation
remain valid only until their short expiry. No client rebuild is needed; only
server environment changes are involved.

## Endpoints

| Method | Path | Who |
| --- | --- | --- |
| GET | `/api/chat/calls/ice` | Signed-in client/provider users (rate-limited) |
| GET | `/api/chat/conversations/:id/calls` | Conversation participants |
| GET | `/api/chat/calls/:callId` | Participants or admins |
| POST | `/api/chat/calls/:callId/recording-consent` | Participants (body `{ "recording": true \| false }`, while ringing/active) |
| GET | `/api/chat/calls/:callId/recordings` | Participants |
| POST | `/api/chat/calls/:callId/recordings` | Participants (multipart `recording`, `durationMs`) |
| GET | `/api/chat/recordings/:recordingId/url` | Participants or admins |
| GET | `/api/chat/admin/calls` | `admin`, `super_admin` |

The admin list accepts `search`, `status`, `hasRecording`, `chatId`, `from`,
`to`, `limit` and `offset`.

## Storage and retention

- One recording per participant per call. Re-uploading replaces the previous
  file for that participant and deletes the old S3 object.
- Recordings are capped at 200 MB per file and stored as `audio/webm` (Chrome,
  Firefox, Edge) or `audio/m4a` (Safari).
- Retention is pending the DPIA/counsel decision recorded in the section above;
  do not describe indefinite retention as intended.
- Deleting a call row cascades its `call_recordings` rows; remove the S3 objects
  with the same lifecycle rule you use for other user media.
- Recordings are personal data. Include them in the privacy notice retention
  section once counsel sets the period, and honour deletion requests through
  the normal account-deletion flow when it covers recordings.
