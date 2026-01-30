curl -X POST https://PROJECT_REF.supabase.co/functions/v1/start-quiz-attempt \
  -H "Authorization: Bearer STUDENT_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "quiz_id": "QUIZ_ID"
  }'

  response 
  {
  "id": "ATTEMPT_ID",
  "quiz_id": "...",
  "user_id": "...",
  "status": "in_progress",
  "total_questions": 10,
  "score": 0
}