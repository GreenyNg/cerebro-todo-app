-- OPTIONAL: fills a demo account with sample data for the judges.
-- 1) Sign up in the live app with the test email first.
-- 2) Change the email below, then run this in the Supabase SQL Editor.
do $$
declare
  uid uuid;
  l1 uuid;
  l2 uuid;
begin
  select id into uid from auth.users where email = 'verdenehru@gmail.com';
  if uid is null then
    raise exception 'No user with that email. Sign up in the app first.';
  end if;

  insert into public.lists (user_id, name) values (uid, 'Groceries') returning id into l1;
  insert into public.items (list_id, user_id, text, done) values
    (l1, uid, 'Rice', true),
    (l1, uid, 'Tomatoes', false),
    (l1, uid, 'Cooking oil', false);

  insert into public.lists (user_id, name) values (uid, 'Study plan') returning id into l2;
  insert into public.items (list_id, user_id, text, done) values
    (l2, uid, 'Revise logarithms', true),
    (l2, uid, 'Practice past questions', false);
end $$;
