# Test FinSight on your laptop

Complete [local setup](../README.md) once. Keep PostgreSQL running. Open the project in VS Code with two PowerShell terminals. Skip steps 1–2 if already running.

1. Run `cd finsight-backend`, then `.\mvnw.cmd spring-boot:run`. Check [health](http://localhost:8080/actuator/health) for UP.
2. In terminal two run `cd finsight-frontend`, then `npm run dev`. Open the local URL printed by Vite.
3. Register a new sample account and sign in. Use fictional data.
4. In Transactions add LKR 20,000 income under Salary and LKR 2,000 expense under Food today. Expect LKR 18,000 remaining.
5. In Budgets set Food to LKR 4,000 this month. Confirm that half the budget is used.
6. Choose Dashboard → Plan my spending. Select a date **20 calendar days from today**. Enter bills 5,000, savings 3,000, goal Laptop and target 12,000. Save. Expect LKR 500 per day and 25% progress.
7. Refresh. Edit savings to 6,000. Expect LKR 350 per day and 50% progress.
8. Add a Food expense of 1,000. Return to Dashboard the same day. Expect LKR 300 per day and 75% of the food budget used.
9. Change bills to 12,000. Expect a 1,000 shortfall. Restore bills to 5,000.
10. Sign out and register another account. Confirm its dashboard is empty. Sign back in to the first account. Clear plan removes the plan and goal only.
11. Stop servers started in terminals with Ctrl+C. PostgreSQL retains your data.

If the plan fails to load, restart the backend. For existing production databases, back up and review [add-allowance.sql](../finsight-backend/deploy/add-allowance.sql) before applying it once if the table is missing. New production databases use schema.sql alone.
