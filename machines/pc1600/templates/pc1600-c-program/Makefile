# {{name}}, a C program for the PC-1600. pc1600-sdk's sdk/README.md, "Use in a project", explains the variables.

TARGET    = {{name}}
OBJECTS   = build/main.rel
HEADERS   =
# The load address; the program starts there.
CODE_LOC  = 0xD000
# The variables: above the code.
DATA_LOC  = 0xE800

# The checkout of pc1600-sdk. The debugger passes the one of its setting c1600.pc1600SdkPath.
PC1600_SDK ?= {{sdk}}

include $(PC1600_SDK)/sdk/mk/pc1600.mk
