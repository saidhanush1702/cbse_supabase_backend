curl -X POST https://PROJECT_REF.supabase.co/functions/v1/submit-answer \
  -H "Authorization: Bearer STUDENT_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "attempt_id": "ATTEMPT_ID",
    "question_id": "QUESTION_ID",
    "answer": "Wheat"
  }'

  {
  "correct": true,
  "marks": 1
}