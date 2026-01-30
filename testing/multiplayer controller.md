create-multiplayer-lobby

(Teacher / TechAdmin only)

✅ CURL
curl -X POST https://PROJECT_REF.supabase.co/functions/v1/create-multiplayer-lobby \
  -H "Authorization: Bearer TEACHER_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "quiz_id": "MULTIPLAYER_QUIZ_ID"
  }'

✅ Expected Response (200)
{
  "lobby_id": "b7c1c6a3-9b8d-4d92-a4a3-3c8c77e12f1a",
  "lobby_code": "A7K9Q"
}




❌ Student tries to create lobby
curl -X POST https://PROJECT_REF.supabase.co/functions/v1/create-multiplayer-lobby \
  -H "Authorization: Bearer STUDENT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{ "quiz_id": "MULTIPLAYER_QUIZ_ID" }'


Expected

403 Forbidden



2️⃣ join-lobby

(Student joins using lobby_code)

✅ CURL
curl -X POST https://PROJECT_REF.supabase.co/functions/v1/join-lobby \
  -H "Authorization: Bearer STUDENT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "lobby_code": "A7K9Q"
  }'

✅ Expected Response (200)
{
  "lobby_id": "b7c1c6a3-9b8d-4d92-a4a3-3c8c77e12f1a",
  "quiz_id": "MULTIPLAYER_QUIZ_ID"
}

❌ Join after lobby started
{ "lobby_code": "A7K9Q" }


Expected

400 Lobby not available



3️⃣ start-multiplayer-quiz

(Only host starts the quiz)

✅ CURL (Teacher / TechAdmin)
curl -X POST https://PROJECT_REF.supabase.co/functions/v1/start-multiplayer-quiz \
  -H "Authorization: Bearer TEACHER_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "lobby_id": "LOBBY_ID"
  }'

✅ Expected Response (200)
{
  "started_at": "2026-01-29T14:10:23.456Z",
  "total_participants": 5
}


📌 At this point:

multiplayer_lobbies.status = 'started'



quiz_attempts rows created for each participant

All have same started_at (fairness)

❌ Student tries to start quiz
curl -X POST https://PROJECT_REF.supabase.co/functions/v1/start-multiplayer-quiz \
  -H "Authorization: Bearer STUDENT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{ "lobby_id": "LOBBY_ID" }'


Expected

403 Forbidden

4️⃣ end-multiplayer-quiz

(Teacher / TechAdmin ends quiz)

✅ CURL
curl -X POST https://PROJECT_REF.supabase.co/functions/v1/end-multiplayer-quiz \
  -H "Authorization: Bearer TEACHER_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "lobby_id": "LOBBY_ID"
  }'

✅ Expected Response (200)
Quiz ended


📌 Effects:

multiplayer_lobbies.status = 'ended'

ended_at set

Attempts should be completed (or forced complete)

5️⃣ multiplayer-results

(Leaderboard & ranks)

✅ CURL
curl -X POST https://PROJECT_REF.supabase.co/functions/v1/multiplayer-results \
  -H "Authorization: Bearer TEACHER_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "lobby_id": "LOBBY_ID"
  }'

✅ Expected Response (200)
{
  "leaderboard": [
    {
      "user_id": "user-1",
      "score": 42,
      "max_score": 50,
      "rank": 1
    },
    {
      "user_id": "user-2",
      "score": 38,
      "max_score": 50,
      "rank": 2
    },
    {
      "user_id": "user-3",
      "score": 30,
      "max_score": 50,
      "rank": 3
    }
  ]
}