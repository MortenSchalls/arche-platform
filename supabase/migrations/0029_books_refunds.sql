-- 0029: refunds to the client and the estimate for costs expected during the trip (Morten, 1 Dec 2026). Run after 0028.
-- Until a banking partner accepts cards, costs expected during the trip go into the balance as a written estimate; after the
-- trip the real costs replace it and the client is refunded what was not used, or pays what is still owed.
-- Books: each refund posts by itself (Dr 2100 client money / Cr 1100 payment account). The Archē fee is not taken from 2100
-- while an estimate is open (estOpen, written when the flight is recorded, and no estSettled yet) or while the refund it
-- leaves (estSettled.refundDue) has not been sent. Otherwise the same as 0025. Safe to run twice.
create or replace function public.acct_trip_post() returns trigger language plpgsql security definer set search_path = public as $$
declare d jsonb := new.data; k text := 'trip:' || new.owner_id || ':' || new.id; ref text := coalesce(nullif(new.data->>'ref', ''), new.id);
        x jsonb; i int; amt numeric; bal numeric; nrev int; refunded numeric := 0;
begin
  begin
    if jsonb_typeof(d->'receipts') = 'array' and jsonb_array_length(d->'receipts') > 0 then
      i := 0;
      for x in select * from jsonb_array_elements(d->'receipts') loop
        i := i + 1; amt := acct_num(x->>'amount');
        if amt > 0 then perform acct_post(acct_date(x->>'date'), 'Client money cleared: ' || ref, k || ':r:' || coalesce(x->>'at', i::text) || ':' || amt, 'auto',
          jsonb_build_array(jsonb_build_object('account','1100','debit',amt,'ref',k), jsonb_build_object('account','2100','credit',amt,'ref',k))); end if;
      end loop;
    elsif coalesce(d->>'clientPaid', '') = 'true' and acct_num(d->>'price') > 0 then
      amt := acct_num(d->>'price');
      perform acct_post(acct_date(d->>'clientPaidDate'), 'Client paid: ' || ref, k || ':client', 'auto',
        jsonb_build_array(jsonb_build_object('account','1100','debit',amt,'ref',k), jsonb_build_object('account','2100','credit',amt,'ref',k)));
    end if;
    if jsonb_typeof(d->'payouts') = 'array' and jsonb_array_length(d->'payouts') > 0 then
      i := 0;
      for x in select * from jsonb_array_elements(d->'payouts') loop
        i := i + 1; amt := acct_num(x->>'amount');
        if amt > 0 then perform acct_post(acct_date(x->>'date'), 'Operator paid: ' || ref, k || ':p:' || coalesce(x->>'at', i::text) || ':' || amt, 'auto',
          jsonb_build_array(jsonb_build_object('account','2100','debit',amt,'ref',k), jsonb_build_object('account','1100','credit',amt,'ref',k))); end if;
      end loop;
    elsif coalesce(d->>'operatorPaid', '') = 'true' and acct_num(d->>'opPrice') > 0 then
      amt := acct_num(d->>'opPrice');
      perform acct_post(acct_date(d->>'operatorPaidDate'), 'Operator paid: ' || ref, k || ':operator', 'auto',
        jsonb_build_array(jsonb_build_object('account','2100','debit',amt,'ref',k), jsonb_build_object('account','1100','credit',amt,'ref',k)));
    end if;
    -- refunds to the client (1 Dec 2026): client money goes back out of the payment account
    if jsonb_typeof(d->'refunds') = 'array' and jsonb_array_length(d->'refunds') > 0 then
      i := 0;
      for x in select * from jsonb_array_elements(d->'refunds') loop
        i := i + 1; amt := acct_num(x->>'amount'); refunded := refunded + greatest(amt, 0);
        if amt > 0 then perform acct_post(acct_date(x->>'date'), 'Refund to the client: ' || ref, k || ':f:' || coalesce(x->>'at', i::text) || ':' || amt, 'auto',
          jsonb_build_array(jsonb_build_object('account','2100','debit',amt,'ref',k), jsonb_build_object('account','1100','credit',amt,'ref',k))); end if;
      end loop;
    end if;
    if coalesce(d->>'state', '') = 'flown'
       -- the estimate for costs expected during the trip is client money until it is settled, and a refund it leaves is too
       and not (coalesce(d->>'estOpen', '') = 'true' and d->'estSettled' is null)
       and not (d->'estSettled' is not null and acct_num(d->'estSettled'->>'refundDue') > refunded + 0.5) then
      bal := acct_ref_balance('2100', k);
      if bal <> 0 then
        select count(*) into nrev from acct_journal where source like k || ':margin:%';
        if bal > 0 then
          perform acct_post(acct_date(coalesce(d->>'flownDate', '')), 'Archē fee earned, trip flown: ' || ref, k || ':margin:' || (nrev + 1), 'auto',
            jsonb_build_array(jsonb_build_object('account','2100','debit',bal,'ref',k), jsonb_build_object('account','4000','credit',bal,'ref',k)));
        else
          perform acct_post(acct_date(coalesce(d->>'flownDate', '')), 'Check: operator paid more than the client on ' || ref, k || ':margin:' || (nrev + 1), 'auto',
            jsonb_build_array(jsonb_build_object('account','4000','debit',-bal,'ref',k), jsonb_build_object('account','2100','credit',-bal,'ref',k)));
        end if;
      end if;
    end if;
  exception when others then
    insert into acct_errors (source, message, data) values (k, left(sqlerrm, 300), jsonb_build_object('table', 'trip_status'));
  end;
  return new;
end $$;
