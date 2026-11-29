-- Seals (called "pings" in the schema): a stronger like, like Tinder's super like, that can carry a short note.
-- A ping is a like with ping = true and an optional note (up to 140 characters). Members get 3 a day.
-- The person you ping sees your note in Likes, sealed like a Roman letter, and gets a (discreet) push.

alter table public.likes add column if not exists ping boolean not null default false;
alter table public.likes add column if not exists note text;
alter table public.likes drop constraint if exists likes_note_len;
alter table public.likes add constraint likes_note_len check (note is null or char_length(note) <= 140);

-- 3 pings per 24 hours; a note only travels with a ping; blank notes become none.
create or replace function app.pings_limit()
returns trigger language plpgsql security definer set search_path to ''
as $$
begin
  if not new.ping then
    new.note := null;
    return new;
  end if;
  new.note := nullif(btrim(new.note), '');
  perform pg_advisory_xact_lock(hashtext('ping:' || new.liker::text));
  if (select count(*) from public.likes l
      where l.liker = new.liker and l.ping and l.created_at > now() - interval '24 hours') >= 3 then
    raise exception 'ping_limit' using errcode = 'P0001', hint = 'You have used your 3 pings for today.';
  end if;
  return new;
end $$;

drop trigger if exists likes_ping_limit on public.likes;
create trigger likes_ping_limit before insert on public.likes for each row execute function app.pings_limit();

-- The existing like push (trigger likes_push) also announces Seals, so nobody gets two pushes. It stays discreet on
-- the lock screen: no name, no note. A like that makes a match is still announced by the match itself.
create or replace function app.notify_like()
returns trigger language plpgsql security definer set search_path to ''
as $$
begin
  if exists (select 1 from public.likes where liker = new.likee and likee = new.liker) then
    return new;
  end if;
  if new.ping then
    perform app.push(new.likee, 'likes', 'Someone sent you a Seal', 'A sealed note is waiting in Likes.', jsonb_build_object('route', 'likes'));
  else
    perform app.push(new.likee, 'likes', 'Someone likes you', 'Open Tonight to see who.', '{}'::jsonb);
  end if;
  return new;
end $$;

drop trigger if exists likes_ping_push on public.likes;
drop function if exists app.notify_ping();

-- Pings sent to me that haven't become a match yet, with their notes. Skips anyone either of us blocked.
create or replace function public.my_pings()
returns table (liker uuid, note text, created_at timestamptz)
language sql stable security definer set search_path to ''
as $$
  select l.liker, l.note, l.created_at
  from public.likes l
  where l.likee = (select auth.uid()) and l.ping
    and not exists (select 1 from public.matches m where m.user_a = least(l.liker, l.likee) and m.user_b = greatest(l.liker, l.likee))
    and not exists (select 1 from public.blocks b where (b.blocker = l.liker and b.blocked = l.likee) or (b.blocker = l.likee and b.blocked = l.liker))
  order by l.created_at desc
$$;

-- How many pings I have left today (0–3).
create or replace function public.pings_left()
returns integer
language sql stable security definer set search_path to ''
as $$
  select greatest(0, 3 - (select count(*)::integer from public.likes l
    where l.liker = (select auth.uid()) and l.ping and l.created_at > now() - interval '24 hours'))
$$;

revoke all on function public.my_pings() from public, anon;
revoke all on function public.pings_left() from public, anon;
grant execute on function public.my_pings() to authenticated;
grant execute on function public.pings_left() to authenticated;
