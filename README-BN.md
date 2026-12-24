# BRAINBOX Online Coaching Management

এক শাখার কোচিং সেন্টারের জন্য React + Supabase ভিত্তিক ওয়েব অ্যাপের starter project।

## বর্তমানে অন্তর্ভুক্ত
- Supabase email/password login
- Admin ও Student role
- Admin dashboard: শিক্ষার্থী, ব্যাচ, পরীক্ষা/ফলাফল, ফি আদায়ের রেকর্ড
- Student portal: নিজের প্রকাশিত ফলাফলই দেখতে পারে
- Supabase Row Level Security (RLS) policies
- CSV student export
- মোবাইল-উপযোগী responsive layout

## প্রয়োজন
- Node.js 20+
- Supabase account/project
- Vercel account (deployment-এর জন্য)

## লোকালি চালানো
1. এই ZIP extract করুন।
2. Supabase-এ নতুন project তৈরি করুন।
3. Supabase SQL Editor-এ `supabase/schema.sql`-এর সম্পূর্ণ SQL চালান।
4. Project Settings / API থেকে Project URL এবং publishable (বা legacy anon) key নিন।
5. `.env.example` কপি করে `.env` নামে ফাইল তৈরি করুন এবং মান বসান:
   ```
   VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_PUBLISHABLE_OR_ANON_KEY
   ```
6. Terminal-এ:
   ```
   npm install
   npm run dev
   ```
7. Browser-এ Vite দেখানো local URL খুলুন।

## প্রথম Admin তৈরি
1. Supabase Dashboard > Authentication > Users থেকে আপনার নিজের email/password account তৈরি করুন (অথবা অ্যাপের Auth sign-up চালু করে তৈরি করুন; এই starter-এ public signup UI নেই)।
2. ওই user-এর UUID কপি করুন।
3. SQL Editor-এ চালান:
   ```
   update public.profiles
   set role='admin', full_name='BRAINBOX Admin'
   where id='YOUR-AUTH-USER-UUID';
   ```
4. অ্যাপের login-এ সেই email/password ব্যবহার করুন।

## শিক্ষার্থী লগইন তৈরি ও লিংক
1. Admin শিক্ষার্থী রেকর্ড তৈরি করবেন; Student ID অনন্য হতে হবে।
2. Supabase Dashboard > Authentication > Users থেকে ওই শিক্ষার্থীর জন্য আলাদা email/password user তৈরি করুন।
3. Authentication user UUID এবং students টেবিলের ওই শিক্ষার্থীর row UUID সংগ্রহ করুন।
4. SQL Editor-এ:
   ```
   update public.profiles
   set role='student', student_id='STUDENT-ROW-UUID', full_name='শিক্ষার্থীর নাম'
   where id='STUDENT-AUTH-USER-UUID';
   ```
5. শিক্ষার্থী তার email/password দিয়ে লগইন করবে। সে শুধু নিজের published results দেখতে পারবে।

## Cloudflare Pages-এ প্রকাশ (প্রস্তাবিত ফ্রি স্ট্যাটিক হোস্টিং)
1. Project GitHub repository-তে push করুন।
2. Cloudflare Dashboard > Workers & Pages > Create > Pages > Connect to Git নির্বাচন করুন।
3. Build command দিন `npm run build`; Build output directory দিন `dist`।
4. Environment Variables-এ `VITE_SUPABASE_URL` এবং `VITE_SUPABASE_ANON_KEY` যোগ করুন।
5. Deploy চাপুন। Cloudflare একটি `*.pages.dev` URL দেবে।
6. Supabase Authentication > URL Configuration-এ Pages URL-কে Site URL ও Redirect URL হিসেবে যোগ করুন।

Vercel Hobby-র শর্ত personal/non-commercial ব্যবহারের জন্য; কোচিং সেন্টারের বাণিজ্যিক ব্যবহারের ক্ষেত্রে সেই ফ্রি প্ল্যান ব্যবহার করার আগে তাদের শর্ত যাচাই করুন।

## নিরাপত্তা ও সীমাবদ্ধতা — অবশ্যই পড়ুন
- এটি deploy করার মতো starter code; এখনো production-ready পূর্ণ ERP নয়।
- Admin/Student permission database RLS দিয়ে সীমাবদ্ধ। `service_role` বা secret key কখনো browser code-এ দেবেন না।
- Student Auth account তৈরি/লিংক করার জন্য আপাতত Supabase Dashboard-এর admin কাজ লাগে।
- Attendance UI, শিক্ষক ব্যবস্থাপনা, রুটিন, printable receipt, PDF report, SMS, guardian login, audit log ও automated backup পরবর্তী development-এ যোগ করতে হবে।
- Supabase Free project ১ সপ্তাহ নিষ্ক্রিয় থাকলে pause হতে পারে; 500 MB database ও অন্যান্য quota আছে। নিয়মিত export backup রাখুন।
- Vercel Hobby free plan-এর শর্ত/ব্যবহার সীমা আছে; Vercel-এর বর্তমান নীতিমালা মেনে ব্যবহার করুন। কোচিংয়ের বাণিজ্যিক ব্যবহারের আগে plan eligibility যাচাই করুন।
- বাস্তব শিক্ষার্থীর ব্যক্তিগত তথ্য যোগের আগে security review, backup plan, privacy notice এবং অভিভাবকের সম্মতি/প্রযোজ্য স্থানীয় আইন যাচাই করুন।

## নতুন অনলাইন ভর্তি ও পেমেন্ট
- লগইন ছাড়াই পাবলিক ভর্তি ফরম পূরণ করে আবেদন জমা দেওয়া যায়।
- পেমেন্ট পদ্ধতি: বিকাশ, নগদ অথবা সরাসরি কোচিং সেন্টারে।
- বিকাশ/নগদের ক্ষেত্রে প্রেরকের নম্বর ও Transaction ID জমা দিতে হয়।
- Admin > ভর্তি আবেদন থেকে পেমেন্ট যাচাই এবং ভর্তি অনুমোদন/বাতিল করা যায়।
- Public visitor শুধু আবেদন জমা দিতে পারে; RLS-এর কারণে আবেদন তালিকা বা অন্য শিক্ষার্থীর তথ্য পড়তে পারে না।
- এই সংস্করণে bKash/Nagad gateway সংযুক্ত নয়; ম্যানুয়াল Transaction ID যাচাই করতে হবে। সরাসরি পেমেন্টও Admin হাতে যাচাই করে Payment Verified করবেন।
- ভর্তি অনুমোদন করলে student record তৈরি হয়। শিক্ষার্থীর লগইন অ্যাকাউন্ট এখনো Admin-কে Supabase Authentication থেকে তৈরি ও student profile-এর সঙ্গে link করতে হবে (উপরের নির্দেশনা দেখুন)।

**গুরুত্বপূর্ণ:** পুরোনো ডেটাবেজে schema.sql আবার চালালে নতুন টেবিল তৈরি হবে এবং বিদ্যমান টেবিলগুলো `if not exists`-এর কারণে থাকবে। নতুন admission_applications policy/table যোগ হবে। বাস্তব পেমেন্ট নেওয়ার আগে প্রতিষ্ঠানের নিজস্ব bKash/Nagad নম্বর ও ফি শিক্ষার্থীকে আলাদা করে জানাতে হবে; ফরমে এখনো কোনো merchant নম্বর hard-code করা নেই।
