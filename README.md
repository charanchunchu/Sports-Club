# Sports Club Management System

This workspace contains the existing Angular application in `frontend/sports-club-web` and the .NET 10 API in `backend/SportsClub.Api`. The API migration is additive: it adds ASP.NET Identity tables, contact messages, refresh-token storage, nullable identity/gallery metadata and registration constraints. It does not drop existing sports, events, members, registration or gallery records. **Do not run the migration on a production database until you have a verified backup and have checked existing member mobile values and registration data for duplicates/invalid rows.**

## Local configuration

Use .NET User Secrets for development; never put database, JWT or Cloudinary secrets in appsettings or source control. From `backend/SportsClub.Api`, configure:

- `ConnectionStrings:DefaultConnection` — PostgreSQL connection string.
- `Authentication:Jwt:SigningKey` — cryptographically random secret, at least 32 bytes.
- `Authentication:Jwt:Issuer` and `Authentication:Jwt:Audience` — distinct deployment-specific values.
- `Cloudinary:CloudName`, `Cloudinary:ApiKey`, `Cloudinary:ApiSecret` — required for gallery upload/deletion.
- `BootstrapAdmin:Email` and `BootstrapAdmin:Password` — optional one-time admin provisioning; no public admin signup exists. Use a strong password that meets Identity policy. Remove these bootstrap settings after the first startup; the provisioned account remains in the database.
- `Cors:AllowedOrigins:0` — exact Angular origin if not `http://localhost:4200`.

The API refuses to start without JWT issuer/audience/key and a usable database connection. The Angular development API endpoint is currently `http://localhost:5027/api`; adjust `src/app/services/api.config.ts` for another local/proxy deployment.

### First administrator account

The exact provisioning keys are `BootstrapAdmin:Email` and `BootstrapAdmin:Password` (environment-variable equivalents: `BootstrapAdmin__Email` and `BootstrapAdmin__Password`). Provisioning happens at API startup, after the database has the Identity tables. The API creates the account only if that email is not already in Identity and assigns the `Admin` role; it deliberately does not promote or modify an existing account. The public registration endpoint only creates `Member` users.

After rotating any previously exposed local credentials and reviewing/applying the migration:

1. Set `BootstrapAdmin:Email` to an email address not used by an existing member/account.
2. Set `BootstrapAdmin:Password` to a new, unique password of at least 10 characters containing uppercase, lowercase, a digit, and a symbol. Enter it directly into the local User Secrets editor; do not put it in a command, source file, shell history, or chat.
3. Configure `Authentication:Jwt:SigningKey` as a random secret of at least 32 bytes, plus issuer/audience values, in User Secrets. Do not print or share the signing key.
4. Start the API. Startup creates the Admin role and, when safe, the bootstrap account. Remove only the two `BootstrapAdmin` settings after startup; keep the JWT key configured.
5. Verify the account through the API login response's `user.roles` field or a trusted database/admin check. Do not verify by printing User Secrets values.

This project already has a `UserSecretsId` in its project file. On macOS, the file is normally under `~/.microsoft/usersecrets/<UserSecretsId>/secrets.json`; open it directly in VS Code and edit it locally. User Secrets are plaintext development secrets and are not an encrypted production vault.

Angular local URLs: sign in at `http://localhost:4200/login`; after successful Admin sign-in, the frontend navigates to `http://localhost:4200/admin`. The `/admin` route and its API endpoints require the Admin role.

## First run

1. Configure the local secrets above.
2. Review the additive migration and preflight your existing database for duplicate member mobile numbers and duplicate/invalid registration rows.
3. From the backend project directory, apply migrations with `dotnet ef database update`.
4. Start the API with `dotnet run` (HTTP launch profile uses port 5027).
5. From `frontend/sports-club-web`, install dependencies with `npm ci`, then run `npm start` (Angular defaults to port 4200).

Build checks: `dotnet build backend/SportsClub.Api/SportsClub.Api.csproj` and `npm --prefix frontend/sports-club-web run build`.

Before applying the migration to an existing database, run read-only checks equivalent to these against your database and review any returned rows; do not delete data just to make the migration pass:

```sql
SELECT "Mobile", COUNT(*) FROM "Members" GROUP BY "Mobile" HAVING COUNT(*) > 1;
SELECT "MemberId", COUNT(*) FROM "Registrations" WHERE "Type" = 'Membership' GROUP BY "MemberId" HAVING COUNT(*) > 1;
SELECT "MemberId", "EventId", COUNT(*) FROM "Registrations" WHERE "Type" = 'Event' GROUP BY "MemberId", "EventId" HAVING COUNT(*) > 1;
SELECT "Id", "Type", "EventId" FROM "Registrations"
WHERE NOT (("Type" = 'Membership' AND "EventId" IS NULL) OR ("Type" = 'Event' AND "EventId" IS NOT NULL));
```

## Security and current scope

- ASP.NET Identity stores password hashes; short-lived JWT access tokens are held in Angular memory; refresh tokens are random, hashed in PostgreSQL, rotated, and sent in an HttpOnly cookie.
- Admin CRUD/dashboard endpoints require the Admin role. Public catalogs remain readable. Member profile and registration endpoints derive ownership from verified token claims.
- Member registration creates the account, member profile and automatic Membership registration in a single database transaction.
- Contact submissions are persisted; admin APIs list/read/delete them. Password reset routes intentionally return 503 until a secure email delivery provider and verification workflow are configured.
- Existing members have no linked Identity account after migration (`ApplicationUserId` is nullable). Do not attach legacy records to accounts without a verified identity proofing process.
- Admin role management is available at `GET /api/admin/users`, `PUT /api/admin/users/{userId}/role`, and `GET /api/admin/users/role-audit`. Role changes are Admin-only, cannot demote the actor or remove the final Admin, revoke target refresh tokens, and are stored in the audit table. JWT role claims are compared to current Identity roles on API requests.
- Editable public website settings are read through `GET /api/site-content` and written by Admins with `PUT /api/site-content/{key}`. The editor supports club contact details and homepage/about/footer copy.
- Two additional migrations are scaffolded but intentionally not applied: `AdminRoleChangeAudit` creates only the `RoleChangeAudits` table and indexes; `SiteContentSettings` creates only `ClubSettings`. Their `Down` methods remove those new tables only. Do not apply without the required explicit confirmation and a verified backup.
- The current database preflight observed 1 member, 1 registration, 1 Admin account, 0 member records linked to Identity, and neither of the new tables. The current legacy member therefore appears as “No login account” in the role screen and cannot be promoted until a verified Identity-linking workflow is completed. Role promotion/revocation against live data has not been integration-tested.
- Full browser-driven workflows, PostgreSQL migration execution, Cloudinary operations, production proxy/CORS/HTTPS behavior and deployment have not been verified in this environment. No schema migration was applied and no external service was contacted.
# Sports-Club
