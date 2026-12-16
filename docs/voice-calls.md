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
| Recording | Both participants record locally (microphone + remote track mixed with the Web Audio API) and upload the result when the call ends. Files live under `chat-calls/<chatId>/<callId>/` in S3 and metadata in `call_recordings`. |
| Access | The two call participants and any `admin` / `super_admin` can request a short-lived download URL. Admins use **Dashboard → Calls** (`/dashboard/calls`). |

Recording consent is shown in the call dialog to both sides before the media
connects, and the accepting side records its consent timestamp on the `calls`
row. Do not remove that notice: recording a private conversation without the
participants' knowledge is unlawful in Germany (§ 201 StGB).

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
- Deleting a call row cascades its `call_recordings` rows; remove the S3 objects
  with the same lifecycle rule you use for other user media.
- Recordings are personal data. Include them in the privacy policy retention
  window and honour deletion requests through the normal account-deletion flow.
