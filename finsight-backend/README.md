# FinSight backend

Spring Boot 4.1 / Java 25 API with PostgreSQL, JPA, Spring Security, JWT, BCrypt, request validation, user ownership and financial reporting.

See the [root README](../README.md) for features and API routes and [DEPLOYMENT.md](../DEPLOYMENT.md) for database and hosting instructions.

## Local development

1. Create or use your local `finsight` PostgreSQL database. Never reset an existing database to fix an authentication error.
2. Copy `.env.example` to `.env` beside `pom.xml`; set DB_URL, DB_USERNAME, DB_PASSWORD and a privately generated JWT_SECRET (at least 32 random UTF-8 bytes).
3. Leave Spring profiles unset. Run `.\mvnw.cmd spring-boot:run` from this folder.

`application-default.properties` imports `.env` as Java properties (not shell syntax): no quotes, `export`, or inline comments; literal backslashes must be escaped. Environment variables override file values. The default profile keeps existing local Hibernate schema-update behavior. The `prod` profile never loads `.env`, requires host environment variables, and validates an already-created database schema.

## Tests and package

```powershell
.\mvnw.cmd clean verify
```

Tests use isolated H2 databases and random test signing keys. They do not import `.env` or change PostgreSQL data. The executable JAR is `target/finsight-backend-0.0.1-SNAPSHOT.jar`.

## Production

`Dockerfile` builds and runs Java 25, uses a non-root runtime user, selects `prod`, sets Asia/Colombo time and honors PORT. `.dockerignore` and explicit COPY instructions exclude local secrets from the build context and image. Apply `deploy/schema.sql` only to a new, empty PostgreSQL database before first launch; use reviewed backup/restore for existing data. Production never auto-creates, updates, or drops schemas.

Supply private settings from `.env.production.example` through the host. Use TLS for remote PostgreSQL, keep the JWT key stable, and allow only exact frontend HTTPS origins. `/actuator/health` is public with status only; every financial/profile endpoint still needs a valid Bearer JWT.

Financial ownership comes only from the logged-in user. Foreign/missing records return 404. Default categories are protected. Archived categories remain linked to history. New or updated budgets must use active Expense categories; transaction edits may retain their current archived category. Future transaction dates are rejected. Profile updates accept only a full name, never an account ID or email change.

Operational limits: no token refresh/revocation, no built-in authentication rate limiter, no automated migration framework. Follow the deployment smoke test and configure appropriate edge controls before broad public use.
