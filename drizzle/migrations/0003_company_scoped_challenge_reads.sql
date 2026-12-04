DROP POLICY IF EXISTS "Internal challenges" ON public.challenges;
CREATE POLICY "Internal challenges" ON public.challenges FOR SELECT TO authenticated
USING (
  is_demo
  OR owner_id = (SELECT auth.uid())
  OR (status = 'Published' AND (SELECT public.has_role((SELECT auth.uid()), 'student'::public.app_role)))
  OR (SELECT public.has_role((SELECT auth.uid()), 'reviewer'::public.app_role))
  OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
);