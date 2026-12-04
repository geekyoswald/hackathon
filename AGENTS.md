<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Talent Pool architecture
- Define the Talent context in a separate non-component module and cache it on globalThis, so hot updates or duplicate dev chunks cannot create a second context apart from the mounted provider.
- Keep synthetic demo state separate from authenticated account records; demo role switching must never grant real permissions.
- Put internal n8n requests in the single authenticated aiProxy server function; validate contracts, reconstruct private payloads through RLS, and log every real call.
- Maintain separate requirements, challenges, submissions, evidence, roles and audit entities; preserve AI originals separately from human validation.
- The product is a neutral platform with two workspaces, Student and Company. The company that owns a challenge accepts it and validates its submissions; the database `reviewer` and `admin` roles are legacy and have no UI.
- Only the evidence visibility column is student-editable; company approval creates evidence atomically and defaults it to private.
- New accounts receive only the student role through the signup trigger; the company role must be assigned by the platform operator.
- Company scoping happens in the Talent provider (`ownedByCompany`) and in challenge read RLS; views read `t.requirements`/`t.challenges` already scoped, so never re-add other companies' rows in views.
- Submission review lives on its own route (`review_.$id.tsx`, non-nested) so the queue page needs no Outlet.
- Keep linked-work controls in `linked-work.tsx` (external work is only ever Linked), with evidence conversion and level ordering in `lib/talent.ts`, so profile, matching and review use the same evidence semantics.
