CREATE TABLE allowance_plans (
    user_id BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    next_date DATE NOT NULL,
    bills NUMERIC(12,2) NOT NULL CHECK (bills >= 0),
    savings NUMERIC(12,2) NOT NULL CHECK (savings >= 0),
    target NUMERIC(12,2) NOT NULL CHECK (target >= 0),
    goal VARCHAR(60) NOT NULL
);
