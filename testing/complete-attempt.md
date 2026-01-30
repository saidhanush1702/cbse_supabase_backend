curl -X POST https://PROJECT_REF.supabase.co/functions/v1/complete-attempt \
  -H "Authorization: Bearer STUDENT_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "attempt_id": "ATTEMPT_ID"
  }'

  response:
  {
  "score": 7
}