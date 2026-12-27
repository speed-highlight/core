cd "$(dirname "$0")/.." && ls -la | grep "a b"
if true ; then echo "${HOME:-/root}" ; fi
iffy --no-if x=a.b/c true.txt untrue; a_b=1 ./c.sh 2>&1 # end
echo 'it''s' $a$b a/b "never closed $a