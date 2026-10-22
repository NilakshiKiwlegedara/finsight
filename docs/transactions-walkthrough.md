# Building the Transactions feature

This guide follows the working code so you can trace a transaction from the screen to the database.

## 1. Start at the page

`finsight-frontend/src/pages/transactions/TransactionsPage.tsx` loads two lists:

- `GET /api/transactions`: transactions belonging to the logged-in user.
- `GET /api/categories`: categories belonging to the same user.

They use the shared Axios client, which attaches the login token. Loading requests are cancelled when the page unmounts. The page handles loading, errors, retry, empty accounts, and filters that match no records.

Search, type/category/date filters, sorting, and pagination currently run in the browser. Date bounds are inclusive, and results sort by date descending, then ID descending. The API still returns an array; no endpoint contract was changed. For large accounts, a later milestone can introduce database filtering and server pagination.

## 2. Read the form

`finsight-frontend/src/components/transactions/TransactionForm.tsx` provides Add and Edit modes.

- New transactions start as Expense with today's local date.
- Edit mode pre-fills the stored amount, type, category, date, and description.
- Changing type clears the selected category and shows matching categories.
- Amount must be positive, with at most 10 integer digits and 2 decimal places.
- Description is optional, limited to 255 characters to match the backend.
- Dates are sent as `YYYY-MM-DD`, without converting them through UTC.
- Saving disables the form and closing controls to prevent duplicate submissions.
- Save errors keep the dialog and entered values available for correction or retry.

The description limit follows the real backend contract rather than the 100-character sample shown in the reference image.

## 3. Follow the API request

`finsight-frontend/src/services/transactions.ts` separates HTTP requests from rendering. Create uses POST, edit uses PUT, and delete uses DELETE.

Example request body:

```json
{
  "amount": 2500.50,
  "type": "EXPENSE",
  "date": "2026-10-01",
  "description": "Groceries",
  "category": { "id": 1 }
}
```

Use an actual category ID belonging to your account. The frontend sends neither `userId` nor a whole user object. The server determines ownership from the JWT.

| Action | Request |
| --- | --- |
| List | GET /api/transactions |
| Create | POST /api/transactions |
| Edit | PUT /api/transactions/{id} |
| Delete | DELETE /api/transactions/{id} |
| Load category choices | GET /api/categories |

After a successful write, the page uses the saved response to update its list. Delete removes the row only after the server succeeds. Navigating to Dashboard loads fresh totals from its reporting endpoint.

## 4. Trace the backend

`TransactionController.java` receives the HTTP request. Its `@Valid` parameter runs the constraints in `TransactionRequest.java`: required amount/type/date/category, positive money, precision, and description length.

`TransactionService.java` then applies rules that require database knowledge:

1. For edit/delete, load the transaction using both its ID and the authenticated user's ID.
2. Resolve the category using both the category ID and the same authenticated user.
3. Check that the category's type matches the transaction's type.
4. Set the fields and save with `TransactionRepository`, or delete the owned transaction.

The category-type check is the backend change in this milestone. It happens before changing an existing entity. A mismatch returns HTTP 400 with `Category type must match transaction type`; foreign or missing records keep the existing 404 behavior. Both create and update use the same helper so they enforce the same rule.

The service uses `@Transactional`, so a failed write rolls back. Client validation improves the experience; server validation remains authoritative for requests from any client.

There are no new database columns, migrations, or dependencies. Existing stored rows are not rewritten. A legacy row with mismatched transaction/category types must choose a matching category when edited. Reports continue to derive income/expense from the transaction type.

## 5. Why Dashboard totals change

Dashboard totals are calculated from saved transactions rather than being stored in a second balance field. Adding an Expense raises monthly spending and reduces balance; editing the amount changes the aggregates; deleting the row removes its contribution. Budget spending uses matching expense categories and the reporting month.

`FinancialReportTests.transactionWritesImmediatelyUpdateDashboardAndBudgetTotals` tests this flow through the real controllers, service, repository, and isolated H2 database:

- Save income of 1,000 and an expense of 125: balance becomes 875.
- Edit expense to 250: balance becomes 750.
- Delete the expense: balance returns to 1,000.
- Budget spending changes at each step too.

`UserOwnershipTests.mismatchedCategoryTypeIsRejectedWithoutChangingStoredTransaction` verifies rejected create/update attempts leave data intact and valid income requests work. The existing tests cover cross-user access and request validation.

## 6. Try it yourself

Start the backend using its README and the frontend using `npm.cmd run dev`. Restart an already running backend to load the service change. Log in, open Transactions, add a small expense with a matching category, edit it, and inspect Dashboard after each step. Delete the expense and verify the totals again.

For existing accounts without matching categories, the transaction dialog offers a category name field and Create category button. This calls the existing authenticated POST /api/categories endpoint with the selected transaction type and selects the saved category. Newly registered accounts already receive personal default categories. Full category management UI is a later milestone.

A useful learning exercise is to follow one save in your browser's Network panel, find the matching controller method, and step through `matchingCategory()` and `save()` in your debugger.

## Verification and limits

Frontend build and lint passed. All 35 backend tests passed using the isolated test-only H2 database. Browser checks use mocked API responses to verify interaction and responsive layouts; they do not replace a real PostgreSQL smoke test. The backend tests do exercise real Spring controllers, JWT authorization, services, repositories, and report calculations without modifying your local PostgreSQL data.
