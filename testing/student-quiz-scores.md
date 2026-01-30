curl -X GET https://PROJECT_REF.supabase.co/functions/v1/student-quiz-scores \
  -H "Authorization: Bearer STUDENT_ACCESS_TOKEN"

response : 
{
  "total_quizzes": 3,
  "quizzes": [
    {
      "quiz_id": "uuid-1",
      "title": "Microbiology Test 1",
      "subject": "Microbiology",
      "total_questions": 50,
      "score": 5,
      "max_score": 50,
      "accuracy": 10,
      "completed_at": "2026-01-29T10:12:00Z"
    },
    {
      "quiz_id": "uuid-2",
      "title": "Science Revision",
      "subject": "Science",
      "total_questions": 40,
      "score": 4,
      "max_score": 40,
      "accuracy": 10,
      "completed_at": "2026-01-28T09:00:00Z"
    }
  ]
}
