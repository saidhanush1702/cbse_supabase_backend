curl -X GET https://PROJECT_REF.supabase.co/functions/v1/student-analysis \
  -H "Authorization: Bearer STUDENT_ACCESS_TOKEN"

response
{
  "overall": {
    "total_quizzes": 4,
    "total_questions": 40,
    "attempted_questions": 34,
    "skipped_questions": 6,
    "correct_answers": 26,
    "wrong_answers": 8,
    "accuracy": 65
  },
  "subjects": [
    {
      "subject": "Microbiology",
      "total_questions": 20,
      "attempted_questions": 18,
      "skipped_questions": 2,
      "correct_answers": 15,
      "wrong_answers": 3,
      "accuracy": 75
    }
  ]
}
