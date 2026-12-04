create table public.linked_connections(
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null,
  provider text not null check(provider in ('github','orcid')),
  account_label text not null,
  external_account_id text,
  created_at timestamptz not null default now(),
  unique(student_id,provider)
);
grant select,insert,delete on public.linked_connections to authenticated;
grant all on public.linked_connections to service_role;
alter table public.linked_connections enable row level security;
create policy "Own linked connections" on public.linked_connections for select to authenticated using(student_id=(select auth.uid()) or (select public.has_role((select auth.uid()),'reviewer')));
create policy "Connect own accounts" on public.linked_connections for insert to authenticated with check(student_id=(select auth.uid()) and (select public.has_role((select auth.uid()),'student')));
create policy "Disconnect own accounts" on public.linked_connections for delete to authenticated using(student_id=(select auth.uid()));
create index linked_connections_student on public.linked_connections(student_id);

create table public.linked_work(
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null,
  connection_id uuid references public.linked_connections(id) on delete cascade,
  type text not null check(type in ('repo','paper','thesis','link')),
  external_id text not null,
  title text not null,
  description text not null default '',
  url text not null default '',
  metadata jsonb not null default '{}'::jsonb,
  visible boolean not null default false,
  review_status text not null default 'none' check(review_status in ('none','requested','reviewed')),
  reviewer_id uuid,
  created_at timestamptz not null default now(),
  unique(student_id,type,external_id)
);
grant select,insert,update,delete on public.linked_work to authenticated;
grant all on public.linked_work to service_role;
alter table public.linked_work enable row level security;
create policy "Linked work access" on public.linked_work for select to authenticated using(student_id=(select auth.uid()) or (select public.has_role((select auth.uid()),'reviewer')) or (visible and ((select public.has_role((select auth.uid()),'company')) or (select public.has_role((select auth.uid()),'admin')))));
create policy "Add own linked work" on public.linked_work for insert to authenticated with check(student_id=(select auth.uid()) and not visible and review_status='none' and reviewer_id is null and (select public.has_role((select auth.uid()),'student')));
create policy "Edit own linked work" on public.linked_work for update to authenticated using(student_id=(select auth.uid())) with check(student_id=(select auth.uid()));
create policy "Remove own linked work" on public.linked_work for delete to authenticated using(student_id=(select auth.uid()));
create index linked_work_student on public.linked_work(student_id,created_at desc);
create index linked_work_connection on public.linked_work(connection_id);
create index linked_work_shared on public.linked_work(visible,student_id);
create index linked_work_review on public.linked_work(review_status,created_at);

create table public.work_skill_suggestions(
  id uuid primary key default gen_random_uuid(),
  work_id uuid not null references public.linked_work(id) on delete cascade,
  student_id uuid not null,
  skill_id text not null references public.skills(id),
  level text not null check(level in ('beginner','intermediate','advanced')),
  evidence text not null,
  confidence text not null check(confidence in ('low','medium','high')),
  status text not null default 'suggested' check(status in ('suggested','confirmed','reviewed')),
  reviewer_id uuid,
  created_at timestamptz not null default now(),
  unique(work_id,skill_id)
);
grant select,insert,update,delete on public.work_skill_suggestions to authenticated;
grant all on public.work_skill_suggestions to service_role;
alter table public.work_skill_suggestions enable row level security;
create policy "Work skill access" on public.work_skill_suggestions for select to authenticated using(student_id=(select auth.uid()) or (select public.has_role((select auth.uid()),'reviewer')) or (status in ('confirmed','reviewed') and exists(select 1 from public.linked_work w where w.id=work_id and w.visible and ((select public.has_role((select auth.uid()),'company')) or (select public.has_role((select auth.uid()),'admin'))))));
create policy "Receive own work suggestions" on public.work_skill_suggestions for insert to authenticated with check(student_id=(select auth.uid()) and status='suggested' and reviewer_id is null and exists(select 1 from public.linked_work w where w.id=work_id and w.student_id=(select auth.uid())));
create policy "Confirm own work suggestions" on public.work_skill_suggestions for update to authenticated using(student_id=(select auth.uid()) and status in ('suggested','confirmed')) with check(student_id=(select auth.uid()) and status='confirmed' and reviewer_id is null);
create policy "Remove own work suggestions" on public.work_skill_suggestions for delete to authenticated using(student_id=(select auth.uid()) and status in ('suggested','confirmed'));
create index work_suggestions_student on public.work_skill_suggestions(student_id,created_at desc);
create index work_suggestions_work on public.work_skill_suggestions(work_id);
create index work_suggestions_skill on public.work_skill_suggestions(skill_id);

