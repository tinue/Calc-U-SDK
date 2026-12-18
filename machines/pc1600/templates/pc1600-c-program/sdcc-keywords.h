/* For the editor only, never compiled: SDCC's own keywords, defined away so
   that the C/C++ extension does not mark them as errors
   (c_cpp_properties.json, "forcedInclude"). */
#define __sfr extern volatile unsigned char
#define __at(address)
#define __naked
#define __critical
#define __interrupt(number)
#define __banked
#define __sdcccall(version)
#define __z88dk_fastcall
#define __z88dk_callee
#define __preserves_regs(...)
