-- V3__mock_payment_gateway.sql
-- Replace Razorpay-specific columns with internal Mock Payment Gateway columns

ALTER TABLE payment
    ADD COLUMN IF NOT EXISTS transaction_reference VARCHAR(100),
    ADD COLUMN IF NOT EXISTS payment_method VARCHAR(40),
    ADD COLUMN IF NOT EXISTS refund_reference VARCHAR(100);

UPDATE payment
SET transaction_reference = 'MOCK-MIG-' || id
WHERE transaction_reference IS NULL;

ALTER TABLE payment
    ALTER COLUMN transaction_reference SET NOT NULL;

ALTER TABLE payment
    ADD CONSTRAINT uq_payment_transaction_reference UNIQUE (transaction_reference);

CREATE INDEX IF NOT EXISTS idx_payment_tx_ref ON payment (transaction_reference);

ALTER TABLE payment
    ALTER COLUMN status SET DEFAULT 'PENDING';

UPDATE payment SET status = 'PENDING' WHERE status IN ('CREATED', 'AUTHORIZED');
UPDATE payment SET status = 'SUCCESS' WHERE status = 'CAPTURED';
UPDATE payment SET status = 'REFUNDED' WHERE status = 'REFUND_INITIATED';

DROP INDEX IF EXISTS idx_payment_order_id;

ALTER TABLE payment
    DROP COLUMN IF EXISTS razorpay_order_id,
    DROP COLUMN IF EXISTS razorpay_payment_id,
    DROP COLUMN IF EXISTS razorpay_signature,
    DROP COLUMN IF EXISTS razorpay_refund_id,
    DROP COLUMN IF EXISTS last_webhook_event_id;
