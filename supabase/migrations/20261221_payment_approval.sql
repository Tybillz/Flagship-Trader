-- Make licenses.amount_paid_ngn nullable so USD/USDT orders without an NGN amount can be approved
ALTER TABLE public.licenses
  ALTER COLUMN amount_paid_ngn DROP NOT NULL;

-- Atomic payment approval function (license issuance or copytrading buffer top-up)
CREATE OR REPLACE FUNCTION public.approve_payment(
  p_reference text,
  p_approved_by uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_payment public.payments%ROWTYPE;
  v_sub public.copy_subscriptions%ROWTYPE;
  v_metadata jsonb;
  v_product_id_text text;
  v_product_id uuid;
  v_bound_account text;
  v_raw_type text;
  v_license_type text;
  v_expires_at timestamptz;
  v_raw_hex text;
  v_license_key text;
  v_license_row record;
  v_applied_refs text[];
  v_current_buffer numeric;
  v_next_buffer numeric;
  v_account_balance numeric;
  v_min_required_buffer numeric;
  v_pause_reason text;
  v_hold_cleared boolean := false;
BEGIN
  IF p_reference IS NULL OR btrim(p_reference) = '' THEN
    RETURN jsonb_build_object(
      'ok', false,
      'status', 400,
      'error', 'Payment reference is required.'
    );
  END IF;

  -- Lock the payment row to prevent concurrent double-approval
  SELECT *
    INTO v_payment
    FROM public.payments
   WHERE reference = p_reference
   FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'ok', false,
      'status', 404,
      'error', 'Payment record not found.'
    );
  END IF;

  IF v_payment.status = 'APPROVED' THEN
    RETURN jsonb_build_object(
      'ok', true,
      'duplicate', true,
      'reference', v_payment.reference,
      'status', 'APPROVED'
    );
  END IF;

  IF v_payment.status <> 'PENDING' THEN
    RETURN jsonb_build_object(
      'ok', false,
      'status', 409,
      'error', format('Cannot approve payment in status ''%s''.', v_payment.status)
    );
  END IF;

  IF v_payment.payment_type = 'LICENSE_PURCHASE' THEN
    IF v_payment.user_id IS NULL THEN
      RETURN jsonb_build_object(
        'ok', false,
        'status', 400,
        'error', 'License payment is missing user_id.'
      );
    END IF;

    v_metadata := COALESCE(v_payment.metadata, '{}'::jsonb);
    v_product_id_text := btrim(COALESCE(v_metadata->>'product_id', ''));
    IF v_product_id_text = '' THEN
      RETURN jsonb_build_object(
        'ok', false,
        'status', 400,
        'error', 'License payment is missing metadata.product_id.'
      );
    END IF;

    BEGIN
      v_product_id := v_product_id_text::uuid;
    EXCEPTION WHEN invalid_text_representation THEN
      RETURN jsonb_build_object(
        'ok', false,
        'status', 400,
        'error', 'License payment has an invalid metadata.product_id UUID.'
      );
    END;

    v_bound_account := NULLIF(btrim(COALESCE(v_metadata->>'bound_account_number', '')), '');
    v_raw_type := upper(btrim(COALESCE(
      NULLIF(v_metadata->>'license_tier', ''),
      NULLIF(v_metadata->>'license_type', ''),
      'PURCHASE'
    )));
    v_license_type := CASE
      WHEN v_raw_type IN ('RENT', 'RENTAL', 'MONTHLY') THEN 'RENT'
      ELSE 'PURCHASE'
    END;
    v_expires_at := CASE
      WHEN v_license_type = 'RENT' THEN now() + interval '30 days'
      ELSE NULL
    END;

    v_raw_hex := upper(replace(gen_random_uuid()::text, '-', ''));
    v_license_key := 'FT-' || substr(v_raw_hex, 1, 4) || '-' || substr(v_raw_hex, 5, 4) || '-' || substr(v_raw_hex, 9, 4);

    -- Insert once per paystack_reference; never overwrite an existing license key
    INSERT INTO public.licenses (
      license_key,
      product_id,
      user_id,
      access_type,
      status,
      bound_account_number,
      expires_at,
      paystack_reference,
      amount_paid_ngn
    )
    VALUES (
      v_license_key,
      v_product_id,
      v_payment.user_id,
      v_license_type,
      'ACTIVE',
      v_bound_account,
      v_expires_at,
      v_payment.reference,
      CASE
        WHEN v_payment.amount_ngn IS NOT NULL THEN round(v_payment.amount_ngn)::integer
        ELSE NULL
      END
    )
    ON CONFLICT (paystack_reference) DO NOTHING;

    SELECT license_key, status, access_type, bound_account_number, expires_at
      INTO v_license_row
      FROM public.licenses
     WHERE paystack_reference = v_payment.reference;

    UPDATE public.payments
       SET status = 'APPROVED',
           approved_at = now(),
           approved_by = p_approved_by
     WHERE reference = v_payment.reference;

    RETURN jsonb_build_object(
      'ok', true,
      'payment_type', 'LICENSE_PURCHASE',
      'reference', v_payment.reference,
      'status', 'APPROVED',
      'license', jsonb_build_object(
        'license_key', v_license_row.license_key,
        'status', v_license_row.status,
        'access_type', v_license_row.access_type,
        'bound_account_number', v_license_row.bound_account_number,
        'expires_at', v_license_row.expires_at
      )
    );
  END IF;

  IF v_payment.payment_type <> 'BUFFER_TOPUP' THEN
    RETURN jsonb_build_object(
      'ok', false,
      'status', 400,
      'error', format('Unsupported payment_type ''%s''.', v_payment.payment_type)
    );
  END IF;

  IF v_payment.subscription_id IS NULL THEN
    RETURN jsonb_build_object(
      'ok', false,
      'status', 400,
      'error', 'Missing subscription_id for buffer top-up.'
    );
  END IF;

  IF v_payment.amount_usd IS NULL OR v_payment.amount_usd <= 0 THEN
    RETURN jsonb_build_object(
      'ok', false,
      'status', 400,
      'error', 'Invalid amount_usd for buffer top-up (must be > 0).'
    );
  END IF;

  -- Lock the subscription row to keep buffer updates atomic and serialized
  SELECT *
    INTO v_sub
    FROM public.copy_subscriptions
   WHERE id = v_payment.subscription_id
   FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'ok', false,
      'status', 404,
      'error', 'Subscription not found for buffer top-up.'
    );
  END IF;

  v_applied_refs := COALESCE(v_sub.applied_topup_refs, '{}'::text[]);
  v_current_buffer := COALESCE(v_sub.credit_buffer_usd, 0);

  IF v_sub.last_topup_reference = v_payment.reference
     OR v_payment.reference = ANY(v_applied_refs) THEN
    UPDATE public.payments
       SET status = 'APPROVED',
           approved_at = now(),
           approved_by = p_approved_by
     WHERE reference = v_payment.reference;

    RETURN jsonb_build_object(
      'ok', true,
      'duplicate', true,
      'reference', v_payment.reference,
      'status', 'APPROVED',
      'credit_buffer_usd', v_current_buffer,
      'hold_cleared', false
    );
  END IF;

  v_next_buffer := round((v_current_buffer + v_payment.amount_usd)::numeric, 2);
  v_account_balance := COALESCE(v_sub.account_balance_usd, 500);
  v_min_required_buffer := GREATEST(20, CEIL(GREATEST(500, v_account_balance) / 500.0) * 20);
  v_pause_reason := upper(COALESCE(v_sub.pause_reason, ''));

  IF v_sub.status = 'PAUSED'
     AND v_pause_reason IN ('BUFFER_DEPLETED', 'BILLING_HOLD')
     AND v_next_buffer >= v_min_required_buffer THEN
    UPDATE public.copy_subscriptions
       SET credit_buffer_usd = v_next_buffer,
           last_topup_reference = v_payment.reference,
           applied_topup_refs = array_append(v_applied_refs, v_payment.reference),
           status = 'ACTIVE',
           pause_reason = 'NONE',
           paused_by = NULL,
           paused_at = NULL
     WHERE id = v_payment.subscription_id;
    v_hold_cleared := true;
  ELSE
    UPDATE public.copy_subscriptions
       SET credit_buffer_usd = v_next_buffer,
           last_topup_reference = v_payment.reference,
           applied_topup_refs = array_append(v_applied_refs, v_payment.reference)
     WHERE id = v_payment.subscription_id;
  END IF;

  UPDATE public.payments
     SET status = 'APPROVED',
         approved_at = now(),
         approved_by = p_approved_by
   WHERE reference = v_payment.reference;

  RETURN jsonb_build_object(
    'ok', true,
    'reference', v_payment.reference,
    'status', 'APPROVED',
    'credit_buffer_usd', v_next_buffer,
    'hold_cleared', v_hold_cleared
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.approve_payment(text, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.approve_payment(text, uuid) TO service_role;
