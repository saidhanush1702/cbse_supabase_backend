curl -X POST https://PROJECT_REF.supabase.co/functions/v1/create-auto-quiz \
  -H "Authorization: Bearer ADMIN_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Science Chapter 1 Test",
    "mode": "test",
    "subject": "Science",
    "chapter_number": "C01",
    "total_questions": 10
  }'
  --grade can be added also

  response - 
  {"quiz_id":"bee1968c-a94f-45c8-88cb-5a00091dcb73","mode":"multiplayer","total_questions":5}