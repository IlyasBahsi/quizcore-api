# QuizCore API

NestJS REST API for trainers to manage classes and quizzes, invite learners, and review quiz attempts.

## Setup

Requirements: Node.js, npm, and MongoDB. Invitation acceptance and attempt grading use MongoDB transactions, so use a replica set (a single-node replica set is fine locally).

```powershell
npm ci
Copy-Item .env.example .env
```

Set `MONGODB_URI` in `.env` to your replica set, for example:

```env
MONGODB_URI=mongodb://localhost:27017/quizcore?replicaSet=rs0
```

`.env.example` also lists `PORT` (defaults to `3000`), `JWT_SECRET`, and `JWT_EXPIRES_IN`. Replace the example JWT secret with a strong secret for local use; never use the placeholder in production.

For a local single-node MongoDB replica set:

```powershell
docker run -d --name quizcore-mongo -p 27017:27017 mongo:8 --replSet rs0 --bind_ip_all
docker exec -it quizcore-mongo mongosh --eval 'rs.initiate({_id:"rs0",members:[{_id:0,host:"localhost:27017"}]})'
```

Start the API:

```powershell
npm run start:dev
```

Swagger UI: <http://localhost:3000/api/docs>

## Main flows

- Register and log in at `POST /auth/register` and `POST /auth/login`.
- New accounts are `LEARNER`. To demo trainer-only actions, promote a registered account in MongoDB:

  ```powershell
  mongosh "mongodb://localhost:27017/quizcore?replicaSet=rs0"
  ```

  ```javascript
  db.users.updateOne(
    { email: 'trainer@example.com' },
    { $set: { role: 'TRAINER' } },
  );
  ```

- Trainers create classes, invite learners by email, and manage quizzes while they are `DRAFT`.
- Learners accept invitations, view `PUBLISHED` quizzes in their classes, and submit one attempt per quiz.
- Trainers grade `EXPLAIN` answers. The final score and percentage appear only after every answer is graded.

## Five-minute cURL demo

Examples use PowerShell and `curl.exe`; replace IDs with values from the preceding response. Register a trainer and a learner (both registrations initially create learners):

```powershell
$base = 'http://localhost:3000'
curl.exe -i -X POST "$base/auth/register" -H "Content-Type: application/json" -d '{"name":"Demo Trainer","email":"trainer@example.com","password":"demo-password-123"}'
curl.exe -i -X POST "$base/auth/register" -H "Content-Type: application/json" -d '{"name":"Demo Learner","email":"learner@example.com","password":"demo-password-123"}'
```

Promote the trainer with the `mongosh` command above, then log both accounts in:

```powershell
$trainerToken = (curl.exe -sS -X POST "$base/auth/login" -H "Content-Type: application/json" -d '{"email":"trainer@example.com","password":"demo-password-123"}' | ConvertFrom-Json).accessToken
$learnerToken = (curl.exe -sS -X POST "$base/auth/login" -H "Content-Type: application/json" -d '{"email":"learner@example.com","password":"demo-password-123"}' | ConvertFrom-Json).accessToken
```

Create a class and invite the learner:

```powershell
curl.exe -i -X POST "$base/classes" -H "Authorization: Bearer $trainerToken" -H "Content-Type: application/json" -d '{"title":"Demo Class","description":"Quick demo"}'
curl.exe -i -X POST "$base/classes/<CLASS_ID>/invitations" -H "Authorization: Bearer $trainerToken" -H "Content-Type: application/json" -d '{"email":"learner@example.com"}'
curl.exe -i "$base/invitations/pending" -H "Authorization: Bearer $learnerToken"
curl.exe -i -X PATCH "$base/invitations/<INVITATION_ID>/accept" -H "Authorization: Bearer $learnerToken"
```

Create and publish a quiz. Copy its `id` and each question's `questionId` from the trainer response:

```powershell
curl.exe -i -X POST "$base/quizzes" -H "Authorization: Bearer $trainerToken" -H "Content-Type: application/json" -d '{"title":"Demo Quiz","classId":"<CLASS_ID>","questions":[{"type":"SINGLE_CHOICE","prompt":"2 + 2?","points":1,"options":["3","4"],"correctOptionIndexes":[1]},{"type":"EXPLAIN","prompt":"Explain your answer.","points":1,"options":[],"correctOptionIndexes":[]}]}'
curl.exe -i -X PATCH "$base/quizzes/<QUIZ_ID>/publish" -H "Authorization: Bearer $trainerToken"
```

The learner can list the class's published quizzes at `GET /classes/<CLASS_ID>/quizzes`. Learner quiz responses include question IDs and options, never `correctOptionIndexes`. Submit an attempt, then grade its explain answer:

```powershell
curl.exe -i -X POST "$base/quizzes/<QUIZ_ID>/attempts" -H "Authorization: Bearer $learnerToken" -H "Content-Type: application/json" -d '{"answers":[{"questionId":"<CHOICE_QUESTION_ID>","selectedIndexes":[1]},{"questionId":"<EXPLAIN_QUESTION_ID>","textAnswer":"Because 2 + 2 equals 4."}]}'
curl.exe -i -X PATCH "$base/attempts/<ATTEMPT_ID>/grade" -H "Authorization: Bearer $trainerToken" -H "Content-Type: application/json" -d '{"grades":[{"questionId":"<EXPLAIN_QUESTION_ID>","awardedPoints":1}]}'
```

## Quick HTTP verification

| Status | Verify |
| --- | --- |
| `400` | Invalid DTO/question shape, out-of-range selected option, or publishing a quiz without a valid question. |
| `401` | Call a protected route without a token or with an invalid/expired token. |
| `403` | Use a learner token on a trainer-only route (for example, `POST /classes`). |
| `404` | Request a missing resource, a resource owned by another trainer, or a quiz/class the learner cannot access. |
| `409` | Register a duplicate email, invite/enroll a learner twice, submit a second attempt, or edit a non-draft quiz. |

Expected successes include `201` for creation/submission, `200` for login and updates, and `204` for deleting a draft quiz.

## Tests

```powershell
npm test
npm run test:e2e
```
