curl -i -X POST https://YOUR_PROJECT_REF.supabase.co/functions/v1/admin-create-user \
  -H "Authorization: Bearer ADMIN_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "teacher1@test.com",
    "password": "12345678",
    "role": "teacher"
  }'

response - {json format access token}




for login 
curl -X POST https://YOUR_PROJECT_REF.supabase.co/auth/v1/token?grant_type=password \
  -H "apikey: YOUR_ANON_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "",
    "password": ""
  }'

response -{text - forbidden or success}
