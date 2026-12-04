-- Companies and students only: the company that owns a challenge accepts it and
-- validates submissions. Apply after 0006, through Lovable (see AGENTS.md).

-- Owners may accept or reject their own draft.
drop policy if exists "Review challenges" on public.challenges;
create policy "Review challenges" on public.challenges for update to authenticated
  using(not is_demo and owner_id=(select auth.uid()) and status in('Draft','In review')
    and (select public.has_role((select auth.uid()),'company')))
  with check(not is_demo and owner_id=(select auth.uid())
    and (reviewer_id is null or reviewer_id=(select auth.uid())));

-- A submission is readable by its student and by the company that set the challenge.
drop policy if exists "Private submissions" on public.submissions;
create policy "Private submissions" on public.submissions for select to authenticated using(
  student_id=(select auth.uid())
  or exists(select 1 from public.challenges c where c.id=challenge_id and c.owner_id=(select auth.uid())
    and (select public.has_role((select auth.uid()),'company')))
);
-- Validation only happens through approve_submission.
drop policy if exists "Reviewer validate" on public.submissions;

drop policy if exists "Private file read" on storage.objects;
create policy "Private file read" on storage.objects for select to authenticated using(
  bucket_id='submissions' and (
    (storage.foldername(name))[1]=(select auth.uid())::text
    or exists(select 1 from public.submissions s join public.challenges c on c.id=s.challenge_id
      where s.file_path=name and c.owner_id=(select auth.uid()))
  )
);

create or replace function public.approve_submission(_submission_id uuid,_reviewer_id uuid,_assessment jsonb)
returns void language plpgsql security definer set search_path=public as $$
declare s public.submissions; c public.challenges; r jsonb;
begin
  select * into s from public.submissions where id=_submission_id for update;
  if s.id is null or s.ai_assessment is null or s.human_assessment is not null then
    raise exception 'Submission unavailable or already validated';
  end if;
  select * into c from public.challenges where id=s.challenge_id;
  if c.owner_id is distinct from _reviewer_id or not public.has_role(_reviewer_id,'company') then
    raise exception 'Only the company that owns this challenge can validate it';
  end if;
  update public.submissions set human_assessment=_assessment,reviewer_id=_reviewer_id,status='Human validated' where id=s.id;
  for r in select * from jsonb_array_elements(_assessment->'results') loop
    if r->>'status' in ('demonstrated','partially_demonstrated') then
      insert into public.evidence(student_id,submission_id,skill_id,level,domain,challenge_title,status,reviewer_id,visible)
      values(s.student_id,s.id,r->>'skill_id','intermediate',c.domain,c.title,r->>'status',_reviewer_id,false);
    end if;
  end loop;
  insert into public.audit_events(actor_id,entity_id,action,original,edited)
  values(_reviewer_id,s.id,'Assessment validated',s.ai_assessment,_assessment);
end$$;
revoke execute on function public.approve_submission(uuid,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.approve_submission(uuid,uuid,jsonb) to service_role;

-- External work is never reviewed: only its owner reads it unless it is shared.
drop function if exists public.request_work_review(uuid);
drop function if exists public.review_linked_work(uuid);
drop policy if exists "Own linked connections" on public.linked_connections;
create policy "Own linked connections" on public.linked_connections for select to authenticated
  using(student_id=(select auth.uid()));
drop policy if exists "Linked work access" on public.linked_work;
create policy "Linked work access" on public.linked_work for select to authenticated using(
  student_id=(select auth.uid()) or (visible and (select public.has_role((select auth.uid()),'company'))));
drop policy if exists "Work skill access" on public.work_skill_suggestions;
create policy "Work skill access" on public.work_skill_suggestions for select to authenticated using(
  student_id=(select auth.uid())
  or (status in ('confirmed','reviewed') and (select public.has_role((select auth.uid()),'company'))
    and exists(select 1 from public.linked_work w where w.id=work_id and w.visible)));
drop policy if exists "Thesis private read" on storage.objects;
create policy "Thesis private read" on storage.objects for select to authenticated
  using(bucket_id='linked-work' and (storage.foldername(name))[1]=(select auth.uid())::text);

drop policy if exists "Consent evidence" on public.evidence;
create policy "Consent evidence" on public.evidence for select to authenticated using(
  student_id=(select auth.uid()) or (visible and (select public.has_role((select auth.uid()),'company'))));

-- There is no admin screen any more. To use n8n instead of mock responses, run once:
-- update public.app_settings set mock_ai=false where id='global';