create or replace function public.protect_linked_work_review() returns trigger language plpgsql security invoker set search_path=public as $$begin
  if auth.uid()=old.student_id and (new.review_status,new.reviewer_id) is distinct from (old.review_status,old.reviewer_id) then
    raise exception 'Use the review request workflow';
  end if;
  return new;
end$$;
create trigger protect_linked_work_review before update on public.linked_work for each row execute function public.protect_linked_work_review();

create or replace function public.protect_work_skill_review() returns trigger language plpgsql security invoker set search_path=public as $$begin
  if auth.uid()=old.student_id then
    if old.status='reviewed' or new.status<>'confirmed' or new.reviewer_id is not null or new.work_id<>old.work_id or new.student_id<>old.student_id or new.skill_id<>old.skill_id then
      raise exception 'Only suggested skills can be confirmed';
    end if;
  elsif public.has_role(auth.uid(),'reviewer') then
    if old.status<>'confirmed' or new.status<>'reviewed' or new.reviewer_id<>auth.uid() then
      raise exception 'Invalid reviewer upgrade';
    end if;
  end if;
  return new;
end$$;
create trigger protect_work_skill_review before update on public.work_skill_suggestions for each row execute function public.protect_work_skill_review();

create or replace function public.request_work_review(_work_id uuid) returns void language plpgsql security definer set search_path=public as $$declare w public.linked_work;begin
  select * into w from public.linked_work where id=_work_id and student_id=auth.uid() for update;
  if w.id is null then raise exception 'Linked work not found';end if;
  if w.review_status<>'none' then raise exception 'Review already requested or completed';end if;
  if not exists(select 1 from public.work_skill_suggestions where work_id=w.id and status='confirmed') then raise exception 'Confirm at least one skill before requesting review';end if;
  update public.linked_work set review_status='requested' where id=w.id;
  insert into public.audit_events(actor_id,entity_id,action,original,edited) values(auth.uid(),w.id,'Linked work review requested',null,jsonb_build_object('title',w.title));
end$$;
revoke execute on function public.request_work_review(uuid) from public,anon;
grant execute on function public.request_work_review(uuid) to authenticated,service_role;

create or replace function public.review_linked_work(_work_id uuid) returns void language plpgsql security definer set search_path=public as $$declare w public.linked_work;begin
  if not public.has_role(auth.uid(),'reviewer') then raise exception 'Reviewer required';end if;
  select * into w from public.linked_work where id=_work_id for update;
  if w.id is null or w.review_status<>'requested' then raise exception 'Linked work is not awaiting review';end if;
  if not exists(select 1 from public.work_skill_suggestions where work_id=w.id and status='confirmed') then raise exception 'No confirmed skills to review';end if;
  update public.work_skill_suggestions set status='reviewed',reviewer_id=auth.uid() where work_id=w.id and status='confirmed';
  update public.linked_work set review_status='reviewed',reviewer_id=auth.uid() where id=w.id;
  insert into public.audit_events(actor_id,entity_id,action,original,edited) values(auth.uid(),w.id,'Linked work reviewed',jsonb_build_object('status','Linked'),jsonb_build_object('status','Reviewed','title',w.title));
end$$;
revoke execute on function public.review_linked_work(uuid) from public,anon;
grant execute on function public.review_linked_work(uuid) to authenticated,service_role;

create policy "Thesis upload" on storage.objects for insert to authenticated with check(bucket_id='linked-work' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy "Thesis private read" on storage.objects for select to authenticated using(bucket_id='linked-work' and ((storage.foldername(name))[1]=(select auth.uid())::text or (select public.has_role((select auth.uid()),'reviewer'))));
create policy "Thesis owner update" on storage.objects for update to authenticated using(bucket_id='linked-work' and (storage.foldername(name))[1]=(select auth.uid())::text) with check(bucket_id='linked-work' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy "Thesis owner delete" on storage.objects for delete to authenticated using(bucket_id='linked-work' and (storage.foldername(name))[1]=(select auth.uid())::text);