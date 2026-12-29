.PHONY: all clean # TODO: it's a comment
CC ?= gcc
CFLAGS += -Wall -O2 "a b"
SRC := $(shell find . -name '*.c' | sed 's/\.c$$/.o/')
OBJ = $(patsubst %.c,build/%.o,$(filter-out main.c,$(SRC)))
MY_lib2 = x
ifeq ($(DEBUG),1)
	CFLAGS += -g
endif
all: $(OBJ) | build
	@echo "it's $@ from $<"; \
	for f in $^; do echo $$f; done
%.o: %.c
	$(CC) $(CFLAGS) -c $< -o $@ # comment

clean:
	-rm -rf build && echo 'never closed
include config.mk
