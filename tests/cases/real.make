PORT = 8080

libfoo_la_SOURCES = foo.c
libfoo_la_LDFLAGS = -module -avoid-version

# a comment after a blank line
all: $(OBJS)
	$(CC) -o foo $(OBJS)
endifs a.b: c
	ifneqs $(a)$@
