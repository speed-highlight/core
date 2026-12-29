-- TODO: it's "one" comment /* not opened
SELECT 'it''s', "a""b", '', N'x', 'back\' AS slash FROM t; /* FIXME: '
 -- still "inside" */ SELECT COUNT(*), count (x), counter(1), max_size FROM "group";
SELECT a.date, order_by, `select`, [from] FROM db.table WHERE a<>1 AND b!=2 or c >= -3.5e10;
SELECT * FROM t WHERE x BETWEEN 0x1F AND .5 AND y IS NOT NULL AND z = nullable AND f = FALSE;
SET @total := @total + 1, @@global.x = 2; INSERT INTO t (id, name) VALUES (1, 'a;b--c'), (2, NULL);
CREATE OR REPLACE FUNCTION f() RETURNS trigger AS $$ BEGIN RETURN NEW; END; $$ LANGUAGE plpgsql;
SELECT 1--2
, 'never closed
FROM t /* never closed either
