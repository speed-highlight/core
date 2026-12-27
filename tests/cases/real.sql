SELECT nullable, counts, order_id, COUNT (*) FROM a WHERE untrue <> 1.5 AND b LIKE '%c' /* one */ -- end
/* never closed SELECT