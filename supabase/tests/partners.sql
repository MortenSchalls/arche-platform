-- Partners database tests (SQL 0030; run by scripts/test_books_sql.sh after the Books tests; example data only).
\set ON_ERROR_STOP 1
insert into public.partners (id, data) values ('PTR-0001', '{"company":"Example Partner Pte. Ltd.","status":"active"}');
-- an introduction becoming payable posts Dr 5010 / Cr 2210 once
insert into public.partner_intros (id, partner_id, data) values ('PTR-0001-0001', 'PTR-0001', '{"client":{"name":"Example Client"}}');
update public.partner_intros set data = data || '{"payable":{"amount":810,"date":"2027-01-15"}}' where id = 'PTR-0001-0001';
update public.partner_intros set updated_at = now() where id = 'PTR-0001-0001';   -- a second write posts nothing more
do $$ begin
  if (select count(*) from public.acct_journal where source = 'pintro:PTR-0001-0001:payable') <> 1 then raise exception 'FAIL payable posted % times', (select count(*) from public.acct_journal where source = 'pintro:PTR-0001-0001:payable'); end if;
  if (select sum(debit) from public.acct_lines l join public.acct_journal j on j.id = l.journal_id where j.source = 'pintro:PTR-0001-0001:payable' and l.account = '5010') <> 810 then raise exception 'FAIL 5010 not debited 810'; end if;
  if (select sum(credit) from public.acct_lines l join public.acct_journal j on j.id = l.journal_id where j.source = 'pintro:PTR-0001-0001:payable' and l.account = '2210') <> 810 then raise exception 'FAIL 2210 not credited 810'; end if;
end $$;
-- a discount given to the client posts nothing (nothing is paid to the partner)
insert into public.partner_intros (id, partner_id, data) values ('PTR-0001-0002', 'PTR-0001', '{"disc":true,"payable":{"amount":540,"date":"2027-01-15"}}');
do $$ begin if exists (select 1 from public.acct_journal where source like 'pintro:PTR-0001-0002%') then raise exception 'FAIL a discount was posted as a partner fee'; end if; end $$;
-- a payment clears 2210 against the bank, and can never be changed or deleted
insert into public.partner_payments (id, partner_id, data) values ('PAY-PTR-0001-20270201-AAAA', 'PTR-0001', '{"amount":810,"date":"2027-02-01","invoice":"INV-1"}');
do $$ begin
  if (select sum(debit) from public.acct_lines l join public.acct_journal j on j.id = l.journal_id where j.source = 'ppay:PAY-PTR-0001-20270201-AAAA' and l.account = '2210') <> 810 then raise exception 'FAIL payment did not clear 2210'; end if;
  if (select sum(credit) from public.acct_lines l join public.acct_journal j on j.id = l.journal_id where j.source = 'ppay:PAY-PTR-0001-20270201-AAAA' and l.account = '1000') <> 810 then raise exception 'FAIL payment did not credit the bank'; end if;
  begin update public.partner_payments set data = '{}'; raise exception 'update allowed'; exception when others then if sqlerrm like 'update allowed' then raise; end if; end;
  begin delete from public.partner_payments; raise exception 'delete allowed'; exception when others then if sqlerrm like 'delete allowed' then raise; end if; end;
end $$;
-- IDs keep their shape
do $$ begin
  begin insert into public.partner_intros (id, partner_id) values ('X-1', 'PTR-0001'); raise exception 'bad id allowed'; exception when others then if sqlerrm like 'bad id allowed' then raise; end if; end;
end $$;
-- partners and signed-in users cannot write; only the Director reads (no portal profile, no rows)
do $$ begin
  if has_table_privilege('authenticated', 'public.partner_intros', 'INSERT') or has_table_privilege('authenticated', 'public.partner_payments', 'UPDATE') then raise exception 'FAIL signed-in users can write partner tables'; end if;
end $$;
\echo 'PASS partners: payable and payment post once to 5010/2210/1000, discounts post nothing, payments locked, no writes for signed-in users'
-- a payment in one step: paid once only, and only payable shares of that partner
insert into public.partner_intros (id, partner_id, data) values ('PTR-0001-0003', 'PTR-0001', '{"payable":{"amount":600,"date":"2027-01-20"}}');
select public.partner_pay('PAY-T-1', 'PTR-0001', array['PTR-0001-0003'], '{"date":"2027-02-02","invoice":"INV-2"}') as paid \gset
do $$ begin
  if (select data->'paid'->>'paymentId' from public.partner_intros where id = 'PTR-0001-0003') <> 'PAY-T-1' then raise exception 'FAIL not marked paid'; end if;
  begin perform public.partner_pay('PAY-T-2', 'PTR-0001', array['PTR-0001-0003'], '{"date":"2027-02-02","invoice":"INV-3"}'); raise exception 'paid twice'; exception when others then if sqlerrm like 'paid twice' then raise; end if; end;
  begin perform public.partner_pay('PAY-T-3', 'PTR-0001', array['PTR-0001-0002'], '{"date":"2027-02-02","invoice":"INV-4"}'); raise exception 'discount paid'; exception when others then if sqlerrm like 'discount paid' then raise; end if; end;
  if (select count(*) from public.partner_payments where id in ('PAY-T-2','PAY-T-3')) <> 0 then raise exception 'FAIL a refused payment was kept'; end if;
end $$;
-- one introduction per trip
update public.partner_intros set data = data || '{"trip":{"bid":"b1","did":"t1"}}' where id = 'PTR-0001-0001';
do $$ begin
  begin update public.partner_intros set data = data || '{"trip":{"bid":"b1","did":"t1"}}' where id = 'PTR-0001-0003'; raise exception 'two on one trip'; exception when others then if sqlerrm like 'two on one trip' then raise; end if; end;
end $$;
\echo 'PASS partners: payments in one step (never twice, never a discount), one introduction per trip'
