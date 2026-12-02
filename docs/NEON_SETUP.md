# Neon setup for TaskHub

## Connected Neon project
- Project: `taskhub-rewards-platform`
- Project ID: `rapid-darkness-51857614`
- Region: AWS Asia Pacific (Singapore), `aws-ap-southeast-1`
- Default branch: `main`
- Neon Auth: Managed Better Auth, provisioned and email/password sign-up enabled

## Local environment
1. Copy `.env.example` to `.env.local`.
2. Keep the configured `NEON_AUTH_BASE_URL` value; generate a unique cookie secret of at least 32 characters for `NEON_AUTH_COOKIE_SECRET`.
3. Add the pooled Postgres connection string from the Neon Console as `DATABASE_URL` when implementing server-side data queries.
4. Never commit `.env.local` or expose `DATABASE_URL` in browser code.

## Authentication implementation
- Browser client: `src/lib/auth/client.ts`.
- Server auth instance: `src/lib/auth/server.ts`.
- API proxy: `src/app/api/auth/[...path]/route.ts`.
- Protected routes: `middleware.ts` (profile/admin areas).
- Sign-up and sign-in: `/auth/sign-up`, `/auth/sign-in`.

## Database
Run `database/schema.sql` on the connected Neon database. Neon Auth manages its own `neon_auth` schema; application tables live in `public`. Profile/user IDs are UUIDs issued by Neon Auth and are linked at the application layer. Do not alter managed auth tables.

## Safety
TaskHub's rewards and wallet remain simulated. No real deposits, paid task unlocks, cash-outs, or referral-funded payouts are enabled. Do not credit rewards from browser requests; only trusted server-side review may create ledger entries. Complete legal/compliance and payment-provider review before considering real-money functionality.


## Bootstrap the first administrator

New profiles default to the `member` role. After the first account has signed up, run this statement in the Neon SQL Editor, replacing the email with the verified email address of the intended project owner:

```sql
INSERT INTO public.user_profiles (user_id, display_name, role)
SELECT id, name, 'admin'
FROM neon_auth."user"
WHERE lower(email) = lower('REPLACE_WITH_OWNER_EMAIL')
ON CONFLICT (user_id) DO UPDATE SET role = 'admin', updated_at = now();
```

Do not expose an admin-role selector in public signup. Only grant this role manually to a trusted operator. The admin interface is protected by a server-side role lookup in `public.user_profiles`.
