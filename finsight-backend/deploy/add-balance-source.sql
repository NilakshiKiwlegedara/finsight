ALTER TABLE allowance_plans
    ADD COLUMN IF NOT EXISTS balance_source VARCHAR(16),
    ADD COLUMN IF NOT EXISTS custom_balance NUMERIC(12,2);
