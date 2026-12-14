WITH observed AS (
  SELECT account,day,version,opening,closing,
         MAX(version) OVER(PARTITION BY day,account) AS active
  FROM delivery
  WHERE day BETWEEN :d-1 AND :d AND minute <= :t
), decision_input AS (
  SELECT account, day, MIN(opening) AS opening, MIN(closing) AS closing,
         MIN(opening)<>MAX(opening) OR MIN(closing)<>MAX(closing) AS conflicting
  FROM observed WHERE active=version GROUP BY account,day
), decided AS (
  SELECT CASE
    WHEN t.account IS NULL THEN 'missing'
    WHEN t.conflicting THEN 'conflict'
    WHEN p.account IS NULL OR p.conflicting THEN 'prior'
    WHEN ABS(t.opening-p.closing)>:eps THEN 'break'
    ELSE 'ready' END AS result
  FROM accounts a
  LEFT JOIN decision_input t ON a.account=t.account AND t.day=:d
  LEFT JOIN decision_input p ON a.account=p.account AND p.day=:d-1
)
SELECT result, COUNT(*) FROM decided GROUP BY result;
