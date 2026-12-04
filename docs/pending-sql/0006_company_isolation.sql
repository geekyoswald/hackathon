-- Company data isolation. Apply through Lovable (see AGENTS.md); not yet applied.
-- Company accounts also hold the default student role, so every "student" or
-- "demo row" read has to exclude them explicitly.

create or replace function public.is_company_only(_user_id uuid) returns boolean
language sql stable security definer set search_path=public as $$
  select public.has_role(_user_id,'company')
    and not public.has_role(_user_id,'reviewer')
    and not public.has_role(_user_id,'admin')
$$;
revoke execute on function public.is_company_only(uuid) from public,anon;
grant execute on function public.is_company_only(uuid) to authenticated,service_role;

drop policy if exists "Company read" on public.companies;
drop policy if exists "Company demo read" on public.companies;
create policy "Company demo read" on public.companies for select to anon using(is_demo);
create policy "Company read" on public.companies for select to authenticated using(
  owner_id=(select auth.uid())
  or (select public.has_role((select auth.uid()),'reviewer'))
  or (select public.has_role((select auth.uid()),'admin'))
  or (is_demo and not (select public.is_company_only((select auth.uid()))))
);

drop policy if exists "Requirement internal read" on public.requirements;
create policy "Requirement internal read" on public.requirements for select to authenticated using(
  owner_id=(select auth.uid())
  or (select public.has_role((select auth.uid()),'reviewer'))
  or (select public.has_role((select auth.uid()),'admin'))
  or (is_demo and not (select public.is_company_only((select auth.uid()))))
);

drop policy if exists "Internal challenges" on public.challenges;
create policy "Internal challenges" on public.challenges for select to authenticated using(
  owner_id=(select auth.uid())
  or (select public.has_role((select auth.uid()),'reviewer'))
  or (select public.has_role((select auth.uid()),'admin'))
  or (
    not (select public.is_company_only((select auth.uid())))
    and (is_demo or (status='Published' and (select public.has_role((select auth.uid()),'student'))))
  )
);

-- A company may only attach a challenge to its own requirement.
drop policy if exists "Draft challenges" on public.challenges;
create policy "Draft challenges" on public.challenges for insert to authenticated with check(
  owner_id=(select auth.uid()) and not is_demo and status in('Draft','In review') and reviewer_id is null
  and (select public.has_role((select auth.uid()),'company'))
  and exists(select 1 from public.requirements r where r.id=requirement_id and r.owner_id=(select auth.uid()))
);

-- Synthetic candidate results are not readable by company accounts.
drop policy if exists "Synthetic example work" on public.demo_submissions;
create policy "Synthetic example work" on public.demo_submissions for select to anon using(true);
create policy "Synthetic example work internal" on public.demo_submissions for select to authenticated
  using(not (select public.is_company_only((select auth.uid()))));

-- Keep requirement status consistent with its challenge.
create or replace function public.sync_requirement_status() returns trigger
language plpgsql security definer set search_path=public as $$
begin
  if new.requirement_id is null then return new; end if;
  if new.status='Published' then
    update public.requirements set status='Published' where id=new.requirement_id;
  elsif new.status='In review' then
    update public.requirements set status='In review' where id=new.requirement_id and status='Draft';
  end if;
  return new;
end$$;
revoke execute on function public.sync_requirement_status() from public,anon,authenticated;
drop trigger if exists sync_requirement_status on public.challenges;
create trigger sync_requirement_status after insert or update of status on public.challenges
  for each row execute function public.sync_requirement_status();

-- Backfill, including the MedSense demo requirement that was seeded as Draft.
update public.requirements r set status='Published'
  where exists(select 1 from public.challenges c where c.requirement_id=r.id and c.status='Published');
