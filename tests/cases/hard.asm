section .data ; a comment 'with a quote
msg: db "it's; not # a comment", 0xA, 10h, 0
	.globl _start
_start:
  mov eax, [ebx+4*ecx-0x10] # "comment
	movl $0x1F, %eax
	pushq	$abc
MOV AX, 'a'
loop1: dec rcx
	jnz loop1
.L2: ret
label:	add	x0, x1, #imm
db 'never closed
	nop
